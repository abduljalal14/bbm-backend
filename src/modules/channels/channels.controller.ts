import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ChannelsService } from './channels.service.js';
import { CreateChannelDto, CreateChannelPostDto } from './dto/channel.dto.js';

@ApiTags('Channels')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Get()
  @ApiOperation({ summary: 'List all BBM Channels with subscription status and posts' })
  list(@CurrentUser() user: AuthUser) {
    return this.channelsService.listChannels(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new BBM Channel with unique C00XXXXXX PIN' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateChannelDto) {
    return this.channelsService.createChannel(user.id, dto);
  }

  @Post(':channelId/subscribe')
  @ApiOperation({ summary: 'Join or leave a BBM Channel' })
  toggleSubscribe(
    @CurrentUser() user: AuthUser,
    @Param('channelId') channelId: string,
  ) {
    return this.channelsService.toggleSubscription(user.id, channelId);
  }

  @Post(':channelId/posts')
  @ApiOperation({ summary: 'Publish a new post to an owned BBM Channel' })
  createPost(
    @CurrentUser() user: AuthUser,
    @Param('channelId') channelId: string,
    @Body() dto: CreateChannelPostDto,
  ) {
    return this.channelsService.createPost(user.id, channelId, dto);
  }

  @Post('posts/:postId/like')
  @ApiOperation({ summary: 'Toggle like on a BBM Channel post' })
  toggleLike(@CurrentUser() user: AuthUser, @Param('postId') postId: string) {
    return this.channelsService.togglePostLike(user.id, postId);
  }
}
