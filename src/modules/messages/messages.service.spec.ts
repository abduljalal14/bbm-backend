import { ForbiddenException, HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { MessageKind } from '../../database/entities/message.entity.js';
import { MessagesService } from './messages.service.js';

describe('MessagesService', () => {
  const buildService = (rateLimitAllowed = true) => {
    const messagesRepo = {
      findOne: vi.fn(),
      create: vi.fn((d: Record<string, unknown>) => ({
        id: 'm-1',
        createdAt: new Date(),
        ...d,
      })),
      save: vi.fn(async (m: Record<string, unknown>) => m),
    };
    const receiptsRepo = {
      create: vi.fn((d: Record<string, unknown>) => d),
      save: vi.fn(async (r: unknown) => r),
    };
    const conversationsRepo = {
      update: vi.fn(async () => undefined),
    };
    const conversationsService = {
      assertParticipant: vi.fn(async () => [
        { userId: 'u-1' },
        { userId: 'u-2' },
      ]),
      openOrCreateDirect: vi.fn(),
    };
    const redis = {
      checkRateLimit: vi.fn(async () => rateLimitAllowed),
    };
    const realtime = {
      emitToConversation: vi.fn(),
      emitToUsers: vi.fn(),
    };

    const service = new MessagesService(
      messagesRepo as never,
      receiptsRepo as never,
      conversationsRepo as never,
      conversationsService as never,
      redis as never,
      realtime as never,
    );

    return { service, messagesRepo, realtime };
  };

  it('sends a PING!!! message and emits message:ping over realtime gateway', async () => {
    const { service, realtime } = buildService(true);
    const res = await service.sendPing('conv-1', 'u-1');

    expect(res.kind).toBe(MessageKind.PING);
    expect(res.text).toBe('PING!!!');
    expect(realtime.emitToConversation).toHaveBeenCalledWith(
      'conv-1',
      'message:ping',
      expect.objectContaining({ text: 'PING!!!' }),
    );
  });

  it('rate-limits excessive PING!!! requests', async () => {
    const { service } = buildService(false);
    await expect(service.sendPing('conv-1', 'u-1')).rejects.toThrow(HttpException);
  });

  it('prevents non-senders from retracting a message', async () => {
    const { service, messagesRepo } = buildService(true);
    messagesRepo.findOne.mockResolvedValue({
      id: 'm-9',
      conversationId: 'conv-1',
      senderId: 'u-2',
    });

    await expect(service.retractMessage('conv-1', 'm-9', 'u-1')).rejects.toThrow(
      ForbiddenException,
    );
  });
});
