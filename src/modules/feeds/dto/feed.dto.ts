import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { FeedType } from '../../../database/entities/feed.entity.js';

export class CreateFeedPostDto {
  @ApiProperty({ example: 'Ngopi dulu sebelum ngoding!' })
  @IsString()
  @MaxLength(500)
  content: string;

  @ApiPropertyOptional({ enum: FeedType, default: FeedType.STATUS })
  @IsOptional()
  @IsEnum(FeedType)
  type?: FeedType = FeedType.STATUS;
}
