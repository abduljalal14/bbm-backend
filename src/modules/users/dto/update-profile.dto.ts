import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { AvailabilityStatus } from '../../../database/entities/user.entity.js';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Budi Santoso' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayName?: string;

  @ApiPropertyOptional({ example: 'Ngopi dulu sebelum ngoding' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  statusMessage?: string;

  @ApiPropertyOptional({ enum: AvailabilityStatus })
  @IsOptional()
  @IsEnum(AvailabilityStatus)
  availability?: AvailabilityStatus;

  @ApiPropertyOptional({ example: 'Sheila on 7 - Dan' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  listeningTo?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 14 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(14)
  avatarIndex?: number;
}
