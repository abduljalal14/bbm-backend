import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contact } from '../../database/entities/contact.entity.js';
import { FeedLike, FeedPost } from '../../database/entities/feed.entity.js';
import { User } from '../../database/entities/user.entity.js';
import { FeedsController } from './feeds.controller.js';
import { FeedsService } from './feeds.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([FeedPost, FeedLike, Contact, User])],
  controllers: [FeedsController],
  providers: [FeedsService],
})
export class FeedsModule {}
