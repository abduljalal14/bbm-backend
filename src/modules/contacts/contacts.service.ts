import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contact } from '../../database/entities/contact.entity.js';

const ONLINE_THRESHOLD_MS = 35_000;

@Injectable()
export class ContactsService {
  constructor(
    @InjectRepository(Contact)
    private readonly contactsRepo: Repository<Contact>,
  ) {}

  async listContacts(ownerId: string) {
    const rows = await this.contactsRepo.find({
      where: { ownerId, isBlocked: false },
      relations: { contactUser: true },
      order: { createdAt: 'DESC' },
    });

    const onlineCutoff = Date.now() - ONLINE_THRESHOLD_MS;
    return rows.map((row) => {
      const online = Boolean(
        row.contactUser.lastSeenAt &&
          row.contactUser.lastSeenAt.getTime() >= onlineCutoff,
      );
      return {
        id: row.contactUser.id,
        contactRecordId: row.id,
        bbmPin: row.contactUser.bbmPin,
        displayName: row.contactUser.displayName,
        statusMessage: row.contactUser.statusMessage,
        availability: row.contactUser.availability,
        listeningTo: row.contactUser.listeningTo,
        avatarColor: row.contactUser.avatarColor,
        avatarIndex: row.contactUser.avatarIndex,
        category: row.category,
        online,
        lastSeen: online ? 'Online' : (row.contactUser.lastSeenAt?.toISOString() ?? 'Offline'),
      };
    });
  }

  async createMutualContact(userA: string, userB: string): Promise<void> {
    for (const [ownerId, contactUserId] of [
      [userA, userB],
      [userB, userA],
    ] as const) {
      const exists = await this.contactsRepo.exists({
        where: { ownerId, contactUserId },
      });
      if (!exists) {
        await this.contactsRepo.save(
          this.contactsRepo.create({ ownerId, contactUserId, category: 'Friends' }),
        );
      }
    }
  }

  async setBlocked(ownerId: string, contactUserId: string, isBlocked: boolean) {
    const contact = await this.contactsRepo.findOne({
      where: { ownerId, contactUserId },
    });
    if (!contact) throw new NotFoundException('Contact not found');
    contact.isBlocked = isBlocked;
    return this.contactsRepo.save(contact);
  }

  async removeContact(ownerId: string, contactUserId: string) {
    await this.contactsRepo.delete({ ownerId, contactUserId });
    return { removed: true };
  }
}
