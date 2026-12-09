import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ConversationsService } from './conversations.service.js';
import { CreateDirectConversationDto } from './dto/create-conversation.dto.js';

@ApiTags('Conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all conversations for the authenticated user' })
  list(@CurrentUser() user: AuthUser) {
    return this.conversationsService.listForUser(user.id);
  }

  @Post('direct')
  @ApiOperation({ summary: 'Open or create a 1-on-1 Direct or Private BBM chat' })
  openOrCreate(@CurrentUser() user: AuthUser, @Body() dto: CreateDirectConversationDto) {
    return this.conversationsService.openOrCreateDirect(user.id, dto);
  }
}
