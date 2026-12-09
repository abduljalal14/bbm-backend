import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

function createMockUsersRepo() {
  return {
    findOne: vi.fn(),
    exists: vi.fn(),
    create: vi.fn((data: Record<string, unknown>) => ({ id: 'u-1', ...data })),
    save: vi.fn(async (u: Record<string, unknown>) => u),
    update: vi.fn(async () => undefined),
    createQueryBuilder: vi.fn(),
  };
}

describe('AuthService', () => {
  const jwtService = {
    signAsync: vi.fn(async () => 'mock-jwt-token'),
    verifyAsync: vi.fn(),
  } as unknown as JwtService;

  const config = {
    get: vi.fn((_k: string, fallback: string) => fallback),
  } as unknown as ConfigService;

  it('registers a new user with a unique 8-char BBM PIN and returns JWT tokens', async () => {
    const repo = createMockUsersRepo();
    repo.findOne.mockResolvedValue(null);
    repo.exists.mockResolvedValue(false);

    const service = new AuthService(repo as never, jwtService, config);
    const res = await service.register({
      displayName: 'Budi Santoso',
      email: 'BUDI@BBM.LOCAL',
      password: 'Password123!',
    });

    expect(res.user.email).toBe('budi@bbm.local');
    expect(res.user.bbmPin).toMatch(/^[A-F0-9]{8}$/);
    expect(res.accessToken).toBe('mock-jwt-token');
    expect(res.refreshToken).toBe('mock-jwt-token');
  });

  it('throws ConflictException when registering an existing email', async () => {
    const repo = createMockUsersRepo();
    repo.findOne.mockResolvedValue({ id: 'existing' });

    const service = new AuthService(repo as never, jwtService, config);
    await expect(
      service.register({
        displayName: 'Budi',
        email: 'budi@bbm.local',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws UnauthorizedException when login user does not exist', async () => {
    const repo = createMockUsersRepo();
    repo.createQueryBuilder.mockReturnValue({
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getOne: vi.fn().mockResolvedValue(null),
    });

    const service = new AuthService(repo as never, jwtService, config);
    await expect(
      service.login({ email: 'missing@bbm.local', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
