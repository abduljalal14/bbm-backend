import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  Conversation,
  ConversationParticipant,
  ConversationType,
} from '../../database/entities/conversation.entity.js';
import {
  BbmGroup,
  GroupEvent,
  GroupListItem,
} from '../../database/entities/group.entity.js';
import {
  CreateGroupDto,
  CreateGroupEventDto,
  CreateGroupListItemDto,
} from './dto/group.dto.js';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(BbmGroup)
    private readonly groupsRepo: Repository<BbmGroup>,
    @InjectRepository(GroupListItem)
    private readonly listsRepo: Repository<GroupListItem>,
    @InjectRepository(GroupEvent)
    private readonly eventsRepo: Repository<GroupEvent>,
    @InjectRepository(Conversation)
    private readonly conversationsRepo: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participantsRepo: Repository<ConversationParticipant>,
  ) {}

  async listForUser(userId: string) {
    const memberships = await this.participantsRepo.find({
      where: { userId },
      select: { conversationId: true },
    });
    const convIds = memberships.map((m) => m.conversationId);
    if (convIds.length === 0) return [];

    return this.groupsRepo.find({
      where: { conversationId: In(convIds) },
      relations: { lists: true, events: true },
      order: { createdAt: 'DESC' },
    });
  }

  async createGroup(ownerId: string, dto: CreateGroupDto) {
    const uniqueMembers = Array.from(new Set([ownerId, ...(dto.memberIds ?? [])]));

    const conv = await this.conversationsRepo.save(
      this.conversationsRepo.create({
        type: ConversationType.GROUP,
        title: dto.name.trim(),
        participants: uniqueMembers.map((uid) =>
          this.participantsRepo.create({
            userId: uid,
            role: uid === ownerId ? 'admin' : 'member',
          }),
        ),
      }),
    );

    const group = await this.groupsRepo.save(
      this.groupsRepo.create({
        name: dto.name.trim(),
        description: dto.description?.trim() ?? '',
        ownerId,
        conversationId: conv.id,
      }),
    );

    await this.conversationsRepo.update(conv.id, { groupId: group.id });
    return { ...group, memberCount: uniqueMembers.length, lists: [], events: [] };
  }

  async addListItem(groupId: string, dto: CreateGroupListItemDto) {
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');

    return this.listsRepo.save(
      this.listsRepo.create({
        groupId,
        title: dto.title.trim(),
        assignedTo: dto.assignedTo?.trim() || 'Unassigned',
      }),
    );
  }

  async toggleListItem(groupId: string, itemId: string) {
    const item = await this.listsRepo.findOne({ where: { id: itemId, groupId } });
    if (!item) throw new NotFoundException('Group list item not found');
    item.completed = !item.completed;
    return this.listsRepo.save(item);
  }

  async addEvent(groupId: string, dto: CreateGroupEventDto) {
    const group = await this.groupsRepo.findOne({ where: { id: groupId } });
    if (!group) throw new NotFoundException('Group not found');

    return this.eventsRepo.save(
      this.eventsRepo.create({
        groupId,
        title: dto.title.trim(),
        dateLabel: dto.dateLabel.trim(),
        location: dto.location?.trim() || 'TBA',
      }),
    );
  }
}
