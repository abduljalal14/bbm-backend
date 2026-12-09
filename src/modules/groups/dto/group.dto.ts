import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: 'Tim React Native ID' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Diskusi pengembangan klien BBM' })
  @IsOptional()
  @IsString()
  @MaxLength(280)
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  memberIds?: string[];
}

export class CreateGroupListItemDto {
  @ApiProperty({ example: 'Integrasi WebSocket D/R' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ example: 'Budi' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  assignedTo?: string;
}

export class CreateGroupEventDto {
  @ApiProperty({ example: 'Sprint Review BBM' })
  @IsString()
  @MaxLength(160)
  title: string;

  @ApiProperty({ example: 'Besok, 19:30 WIB' })
  @IsString()
  @MaxLength(80)
  dateLabel: string;

  @ApiPropertyOptional({ example: 'Google Meet' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  location?: string;
}
