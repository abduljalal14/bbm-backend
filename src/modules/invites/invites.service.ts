import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contact } from '../../database/entities/contact.entity.js';
import { InviteStatus, PinInvite } from '../../database/entities/pin-invite.entity.js';
import { User } from '../../database/entities/user.entity.js';
import { ContactsService } from '../contacts/contacts.service.js';
import { CreateInviteDto } from './dto/create-invite.dto.js';

@Injectable()
export class InvitesService {
  constructor(
    @InjectRepository(PinInvite)
    private readonly invitesRepo: Repository<PinInvite>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Contact)
    private readonly contactsRepo: Repository<Contact>,
    private readonly contactsService: ContactsService,
  ) {}

  async listPending(userId: string) {
    const [received, sent] = await Promise.all([
      this.invitesRepo.find({
        where: { receiverId: userId, status: InviteStatus.PENDING },
        relations: { sender: true },
        order: { createdAt: 'DESC' },
      }),
      this.invitesRepo.find({
        where: { senderId: userId, status: InviteStatus.PENDING },
        relations: { receiver: true },
        order: { createdAt: 'DESC' },
      }),
    ]);

    return {
      received: received.map((i) => ({
        id: i.id,
        direction: 'received' as const,
        bbmPin: i.sender.bbmPin,
        displayName: i.sender.displayName,
        avatarColor: i.sender.avatarColor,
        avatarIndex: i.sender.avatarIndex,
        message: i.message,
        createdAt: i.createdAt,
      })),
      sent: sent.map((i) => ({
        id: i.id,
        direction: 'sent' as const,
        bbmPin: i.receiver.bbmPin,
        displayName: i.receiver.displayName,
        avatarColor: i.receiver.avatarColor,
        avatarIndex: i.receiver.avatarIndex,
        message: i.message,
        createdAt: i.createdAt,
      })),
    };
  }

  async sendByPin(senderId: string, dto: CreateInviteDto) {
    const normalizedPin = dto.bbmPin.trim().toUpperCase();
    const target = await this.usersRepo.findOne({ where: { bbmPin: normalizedPin } });
    if (!target) {
      throw new NotFoundException(`No BBM user found with PIN ${normalizedPin}`);
    }
    if (target.id === senderId) {
      throw new BadRequestException('Cannot send a BBM invite to yourself');
    }

    const alreadyContact = await this.contactsRepo.exists({
      where: { ownerId: senderId, contactUserId: target.id },
    });
    if (alreadyContact) {
      throw new ConflictException('User is already in your contacts');
    }

    const existingPending = await this.invitesRepo.exists({
      where: {
        senderId,
        receiverId: target.id,
        status: InviteStatus.PENDING,
      },
    });
    if (existingPending) {
      throw new ConflictException('A pending invite already exists for this PIN');
    }

    const invite = this.invitesRepo.create({
      senderId,
      receiverId: target.id,
      message: dto.message?.trim() || 'Hi, please add me on BBM!',
      status: InviteStatus.PENDING,
    });
    return this.invitesRepo.save(invite);
  }

  async acceptInvite(userId: string, inviteId: string) {
    const invite = await this.invitesRepo.findOne({ where: { id: inviteId } });
    if (!invite || invite.status !== InviteStatus.PENDING) {
      throw new NotFoundException('Pending invite not found');
    }
    if (invite.receiverId !== userId) {
      throw new ForbiddenException('Only the invite recipient can accept it');
    }

    invite.status = InviteStatus.ACCEPTED;
    await this.invitesRepo.save(invite);
    await this.contactsService.createMutualContact(invite.senderId, invite.receiverId);

    return { accepted: true, inviteId: invite.id };
  }

  async declineOrCancel(userId: string, inviteId: string) {
    const invite = await this.invitesRepo.findOne({ where: { id: inviteId } });
    if (!invite || invite.status !== InviteStatus.PENDING) {
      throw new NotFoundException('Pending invite not found');
    }
    if (invite.receiverId !== userId && invite.senderId !== userId) {
      throw new ForbiddenException('You cannot modify this invite');
    }

    invite.status =
      invite.senderId === userId ? InviteStatus.CANCELED : InviteStatus.DECLINED;
    await this.invitesRepo.save(invite);
    return { status: invite.status, inviteId: invite.id };
  }
}
