import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateChannelDto {
  @ApiProperty({ example: 'Tech & Mobile Dev ID' })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ example: 'Technology' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;

  @ApiPropertyOptional({ example: 'Berita terbaru React Native & NestJS.' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;
}

export class CreateChannelPostDto {
  @ApiProperty({ example: 'Tips Arsitektur Chat Realtime' })
  @IsString()
  @MaxLength(160)
  title: string;

  @ApiProperty({ example: 'Gunakan Redis Adapter untuk horizontal scaling Socket.IO.' })
  @IsString()
  @MaxLength(4000)
  body: string;
}
