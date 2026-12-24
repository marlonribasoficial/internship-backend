import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { Strategy } from 'passport-custom';
import appleSigninAuth from 'apple-signin-auth';
import { OAuthProfile } from '../interfaces/oauth-profile.interface';

@Injectable()
export class AppleStrategy extends PassportStrategy(Strategy, 'apple') {
  private readonly logger = new Logger(AppleStrategy.name);

  constructor(private readonly configService: ConfigService) {
    super();
  }

  async validate(req: Request): Promise<OAuthProfile> {
    const { identityToken, name } = (req.body ?? {}) as {
      identityToken?: string;
      name?: string;
    };

    if (!identityToken) {
      throw new UnauthorizedException('identityToken is required');
    }

    try {
      const payload = await appleSigninAuth.verifyIdToken(identityToken, {
        audience: this.configService.getOrThrow<string>('APPLE_CLIENT_ID'),
      });

      const profile: OAuthProfile = {
        appleId: payload.sub,
        email: payload.email,
        name: name ?? payload.email?.split('@')[0] ?? 'User',
      };

      this.logger.log(
        `Apple login — appleId: ${profile.appleId}, email: ${profile.email}, name: ${profile.name}`,
      );

      return profile;
    } catch {
      throw new UnauthorizedException('Invalid Apple identity token');
    }
  }
}
