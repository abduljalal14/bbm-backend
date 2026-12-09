import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class CreateInviteDto {
  @ApiProperty({ example: '7A3F91C0', description: '8-character hexadecimal BBM PIN' })
  @IsString()
  @Length(8, 8)
  @Matches(/^[A-Fa-f0-9]{8}$/, { message: 'bbmPin must be 8 hexadecimal characters' })
  bbmPin: string;

  @ApiPropertyOptional({ example: 'Halo, accept PIN BBM ku ya!' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  message?: string;
}
