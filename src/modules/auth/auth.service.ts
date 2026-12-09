import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { generateBbmPin } from '../../common/utils/pin-generator.js';
import { User } from '../../database/entities/user.entity.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';
import { JwtPayload } from './strategies/jwt.strategy.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.usersRepo.findOne({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const bbmPin = await this.generateUniquePin();
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = this.usersRepo.create({
      email: normalizedEmail,
      displayName: dto.displayName.trim(),
      bbmPin,
      passwordHash,
      avatarIndex: Math.floor(Math.random() * 15),
    });

    const saved = await this.usersRepo.save(user);
    const tokens = await this.issueTokens(saved);

    return {
      user: this.sanitizeUser(saved),
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.usersRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: normalizedEmail })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.usersRepo.update(user.id, { lastSeenAt: new Date() });
    const tokens = await this.issueTokens(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.get<string>(
          'JWT_REFRESH_SECRET',
          'dev-jwt-refresh-secret-change-in-production',
        ),
      });
      const user = await this.usersRepo.findOne({ where: { id: payload.sub } });
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      return this.issueTokens(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async me(userId: string) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    return this.sanitizeUser(user);
  }

  private async generateUniquePin(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = generateBbmPin();
      const exists = await this.usersRepo.exists({ where: { bbmPin: candidate } });
      if (!exists) return candidate;
    }
    throw new ConflictException('Failed to allocate a unique BBM PIN');
  }

  private async issueTokens(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      bbmPin: user.bbmPin,
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>(
          'JWT_SECRET',
          'dev-jwt-secret-change-in-production',
        ),
        expiresIn: '1d',
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>(
          'JWT_REFRESH_SECRET',
          'dev-jwt-refresh-secret-change-in-production',
        ),
        expiresIn: '30d',
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: User) {
    return {
      id: user.id,
      bbmPin: user.bbmPin,
      email: user.email,
      displayName: user.displayName,
      statusMessage: user.statusMessage,
      availability: user.availability,
      listeningTo: user.listeningTo,
      avatarColor: user.avatarColor,
      avatarIndex: user.avatarIndex,
      avatarUrl: user.avatarUrl,
      lastSeenAt: user.lastSeenAt,
    };
  }
}
