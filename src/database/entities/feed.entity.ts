import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity.js';

export enum FeedType {
  STATUS = 'status',
  AVATAR = 'avatar',
  MUSIC = 'music',
  CHANNEL = 'channel',
}

@Entity('feed_posts')
@Index(['createdAt'])
export class FeedPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'author_id', type: 'char', length: 36 })
  authorId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author: User;

  @Column({
    type: 'enum',
    enum: FeedType,
    default: FeedType.STATUS,
  })
  type: FeedType;

  @Column({ type: 'text' })
  content: string;

  @OneToMany(() => FeedLike, (l) => l.feedPost, { cascade: true })
  likes: FeedLike[];

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

@Entity('feed_likes')
@Index(['feedPostId', 'userId'], { unique: true })
export class FeedLike {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'feed_post_id', type: 'char', length: 36 })
  feedPostId: string;

  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId: string;

  @ManyToOne(() => FeedPost, (p) => p.likes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'feed_post_id' })
  feedPost: FeedPost;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
