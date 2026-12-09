import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Conversation } from '../../database/entities/conversation.entity.js';
import {
  Message,
  MessageKind,
  MessageReceipt,
  MessageReceiptStatus,
} from '../../database/entities/message.entity.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { BroadcastMessageDto, SendMessageDto } from './dto/message.dto.js';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messagesRepo: Repository<Message>,
    @InjectRepository(MessageReceipt)
    private readonly receiptsRepo: Repository<MessageReceipt>,
    @InjectRepository(Conversation)
    private readonly conversationsRepo: Repository<Conversation>,
    private readonly conversationsService: ConversationsService,
    private readonly redis: RedisService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async listMessages(
    conversationId: string,
    userId: string,
    limit = 30,
    beforeIso?: string,
  ) {
    await this.conversationsService.assertParticipant(conversationId, userId);

    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const where: Record<string, unknown> = { conversationId };
    if (beforeIso) {
      where.createdAt = LessThan(new Date(beforeIso));
    }

    const rows = await this.messagesRepo.find({
      where,
      relations: { sender: true, receipts: true },
      order: { createdAt: 'DESC' },
      take: safeLimit,
    });

    const now = Date.now();
    return rows.reverse().map((m) => {
      const expired = Boolean(m.expiresAt && m.expiresAt.getTime() <= now);
      return {
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.sender?.displayName ?? 'Unknown',
        kind: m.kind,
        text: m.retractedAt
          ? 'Message retracted'
          : expired
            ? 'Timed message expired'
            : m.text,
        createdAt: m.createdAt.toISOString(),
        isOutgoing: m.senderId === userId,
        retracted: Boolean(m.retractedAt),
        expired,
        timedSeconds: m.timedSeconds,
        voiceDurationSec: m.voiceDurationSec,
        mediaUrl: m.retractedAt || expired ? null : m.mediaUrl,
        status: this.aggregateStatus(m),
      };
    });
  }

  async sendMessage(conversationId: string, senderId: string, dto: SendMessageDto) {
    const participants = await this.conversationsService.assertParticipant(
      conversationId,
      senderId,
    );

    const kind = dto.kind ?? MessageKind.TEXT;
    const expiresAt =
      kind === MessageKind.TIMED && dto.timedSeconds
        ? new Date(Date.now() + dto.timedSeconds * 1000)
        : null;

    const recipients = participants.filter((p) => p.userId !== senderId);

    const message = this.messagesRepo.create({
      conversationId,
      senderId,
      kind,
      text: kind === MessageKind.PING ? 'PING!!!' : dto.text.trim(),
      timedSeconds: dto.timedSeconds ?? null,
      expiresAt,
      voiceDurationSec: dto.voiceDurationSec ?? null,
      mediaUrl: dto.mediaUrl ?? null,
      receipts: recipients.map((r) =>
        this.receiptsRepo.create({
          userId: r.userId,
          status: MessageReceiptStatus.SENT,
        }),
      ),
    });

    const saved = await this.messagesRepo.save(message);
    await this.conversationsRepo.update(conversationId, { updatedAt: new Date() });

    const payload = {
      id: saved.id,
      conversationId,
      senderId,
      kind: saved.kind,
      text: saved.text,
      timedSeconds: saved.timedSeconds,
      createdAt: saved.createdAt.toISOString(),
      status: MessageReceiptStatus.SENT,
    };

    const eventName = kind === MessageKind.PING ? 'message:ping' : 'message:new';
    this.realtime.emitToConversation(conversationId, eventName, payload);
    this.realtime.emitToUsers(
      recipients.map((r) => r.userId),
      eventName,
      payload,
    );

    return payload;
  }

  async sendPing(conversationId: string, senderId: string) {
    const allowed = await this.redis.checkRateLimit(
      `ratelimit:ping:${senderId}:${conversationId}`,
      3,
      10,
    );
    if (!allowed) {
      throw new HttpException(
        'Too many PING!!! requests. Please wait a few seconds.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return this.sendMessage(conversationId, senderId, {
      text: 'PING!!!',
      kind: MessageKind.PING,
    });
  }

  async retractMessage(conversationId: string, messageId: string, userId: string) {
    await this.conversationsService.assertParticipant(conversationId, userId);

    const message = await this.messagesRepo.findOne({
      where: { id: messageId, conversationId },
    });
    if (!message) throw new NotFoundException('Message not found');
    if (message.senderId !== userId) {
      throw new ForbiddenException('Only the sender can retract a message');
    }

    message.retractedAt = new Date();
    message.text = 'Message retracted';
    message.mediaUrl = null;
    await this.messagesRepo.save(message);

    const payload = {
      conversationId,
      messageId: message.id,
      retractedAt: message.retractedAt.toISOString(),
    };
    this.realtime.emitToConversation(conversationId, 'message:retracted', payload);
    return payload;
  }

  async markReceipt(
    conversationId: string,
    userId: string,
    status: MessageReceiptStatus.DELIVERED | MessageReceiptStatus.READ,
  ) {
    await this.conversationsService.assertParticipant(conversationId, userId);

    const qb = this.receiptsRepo
      .createQueryBuilder('r')
      .innerJoin('r.message', 'm', 'm.conversationId = :conversationId', {
        conversationId,
      })
      .where('r.userId = :userId', { userId });

    if (status === MessageReceiptStatus.DELIVERED) {
      qb.andWhere('r.status = :sent', { sent: MessageReceiptStatus.SENT });
    } else {
      qb.andWhere('r.status != :read', { read: MessageReceiptStatus.READ });
    }

    const pending = await qb.getMany();
    const now = new Date();
    for (const r of pending) {
      r.status = status;
      if (status === MessageReceiptStatus.DELIVERED) {
        r.deliveredAt = now;
      } else {
        r.deliveredAt = r.deliveredAt ?? now;
        r.readAt = now;
      }
    }
    if (pending.length > 0) {
      await this.receiptsRepo.save(pending);
      this.realtime.emitToConversation(conversationId, 'message:receipt', {
        conversationId,
        userId,
        status,
        messageIds: pending.map((p) => p.messageId),
        timestamp: now.toISOString(),
      });
    }

    return { updated: pending.length, status };
  }

  async sendBroadcast(senderId: string, dto: BroadcastMessageDto) {
    const results: Array<{ contactUserId: string; conversationId: string; messageId: string }> =
      [];

    for (const contactUserId of dto.contactUserIds) {
      const conv = await this.conversationsService.openOrCreateDirect(senderId, {
        contactUserId,
        isPrivate: false,
      });
      const msg = await this.sendMessage(conv.id, senderId, {
        text: `[Broadcast] ${dto.text.trim()}`,
        kind: MessageKind.BROADCAST,
      });
      results.push({
        contactUserId,
        conversationId: conv.id,
        messageId: msg.id,
      });
    }

    return { sentCount: results.length, results };
  }

  private aggregateStatus(message: Message): MessageReceiptStatus {
    const receipts = message.receipts ?? [];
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
