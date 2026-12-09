import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateFeedPostDto } from './dto/feed.dto.js';
import { FeedsService } from './feeds.service.js';

@ApiTags('Feeds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('feeds')
export class FeedsController {
  constructor(private readonly feedsService: FeedsService) {}

  @Get()
  @ApiOperation({ summary: 'Get BBM Feeds timeline (own + contacts updates)' })
  list(@CurrentUser() user: AuthUser) {
    return this.feedsService.listTimeline(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Post a new BBM status update to Feeds' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateFeedPostDto) {
    return this.feedsService.createPost(user.id, dto);
  }

  @Post(':feedId/like')
  @ApiOperation({ summary: 'Toggle like on a Feed post' })
  toggleLike(@CurrentUser() user: AuthUser, @Param('feedId') feedId: string) {
    return this.feedsService.toggleLike(user.id, feedId);
  }
}
