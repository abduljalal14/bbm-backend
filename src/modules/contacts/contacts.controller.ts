import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ContactsService } from './contacts.service.js';

class BlockContactDto {
  @IsBoolean()
  isBlocked: boolean;
}

@ApiTags('Contacts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  @ApiOperation({ summary: 'List all active BBM contacts with online presence' })
  list(@CurrentUser() user: AuthUser) {
    return this.contactsService.listContacts(user.id);
  }

  @Patch(':contactUserId/block')
  @ApiOperation({ summary: 'Block or unblock a BBM contact' })
  setBlocked(
    @CurrentUser() user: AuthUser,
    @Param('contactUserId') contactUserId: string,
    @Body() dto: BlockContactDto,
  ) {
    return this.contactsService.setBlocked(user.id, contactUserId, dto.isBlocked);
  }

  @Delete(':contactUserId')
  @ApiOperation({ summary: 'Remove a contact from your BBM list' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('contactUserId') contactUserId: string,
  ) {
    return this.contactsService.removeContact(user.id, contactUserId);
  }
}
