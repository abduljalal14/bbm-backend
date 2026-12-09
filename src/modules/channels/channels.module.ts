import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Channel,
  ChannelPost,
  ChannelPostLike,
  ChannelSubscription,
} from '../../database/entities/channel.entity.js';
import { ChannelsController } from './channels.controller.js';
import { ChannelsService } from './channels.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      ChannelSubscription,
      ChannelPost,
      ChannelPostLike,
    ]),
  ],
  controllers: [ChannelsController],
  providers: [ChannelsService],
})
export class ChannelsModule {}
