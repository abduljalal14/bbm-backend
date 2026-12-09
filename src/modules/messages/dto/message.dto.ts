import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MessageKind } from '../../../database/entities/message.entity.js';

export class SendMessageDto {
  @ApiProperty({ example: 'Halo! Lagi di mana? :)' })
  @IsString()
  @MaxLength(4000)
  text: string;

  @ApiPropertyOptional({ enum: MessageKind, default: MessageKind.TEXT })
  @IsOptional()
  @IsEnum(MessageKind)
  kind?: MessageKind = MessageKind.TEXT;

  @ApiPropertyOptional({ minimum: 3, maximum: 60, description: 'For TIMED messages' })
  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(60)
  timedSeconds?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 600 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  voiceDurationSec?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  mediaUrl?: string;
}

export class BroadcastMessageDto {
  @ApiProperty({ type: [String], description: 'Target contact user UUIDs' })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  contactUserIds: string[];

  @ApiProperty({ example: 'Pengumuman penting untuk semua!' })
  @IsString()
  @MaxLength(2000)
  text: string;
}
