import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { MessageReceiptStatus } from '../../database/entities/message.entity.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { BroadcastMessageDto, SendMessageDto } from './dto/message.dto.js';
import { MessagesService } from './messages.service.js';

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations/:conversationId/messages')
  @ApiOperation({ summary: 'Fetch paginated message history for a conversation' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'before', required: false, type: String })
  list(
    @CurrentUser() user: AuthUser,
    @Param('conversationId') conversationId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
  ) {
    return this.messagesService.listMessages(
      conversationId,
      user.id,
      limit ? Number(limit) : 30,
      before,
    );
  }

  @Post('conversations/:conversationId/messages')
  @ApiOperation({ summary: 'Send a text, timed, voice_note, or image message' })
  send(
    @CurrentUser() user: AuthUser,
    @Param('conversationId') conversationId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagesService.sendMessage(conversationId, user.id, dto);
  }

  @Post('conversations/:conversationId/ping')
  @ApiOperation({ summary: 'Send a classic BBM PING!!! (rate-limited)' })
  ping(
    @CurrentUser() user: AuthUser,
    @Param('conversationId') conversationId: string,
  ) {
    return this.messagesService.sendPing(conversationId, user.id);
  }

  @Post('conversations/:conversationId/messages/:messageId/retract')
  @ApiOperation({ summary: 'Retract (recall) a previously sent message' })
  retract(
    @CurrentUser() user: AuthUser,
    @Param('conversationId') conversationId: string,
    @Param('messageId') messageId: string,
  ) {
    return this.messagesService.retractMessage(conversationId, messageId, user.id);
  }

  @Post('conversations/:conversationId/delivered')
  @ApiOperation({ summary: 'Mark incoming messages as Delivered (D)' })
  markDelivered(
    @CurrentUser() user: AuthUser,
    @Param('conversationId') conversationId: string,
  ) {
    return this.messagesService.markReceipt(
      conversationId,
      user.id,
      MessageReceiptStatus.DELIVERED,
    );
  }

  @Post('conversations/:conversationId/read')
  @ApiOperation({ summary: 'Mark incoming messages as Read (R)' })
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('conversationId') conversationId: string,
  ) {
    return this.messagesService.markReceipt(
      conversationId,
      user.id,
      MessageReceiptStatus.READ,
    );
  }

  @Post('messages/broadcast')
  @ApiOperation({ summary: 'Send a BBM Broadcast message to multiple contacts' })
  broadcast(@CurrentUser() user: AuthUser, @Body() dto: BroadcastMessageDto) {
    return this.messagesService.sendBroadcast(user.id, dto);
  }
}
