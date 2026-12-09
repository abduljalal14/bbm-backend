import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { generateChannelPin } from '../../common/utils/pin-generator.js';
import {
  Channel,
  ChannelPost,
  ChannelPostLike,
  ChannelSubscription,
} from '../../database/entities/channel.entity.js';
import { CreateChannelDto, CreateChannelPostDto } from './dto/channel.dto.js';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelsRepo: Repository<Channel>,
    @InjectRepository(ChannelSubscription)
    private readonly subsRepo: Repository<ChannelSubscription>,
    @InjectRepository(ChannelPost)
    private readonly postsRepo: Repository<ChannelPost>,
    @InjectRepository(ChannelPostLike)
    private readonly postLikesRepo: Repository<ChannelPostLike>,
  ) {}

  async listChannels(userId: string) {
    const channels = await this.channelsRepo.find({
      relations: { subscriptions: true, posts: { likes: true } },
      order: { createdAt: 'DESC' },
    });

    return channels.map((ch) => ({
      id: ch.id,
      pin: ch.pin,
      name: ch.name,
      category: ch.category,
      description: ch.description,
      avatarColor: ch.avatarColor,
      subscribers: ch.subscriptions.length,
      subscribed: ch.subscriptions.some((s) => s.userId === userId),
      posts: ch.posts.map((p) => ({
        id: p.id,
        title: p.title,
        body: p.body,
        createdAt: p.createdAt.toISOString(),
        likes: p.likes.length,
        likedByMe: p.likes.some((l) => l.userId === userId),
      })),
    }));
  }

  async createChannel(ownerId: string, dto: CreateChannelDto) {
    const channel = await this.channelsRepo.save(
      this.channelsRepo.create({
        pin: generateChannelPin(),
        name: dto.name.trim(),
        category: dto.category?.trim() || 'General',
        description: dto.description?.trim() ?? '',
        ownerId,
      }),
    );

    await this.subsRepo.save(
      this.subsRepo.create({ channelId: channel.id, userId: ownerId }),
    );
    return channel;
  }

  async toggleSubscription(userId: string, channelId: string) {
    const channel = await this.channelsRepo.findOne({ where: { id: channelId } });
    if (!channel) throw new NotFoundException('Channel not found');

    const existing = await this.subsRepo.findOne({ where: { channelId, userId } });
    if (existing) {
      await this.subsRepo.remove(existing);
      return { subscribed: false };
    }

    await this.subsRepo.save(this.subsRepo.create({ channelId, userId }));
    return { subscribed: true };
  }

  async createPost(ownerId: string, channelId: string, dto: CreateChannelPostDto) {
    const channel = await this.channelsRepo.findOne({ where: { id: channelId } });
    if (!channel) throw new NotFoundException('Channel not found');
    if (channel.ownerId !== ownerId) {
      throw new ForbiddenException('Only the channel owner can publish posts');
    }

    return this.postsRepo.save(
      this.postsRepo.create({
        channelId,
        title: dto.title.trim(),
        body: dto.body.trim(),
      }),
    );
  }

  async togglePostLike(userId: string, postId: string) {
    const post = await this.postsRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Channel post not found');

    const existing = await this.postLikesRepo.findOne({ where: { postId, userId } });
    if (existing) {
      await this.postLikesRepo.remove(existing);
      return { liked: false };
    }
    await this.postLikesRepo.save(this.postLikesRepo.create({ postId, userId }));
    return { liked: true };
  }
}
