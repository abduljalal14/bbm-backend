import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private readonly memoryCounters = new Map<string, { count: number; expiresAt: number }>();
  private readonly memoryPresence = new Map<string, number>();

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const enabled = this.config.get<string>('REDIS_ENABLED', 'false') === 'true';
    if (!enabled) {
      this.logger.log('Redis disabled (REDIS_ENABLED=false); using built-in in-memory mode.');
      return;
    }

    const host = this.config.get<string>('REDIS_HOST', 'localhost');
    const port = this.config.get<number>('REDIS_PORT', 6379);
    const password = this.config.get<string>('REDIS_PASSWORD') || undefined;

    this.client = new Redis({
      host,
      port,
      password,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
    });

    this.client.on('error', (err) => {
      this.logger.warn(`Redis connection warning (${host}:${port}): ${err.message}`);
    });

    this.client.connect().catch(() => {
      this.logger.warn('Redis unavailable; falling back to in-memory presence/rate-limits.');
    });
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit().catch(() => undefined);
    }
  }

  async ping(): Promise<'up' | 'fallback'> {
    if (this.client && this.client.status === 'ready') {
      try {
        const res = await this.client.ping();
        return res === 'PONG' ? 'up' : 'fallback';
      } catch {
        return 'fallback';
      }
    }
    return 'fallback';
  }

  async setUserOnline(userId: string, ttlSec = 120): Promise<void> {
    if (this.client && this.client.status === 'ready') {
      await this.client.set(`presence:user:${userId}`, 'online', 'EX', ttlSec);
      return;
    }
    this.memoryPresence.set(userId, Date.now() + ttlSec * 1000);
  }

  async setUserOffline(userId: string): Promise<void> {
    if (this.client && this.client.status === 'ready') {
      await this.client.del(`presence:user:${userId}`);
      return;
    }
    this.memoryPresence.delete(userId);
  }

  async isUserOnline(userId: string): Promise<boolean> {
    if (this.client && this.client.status === 'ready') {
      return (await this.client.exists(`presence:user:${userId}`)) === 1;
    }
    const exp = this.memoryPresence.get(userId);
    if (!exp) return false;
    if (Date.now() > exp) {
      this.memoryPresence.delete(userId);
      return false;
    }
    return true;
  }

  /**
   * Sliding rate-limit check (used e.g. to prevent PING!!! spam: max 3 per 10s).
   */
  async checkRateLimit(key: string, maxCount: number, windowSec: number): Promise<boolean> {
    if (this.client && this.client.status === 'ready') {
      const count = await this.client.incr(key);
      if (count === 1) {
        await this.client.expire(key, windowSec);
      }
      return count <= maxCount;
    }

    const now = Date.now();
    const existing = this.memoryCounters.get(key);
    if (!existing || now > existing.expiresAt) {
      this.memoryCounters.set(key, { count: 1, expiresAt: now + windowSec * 1000 });
      return true;
    }
    existing.count += 1;
    return existing.count <= maxCount;
  }
}
