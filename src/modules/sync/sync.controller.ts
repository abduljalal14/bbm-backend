import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { SyncService } from './sync.service.js';

@ApiTags('Sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Get('poll')
  @ApiOperation({
    summary:
      'HTTP Sync poll for new messages, PING!!!, D/R receipts, retracted messages, and online presence (Hostinger-compatible)',
  })
  @ApiQuery({ name: 'since', required: false, type: String })
  @ApiQuery({ name: 'activeConversationId', required: false, type: String })
  poll(
    @CurrentUser() user: AuthUser,
    @Query('since') since?: string,
    @Query('activeConversationId') activeConversationId?: string,
  ) {
    return this.syncService.poll(user.id, since, activeConversationId);
  }
}
