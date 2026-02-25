import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ExecutionContext } from '@nestjs/common';

/**
 * Custom throttler keying strategy.
 * - API Key: apikey:<apiKeyId>
 * - Session user: user:<userId>
 * - Fallback: ip:<ip>
 *
 * This makes rate limiting fair under NAT and consistent for API keys.
 */
@Injectable()
export class ThrottlerAuthGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // API key auth (expects req.auth injected by ApiKeyGuard)
    if (req?.auth?.type === 'api-key' && req?.auth?.apiKeyId) {
      return `apikey:${req.auth.apiKeyId}`;
    }

    // Session auth (expects req.user injected by your Better Auth guard/middleware)
    if (req?.user?.id) {
      return `user:${req.user.id}`;
    }

    const ip =
      req?.ip ??
      (typeof req?.headers?.['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : undefined) ??
      'unknown';

    return `ip:${ip}`;
  }

  protected getRequestResponse(context: ExecutionContext) {
    const http = context.switchToHttp();
    return { req: http.getRequest(), res: http.getResponse() };
  }
}
