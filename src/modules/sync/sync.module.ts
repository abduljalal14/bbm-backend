import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contact } from '../../database/entities/contact.entity.js';
import { ConversationParticipant } from '../../database/entities/conversation.entity.js';
import { Message, MessageReceipt } from '../../database/entities/message.entity.js';
import { User } from '../../database/entities/user.entity.js';
import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Contact,
      ConversationParticipant,
      Message,
      MessageReceipt,
    ]),
  ],
  controllers: [SyncController],
  providers: [SyncService],
})
export class SyncModule {}
