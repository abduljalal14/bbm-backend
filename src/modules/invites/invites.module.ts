import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contact } from '../../database/entities/contact.entity.js';
import { PinInvite } from '../../database/entities/pin-invite.entity.js';
import { User } from '../../database/entities/user.entity.js';
import { ContactsModule } from '../contacts/contacts.module.js';
import { InvitesController } from './invites.controller.js';
import { InvitesService } from './invites.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([PinInvite, User, Contact]), ContactsModule],
  controllers: [InvitesController],
  providers: [InvitesService],
})
export class InvitesModule {}
