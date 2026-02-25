import { SetMetadata } from '@nestjs/common';

export const REQUIRED_SCOPES_KEY = 'required_scopes';

/**
 * Requires one or more scopes for API-key authenticated requests.
 * Session-authenticated requests are not blocked by scopes here (RBAC should handle them).
 */
export function RequireScope(...scopes: string[]) {
  return SetMetadata(REQUIRED_SCOPES_KEY, scopes);
}
