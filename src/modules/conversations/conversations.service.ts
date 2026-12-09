import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  Conversation,
  ConversationParticipant,
  ConversationType,
} from '../../database/entities/conversation.entity.js';
import { Message } from '../../database/entities/message.entity.js';
import { User } from '../../database/entities/user.entity.js';
import { CreateDirectConversationDto } from './dto/create-conversation.dto.js';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationsRepo: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participantsRepo: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private readonly messagesRepo: Repository<Message>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async listForUser(userId: string) {
    const memberships = await this.participantsRepo.find({
      where: { userId },
      select: { conversationId: true },
    });
    const convIds = memberships.map((m) => m.conversationId);
    if (convIds.length === 0) return [];

    const conversations = await this.conversationsRepo.find({
      where: { id: In(convIds) },
      relations: { participants: { user: true } },
      order: { updatedAt: 'DESC' },
    });

    return Promise.all(
      conversations.map(async (conv) => {
        const lastMsg = await this.messagesRepo.findOne({
          where: { conversationId: conv.id },
          relations: { receipts: true },
          order: { createdAt: 'DESC' },
        });

        const other = conv.participants.find((p) => p.userId !== userId)?.user;
        const title =
          conv.type === ConversationType.GROUP
            ? conv.title ?? 'BBM Group'
            : conv.type === ConversationType.PRIVATE
              ? `Private Chat • ${other?.displayName ?? 'Contact'}`
              : other?.displayName ?? 'Direct Chat';

        return {
          id: conv.id,
          type: conv.type,
          title,
          groupId: conv.groupId,
          participantIds: conv.participants
            .filter((p) => p.userId !== userId)
            .map((p) => p.userId),
          avatarColor: other?.avatarColor ?? '#0092cc',
          avatarIndex: conv.type === ConversationType.DIRECT ? other?.avatarIndex : null,
          lastMessageText: lastMsg
            ? lastMsg.retractedAt
              ? 'Message retracted'
              : lastMsg.text
            : 'Start a conversation',
          lastMessageKind: lastMsg?.kind ?? 'text',
          lastMessageTime: (lastMsg?.createdAt ?? conv.updatedAt).toISOString(),
          lastMessageOutgoing: lastMsg ? lastMsg.senderId === userId : false,
          updatedAt: conv.updatedAt,
        };
      }),
    );
  }

  async openOrCreateDirect(userId: string, dto: CreateDirectConversationDto) {
    if (dto.contactUserId === userId) {
      throw new BadRequestException('Cannot open a conversation with yourself');
    }

    const target = await this.usersRepo.findOne({ where: { id: dto.contactUserId } });
    if (!target) throw new NotFoundException('Target user not found');

    const convType = dto.isPrivate ? ConversationType.PRIVATE : ConversationType.DIRECT;

    const myConvs = await this.participantsRepo.find({
      where: { userId },
      select: { conversationId: true },
    });
    if (myConvs.length > 0) {
      const existing = await this.conversationsRepo
        .createQueryBuilder('c')
        .innerJoin('c.participants', 'p1', 'p1.userId = :userId', { userId })
        .innerJoin('c.participants', 'p2', 'p2.userId = :otherId', {
          otherId: dto.contactUserId,
        })
        .where('c.type = :type', { type: convType })
        .getOne();

      if (existing) {
        return existing;
      }
    }

    const conv = this.conversationsRepo.create({
      type: convType,
      participants: [
        this.participantsRepo.create({ userId, role: 'member' }),
        this.participantsRepo.create({ userId: dto.contactUserId, role: 'member' }),
      ],
    });
    return this.conversationsRepo.save(conv);
  }

  async assertParticipant(conversationId: string, userId: string): Promise<ConversationParticipant[]> {
    const participants = await this.participantsRepo.find({
      where: { conversationId },
    });
    if (participants.length === 0) {
      throw new NotFoundException('Conversation not found');
    }
    const isMember = participants.some((p) => p.userId === userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }
    return participants;
  }
}
