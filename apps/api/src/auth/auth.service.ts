import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import crypto from 'crypto';
import { prisma } from '@orionops/db';

function sha256(input: string) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(input: {
    email: string;
    password: string;
    name?: string;
    workspaceName?: string;
  }) {
    const email = input.email.toLowerCase().trim();
    const passwordHash = await argon2.hash(input.password);

    // Creates user and a default workspace with OWNER membership (multi-tenant bootstrap)
    const user = await prisma.user.create({
      data: {
        email,
        name: input.name?.trim() || null,
        passwordHash,
        memberships: {
          create: {
            role: 'OWNER',
            workspace: {
              create: { name: input.workspaceName?.trim() || 'My Workspace' },
            },
          },
        },
      },
      select: { id: true, email: true },
    });

    return this.issueTokens(user.id, user.email);
  }

  async login(input: { email: string; password: string }) {
    const email = input.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    });

    if (!user?.passwordHash)
      throw new UnauthorizedException('Invalid credentials');

    const ok = await argon2.verify(user.passwordHash, input.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user.id, user.email);
  }

  async refresh(refreshTokenRaw: string) {
    if (!refreshTokenRaw)
      throw new UnauthorizedException('Missing refresh token');

    const tokenHash = sha256(refreshTokenRaw);

    const token = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true } } },
    });

    if (!token || token.revokedAt || token.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Rotate refresh token
    await prisma.refreshToken.update({
      where: { id: token.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(token.user.id, token.user.email);
  }

  async logout(refreshTokenRaw?: string) {
    if (!refreshTokenRaw) return;

    const tokenHash = sha256(refreshTokenRaw);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(userId: string, email: string) {
    const accessTtl = Number(
      this.config.get('ACCESS_TOKEN_TTL_SECONDS') ?? 900,
    );
    const refreshDays = Number(this.config.get('REFRESH_TOKEN_TTL_DAYS') ?? 30);

    const accessToken = await this.jwt.signAsync(
      { sub: userId, email },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: accessTtl,
      },
    );

    const refreshTokenRaw = crypto.randomBytes(48).toString('hex');
    const refreshTokenHash = sha256(refreshTokenRaw);

    await prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: refreshTokenHash,
        expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshTokenRaw };
  }
}
