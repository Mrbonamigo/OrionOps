import { SetMetadata } from '@nestjs/common';
import type { WorkspaceRole } from './roles';

export const REQUIRE_ROLE_KEY = 'requireRole';
export const RequireRole = (minRole: WorkspaceRole) =>
  SetMetadata(REQUIRE_ROLE_KEY, minRole);
