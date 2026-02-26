import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

// Adds (or preserves) x-request-id for every request.
// This is useful for logs, audit correlation, and debugging in production.
export function RequestIdMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const incoming = req.headers['x-request-id'];
    const requestId =
      typeof incoming === 'string' && incoming.trim().length > 0
        ? incoming.trim()
        : randomUUID();

    // Attach to request for internal access
    (req as any).requestId = requestId;

    // Echo back to client
    res.setHeader('x-request-id', requestId);

    next();
  };
}
