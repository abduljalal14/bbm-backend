import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class CreateDirectConversationDto {
  @ApiProperty({ description: 'Target contact user UUID' })
  @IsUUID()
  contactUserId: string;

  @ApiPropertyOptional({ default: false, description: 'Start a BBM Private Chat' })
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean = false;
}
