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
import { Conversation } from './conversation.entity.js';
import { User } from './user.entity.js';

export enum MessageKind {
  TEXT = 'text',
  PING = 'ping',
  BROADCAST = 'broadcast',
  TIMED = 'timed',
  VOICE_NOTE = 'voice_note',
  IMAGE = 'image',
  SYSTEM = 'system',
}

export enum MessageReceiptStatus {
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
}

@Entity('messages')
@Index(['conversationId', 'createdAt'])
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'conversation_id', type: 'char', length: 36 })
  conversationId: string;

  @Column({ name: 'sender_id', type: 'char', length: 36 })
  senderId: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Conversation;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @Column({
    type: 'enum',
    enum: MessageKind,
    default: MessageKind.TEXT,
  })
  kind: MessageKind;

  @Column({ type: 'text' })
  text: string;

  @Column({ name: 'timed_seconds', type: 'int', nullable: true })
  timedSeconds: number | null;

  @Column({ name: 'expires_at', type: 'datetime', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'retracted_at', type: 'datetime', nullable: true })
  retractedAt: Date | null;

  @Column({ name: 'voice_duration_sec', type: 'int', nullable: true })
  voiceDurationSec: number | null;

  @Column({ name: 'media_url', type: 'varchar', length: 512, nullable: true })
  mediaUrl: string | null;

  @OneToMany(() => MessageReceipt, (r) => r.message, { cascade: true })
  receipts: MessageReceipt[];

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

@Entity('message_receipts')
@Index(['messageId', 'userId'], { unique: true })
export class MessageReceipt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'message_id', type: 'char', length: 36 })
  messageId: string;

  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId: string;

  @ManyToOne(() => Message, (m) => m.receipts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'message_id' })
  message: Message;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    type: 'enum',
    enum: MessageReceiptStatus,
    default: MessageReceiptStatus.SENT,
  })
  status: MessageReceiptStatus;

  @Column({ name: 'delivered_at', type: 'datetime', nullable: true })
  deliveredAt: Date | null;

  @Column({ name: 'read_at', type: 'datetime', nullable: true })
  readAt: Date | null;
}
