import {
  Channel,
  ChannelPost,
  ChannelPostLike,
  ChannelSubscription,
} from './channel.entity.js';
import { Contact } from './contact.entity.js';
import { Conversation, ConversationParticipant } from './conversation.entity.js';
import { FeedLike, FeedPost } from './feed.entity.js';
import { BbmGroup, GroupEvent, GroupListItem } from './group.entity.js';
import { Message, MessageReceipt } from './message.entity.js';
import { PinInvite } from './pin-invite.entity.js';
import { User } from './user.entity.js';

export const BBM_ENTITIES = [
  User,
  Contact,
  PinInvite,
  Conversation,
  ConversationParticipant,
  Message,
  MessageReceipt,
  BbmGroup,
  GroupListItem,
  GroupEvent,
  FeedPost,
  FeedLike,
  Channel,
  ChannelSubscription,
  ChannelPost,
  ChannelPostLike,
];

export {
  User,
  Contact,
  PinInvite,
  Conversation,
  ConversationParticipant,
  Message,
  MessageReceipt,
  BbmGroup,
  GroupListItem,
  GroupEvent,
  FeedPost,
  FeedLike,
  Channel,
  ChannelSubscription,
  ChannelPost,
  ChannelPostLike,
};
