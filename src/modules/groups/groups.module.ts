import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Conversation,
  ConversationParticipant,
} from '../../database/entities/conversation.entity.js';
import {
  BbmGroup,
  GroupEvent,
  GroupListItem,
} from '../../database/entities/group.entity.js';
import { GroupsController } from './groups.controller.js';
import { GroupsService } from './groups.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BbmGroup,
      GroupListItem,
      GroupEvent,
      Conversation,
      ConversationParticipant,
    ]),
  ],
  controllers: [GroupsController],
  providers: [GroupsService],
})
export class GroupsModule {}
