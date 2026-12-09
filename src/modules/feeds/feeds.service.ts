import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Contact } from '../../database/entities/contact.entity.js';
import { FeedLike, FeedPost, FeedType } from '../../database/entities/feed.entity.js';
import { User } from '../../database/entities/user.entity.js';
import { CreateFeedPostDto } from './dto/feed.dto.js';

@Injectable()
export class FeedsService {
  constructor(
    @InjectRepository(FeedPost)
    private readonly feedsRepo: Repository<FeedPost>,
    @InjectRepository(FeedLike)
    private readonly likesRepo: Repository<FeedLike>,
    @InjectRepository(Contact)
    private readonly contactsRepo: Repository<Contact>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async listTimeline(userId: string) {
    const contacts = await this.contactsRepo.find({
      where: { ownerId: userId, isBlocked: false },
      select: { contactUserId: true },
    });
    const authorIds = [userId, ...contacts.map((c) => c.contactUserId)];

    const posts = await this.feedsRepo.find({
      where: { authorId: In(authorIds) },
      relations: { author: true, likes: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });

    return posts.map((p) => ({
      id: p.id,
      authorId: p.authorId,
      authorName: p.author.displayName,
      authorAvatarColor: p.author.avatarColor,
      authorAvatarIndex: p.author.avatarIndex,
      type: p.type,
      content: p.content,
      createdAt: p.createdAt.toISOString(),
      likes: p.likes.length,
      likedByMe: p.likes.some((l) => l.userId === userId),
    }));
  }

  async createPost(userId: string, dto: CreateFeedPostDto) {
    const type = dto.type ?? FeedType.STATUS;
    const saved = await this.feedsRepo.save(
      this.feedsRepo.create({
        authorId: userId,
        type,
        content: dto.content.trim(),
      }),
    );

    if (type === FeedType.STATUS) {
      await this.usersRepo.update(userId, { statusMessage: dto.content.trim() });
    }
    return saved;
  }

  async toggleLike(userId: string, feedId: string) {
    const post = await this.feedsRepo.findOne({ where: { id: feedId } });
    if (!post) throw new NotFoundException('Feed post not found');

    const existing = await this.likesRepo.findOne({
      where: { feedPostId: feedId, userId },
    });

    if (existing) {
      await this.likesRepo.remove(existing);
      return { liked: false };
    }

    await this.likesRepo.save(this.likesRepo.create({ feedPostId: feedId, userId }));
    return { liked: true };
  }
}
