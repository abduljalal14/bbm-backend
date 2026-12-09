import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum AvailabilityStatus {
  AVAILABLE = 'available',
  BUSY = 'busy',
  AWAY = 'away',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ name: 'bbm_pin', type: 'varchar', length: 8, unique: true })
  bbmPin: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 190, unique: true })
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ name: 'display_name', type: 'varchar', length: 80 })
  displayName: string;

  @Column({
    name: 'status_message',
    type: 'varchar',
    length: 200,
    default: 'Available — Ready to chat on BBM!',
  })
  statusMessage: string;

  @Column({
    type: 'enum',
    enum: AvailabilityStatus,
    default: AvailabilityStatus.AVAILABLE,
  })
  availability: AvailabilityStatus;

  @Column({ name: 'listening_to', type: 'varchar', length: 160, nullable: true })
  listeningTo: string | null;

  @Column({ name: 'avatar_color', type: 'varchar', length: 16, default: '#087099' })
  avatarColor: string;

  @Column({ name: 'avatar_index', type: 'int', nullable: true, default: 0 })
  avatarIndex: number | null;

  @Column({ name: 'avatar_url', type: 'varchar', length: 512, nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'last_seen_at', type: 'timestamptz', nullable: true })
  lastSeenAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
