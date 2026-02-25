import 'express';
import type { WorkspaceRole } from '../auth/rbac/roles';
import type { AuthUser } from '../auth/types/auth-user';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
    session?: unknown;
    auth?: {
      type: 'api-key';
      workspaceId: string;
      scopes: string[];
      apiKeyId: string;
    };
    workspace?: { id: string; role: WorkspaceRole };
  }
}
