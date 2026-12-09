import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateInviteDto } from './dto/create-invite.dto.js';
import { InvitesService } from './invites.service.js';

@ApiTags('Invites')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('invites')
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  @Get()
  @ApiOperation({ summary: 'List received and sent pending BBM PIN invites' })
  list(@CurrentUser() user: AuthUser) {
    return this.invitesService.listPending(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Send a BBM contact invite by 8-character PIN' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInviteDto) {
    return this.invitesService.sendByPin(user.id, dto);
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Accept a received PIN invite (creates mutual contacts)' })
  accept(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.invitesService.acceptInvite(user.id, id);
  }

  @Post(':id/decline')
  @ApiOperation({ summary: 'Decline a received invite or cancel a sent invite' })
  decline(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.invitesService.declineOrCancel(user.id, id);
  }
}
