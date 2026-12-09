import { describe, expect, it, vi } from 'vitest';
import { MessageReceiptStatus } from '../../database/entities/message.entity.js';
import { SyncService } from './sync.service.js';

describe('SyncService', () => {
  it('updates caller lastSeenAt and returns online contacts + empty delta when no conversations', async () => {
    const now = new Date();
    const usersRepo = { update: vi.fn(async () => undefined) };
    const contactsRepo = {
      find: vi.fn(async () => [
        { contactUser: { id: 'c-online', lastSeenAt: now } },
        {
          contactUser: {
            id: 'c-offline',
            lastSeenAt: new Date(now.getTime() - 120_000),
          },
        },
      ]),
    };
    const participantsRepo = { find: vi.fn(async () => []) };
    const messagesRepo = { find: vi.fn(async () => []) };
    const receiptsRepo = { save: vi.fn(async () => []) };

    const service = new SyncService(
      usersRepo as never,
      contactsRepo as never,
      participantsRepo as never,
      messagesRepo as never,
      receiptsRepo as never,
    );

    const res = await service.poll('u-1');
    expect(usersRepo.update).toHaveBeenCalledWith('u-1', {
      lastSeenAt: expect.any(Date),
    });
    expect(res.onlineUserIds).toEqual(['c-online']);
    expect(res.newMessages).toEqual([]);
  });

  it('marks incoming messages as READ when activeConversationId matches', async () => {
    const now = new Date();
    const receipt = {
      userId: 'u-1',
      status: MessageReceiptStatus.SENT,
      deliveredAt: null,
      readAt: null,
    };
    const usersRepo = { update: vi.fn(async () => undefined) };
    const contactsRepo = { find: vi.fn(async () => []) };
    const participantsRepo = {
      find: vi.fn(async () => [{ conversationId: 'conv-1' }]),
    };
    const messagesRepo = {
      find: vi
        .fn()
        .mockResolvedValueOnce([
          {
            id: 'm-1',
            conversationId: 'conv-1',
            senderId: 'u-2',
            sender: { displayName: 'Rina' },
            kind: 'ping',
            text: 'PING!!!',
            timedSeconds: null,
            retractedAt: null,
            createdAt: now,
            receipts: [receipt],
          },
        ])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]),
    };
    const receiptsRepo = { save: vi.fn(async (rows: unknown) => rows) };

    const service = new SyncService(
      usersRepo as never,
      contactsRepo as never,
      participantsRepo as never,
      messagesRepo as never,
      receiptsRepo as never,
    );

    const res = await service.poll('u-1', undefined, 'conv-1');
    expect(res.newMessages).toHaveLength(1);
    expect(res.newMessages[0].text).toBe('PING!!!');
    expect(receipt.status).toBe(MessageReceiptStatus.READ);
    expect(receiptsRepo.save).toHaveBeenCalledTimes(1);
  });
});
