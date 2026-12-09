import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CreateGroupDto,
  CreateGroupEventDto,
  CreateGroupListItemDto,
} from './dto/group.dto.js';
import { GroupsService } from './groups.service.js';

@ApiTags('Groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Get()
  @ApiOperation({ summary: 'List BBM groups the authenticated user belongs to' })
  list(@CurrentUser() user: AuthUser) {
    return this.groupsService.listForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new BBM Group with linked group conversation' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateGroupDto) {
    return this.groupsService.createGroup(user.id, dto);
  }

  @Post(':groupId/lists')
  @ApiOperation({ summary: 'Add a shared task item to Group Lists' })
  addListItem(
    @Param('groupId') groupId: string,
    @Body() dto: CreateGroupListItemDto,
  ) {
    return this.groupsService.addListItem(groupId, dto);
  }

  @Patch(':groupId/lists/:itemId/toggle')
  @ApiOperation({ summary: 'Toggle completed state of a Group List item' })
  toggleListItem(
    @Param('groupId') groupId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.groupsService.toggleListItem(groupId, itemId);
  }

  @Post(':groupId/events')
  @ApiOperation({ summary: 'Add a shared event to Group Events' })
  addEvent(@Param('groupId') groupId: string, @Body() dto: CreateGroupEventDto) {
    return this.groupsService.addEvent(groupId, dto);
  }
}
