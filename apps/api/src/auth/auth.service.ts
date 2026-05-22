import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Role } from "@prisma/client";
import argon2 from "argon2";
import { PrismaService } from "../common/prisma/prisma.service";
import { LoginDto, RegisterDto } from "./dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw new ConflictException("Email already registered");
    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        name: dto.name,
        passwordHash,
        memberships: {
          create: {
            role: Role.OWNER,
            business: { create: { name: dto.businessName, locale: "ru", currency: "RUB" } }
          }
        }
      },
      include: { memberships: true }
    });
    return this.issueTokens(user.id, user.email, user.memberships[0]?.businessId, [Role.OWNER]);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { memberships: true }
    });
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException("Invalid credentials");
    }
    const membership = user.memberships[0];
    return this.issueTokens(user.id, user.email, membership?.businessId, membership ? [membership.role] : []);
  }

  async refresh(refreshToken: string) {
    const payload = await this.jwt.verifyAsync<{ sub: string; sessionId: string }>(refreshToken, {
      secret: this.config.getOrThrow("JWT_REFRESH_SECRET")
    });
    const session = await this.prisma.session.findUnique({ where: { id: payload.sessionId }, include: { user: true } });
    if (!session || session.revokedAt || !(await argon2.verify(session.refreshTokenHash, refreshToken))) {
      throw new UnauthorizedException("Invalid refresh token");
    }
    const membership = await this.prisma.membership.findFirst({ where: { userId: payload.sub } });
    return this.issueTokens(session.user.id, session.user.email, membership?.businessId, membership ? [membership.role] : []);
  }

  private async issueTokens(userId: string, email: string, businessId: string | undefined, roles: Role[]) {
    const session = await this.prisma.session.create({
      data: { userId, refreshTokenHash: "pending", expiresAt: new Date(Date.now() + 30 * 86400_000) }
    });
    const accessToken = await this.jwt.signAsync(
      { sub: userId, email, businessId, roles },
      { secret: this.config.getOrThrow("JWT_ACCESS_SECRET"), expiresIn: this.config.get("JWT_ACCESS_TTL", "15m") }
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, sessionId: session.id },
      { secret: this.config.getOrThrow("JWT_REFRESH_SECRET"), expiresIn: this.config.get("JWT_REFRESH_TTL", "30d") }
    );
    await this.prisma.session.update({
      where: { id: session.id },
      data: { refreshTokenHash: await argon2.hash(refreshToken) }
    });
    return { accessToken, refreshToken, user: { id: userId, email, businessId, roles } };
  }
}
