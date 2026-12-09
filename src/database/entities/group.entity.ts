import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity.js';

@Entity('bbm_groups')
export class BbmGroup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 280, default: '' })
  description: string;

  @Column({ name: 'avatar_color', type: 'varchar', length: 16, default: '#0092cc' })
  avatarColor: string;

  @Column({ name: 'owner_id', type: 'char', length: 36 })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'conversation_id', type: 'char', length: 36 })
  conversationId: string;

  @OneToMany(() => GroupListItem, (l) => l.group, { cascade: true })
  lists: GroupListItem[];

  @OneToMany(() => GroupEvent, (e) => e.group, { cascade: true })
  events: GroupEvent[];

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

@Entity('group_list_items')
export class GroupListItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'group_id', type: 'char', length: 36 })
  groupId: string;

  @ManyToOne(() => BbmGroup, (g) => g.lists, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group: BbmGroup;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'assigned_to', type: 'varchar', length: 80, default: 'Unassigned' })
  assignedTo: string;

  @Column({ type: 'boolean', default: false })
  completed: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

@Entity('group_events')
export class GroupEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'group_id', type: 'char', length: 36 })
  groupId: string;

  @ManyToOne(() => BbmGroup, (g) => g.events, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group: BbmGroup;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ name: 'date_label', type: 'varchar', length: 80 })
  dateLabel: string;

  @Column({ type: 'varchar', length: 160, default: 'TBA' })
  location: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
