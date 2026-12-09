import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThan, Repository } from 'typeorm';
import { Contact } from '../../database/entities/contact.entity.js';
import { ConversationParticipant } from '../../database/entities/conversation.entity.js';
import {
  Message,
  MessageReceipt,
  MessageReceiptStatus,
} from '../../database/entities/message.entity.js';
import { User } from '../../database/entities/user.entity.js';

const ONLINE_THRESHOLD_MS = 35_000;

@Injectable()
export class SyncService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Contact)
    private readonly contactsRepo: Repository<Contact>,
    @InjectRepository(ConversationParticipant)
    private readonly participantsRepo: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private readonly messagesRepo: Repository<Message>,
    @InjectRepository(MessageReceipt)
    private readonly receiptsRepo: Repository<MessageReceipt>,
  ) {}

  async poll(userId: string, sinceIso?: string, activeConversationId?: string) {
    const now = new Date();

    // 1. Update caller's online presence in MySQL
    await this.usersRepo.update(userId, { lastSeenAt: now });

    const sinceDate = sinceIso
      ? new Date(sinceIso)
      : new Date(now.getTime() - 15_000);

    // 2. Find all conversations this user participates in
    const memberships = await this.participantsRepo.find({
      where: { userId },
      select: { conversationId: true },
    });
    const convIds = memberships.map((m) => m.conversationId);

    // 3. Collect new messages & retracted messages since cursor
    const newMessages: Array<{
      id: string;
      conversationId: string;
      senderId: string;
      senderName: string;
      kind: string;
      text: string;
      timedSeconds: number | null;
      createdAt: string;
      status: MessageReceiptStatus;
    }> = [];

    const retractedMessages: Array<{
      conversationId: string;
      messageId: string;
      retractedAt: string;
    }> = [];

    const updatedReceipts: Array<{
      conversationId: string;
      messageId: string;
      status: MessageReceiptStatus;
    }> = [];

    if (convIds.length > 0) {
      const recentMsgs = await this.messagesRepo.find({
        where: {
          conversationId: In(convIds),
          createdAt: MoreThan(sinceDate),
        },
        relations: { sender: true, receipts: true },
        order: { createdAt: 'ASC' },
        take: 100,
      });

      // Mark incoming messages as DELIVERED (D), or READ (R) if activeConversationId matches
      const receiptsToUpdate: MessageReceipt[] = [];

      for (const m of recentMsgs) {
        if (m.senderId !== userId) {
          const myReceipt = (m.receipts ?? []).find((r) => r.userId === userId);
          if (myReceipt) {
            const targetStatus =
              activeConversationId && m.conversationId === activeConversationId
                ? MessageReceiptStatus.READ
                : MessageReceiptStatus.DELIVERED;

            if (
              (targetStatus === MessageReceiptStatus.DELIVERED &&
                myReceipt.status === MessageReceiptStatus.SENT) ||
              (targetStatus === MessageReceiptStatus.READ &&
                myReceipt.status !== MessageReceiptStatus.READ)
            ) {
              myReceipt.status = targetStatus;
              myReceipt.deliveredAt = myReceipt.deliveredAt ?? now;
              if (targetStatus === MessageReceiptStatus.READ) {
                myReceipt.readAt = now;
              }
              receiptsToUpdate.push(myReceipt);
            }
          }
        }

        newMessages.push({
          id: m.id,
          conversationId: m.conversationId,
          senderId: m.senderId,
          senderName: m.sender?.displayName ?? 'Contact',
          kind: m.kind,
          text: m.retractedAt ? 'Message retracted' : m.text,
          timedSeconds: m.timedSeconds,
          createdAt: m.createdAt.toISOString(),
          status: this.aggregateStatus(m.receipts ?? []),
        });
      }

      if (receiptsToUpdate.length > 0) {
        await this.receiptsRepo.save(receiptsToUpdate);
      }

      // Retracted messages since cursor
      const retracted = await this.messagesRepo.find({
        where: {
          conversationId: In(convIds),
          retractedAt: MoreThan(sinceDate),
        },
        select: { id: true, conversationId: true, retractedAt: true },
      });
      for (const r of retracted) {
        if (r.retractedAt) {
          retractedMessages.push({
            conversationId: r.conversationId,
            messageId: r.id,
            retractedAt: r.retractedAt.toISOString(),
          });
        }
      }

      // Updated D/R receipts on outgoing messages sent by caller
      const myRecentOutgoing = await this.messagesRepo.find({
        where: {
          conversationId: In(convIds),
          senderId: userId,
        },
        relations: { receipts: true },
        order: { createdAt: 'DESC' },
        take: 40,
      });

      for (const m of myRecentOutgoing) {
        const hasRecentUpdate = (m.receipts ?? []).some(
          (r) =>
            (r.deliveredAt && r.deliveredAt > sinceDate) ||
            (r.readAt && r.readAt > sinceDate),
        );
        if (hasRecentUpdate) {
          updatedReceipts.push({
            conversationId: m.conversationId,
            messageId: m.id,
            status: this.aggregateStatus(m.receipts ?? []),
          });
        }
      }
    }

    // 4. Online contacts based on MySQL last_seen_at
    const contacts = await this.contactsRepo.find({
      where: { ownerId: userId, isBlocked: false },
      relations: { contactUser: true },
    });
    const onlineCutoff = now.getTime() - ONLINE_THRESHOLD_MS;
    const onlineUserIds = contacts
      .filter(
        (c) =>
          c.contactUser?.lastSeenAt &&
          c.contactUser.lastSeenAt.getTime() >= onlineCutoff,
      )
      .map((c) => c.contactUser.id);

    return {
      serverTime: now.toISOString(),
      newMessages,
      updatedReceipts,
      retractedMessages,
      onlineUserIds,
    };
  }

  private aggregateStatus(receipts: MessageReceipt[]): MessageReceiptStatus {
    if (receipts.length === 0) return MessageReceiptStatus.SENT;
    if (receipts.every((r) => r.status === MessageReceiptStatus.READ)) {
      return MessageReceiptStatus.READ;
    }
    if (
      receipts.some(
        (r) =>
          r.status === MessageReceiptStatus.DELIVERED ||
          r.status === MessageReceiptStatus.READ,
      )
    ) {
      return MessageReceiptStatus.DELIVERED;
    }
    return MessageReceiptStatus.SENT;
  }
}
