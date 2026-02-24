import 'express-serve-static-core';

declare module 'express-serve-static-core' {
  interface Request {
    requestId?: string;
    workspaceMembership?: { workspaceId: string; userId: string; role: string };
  }
}
