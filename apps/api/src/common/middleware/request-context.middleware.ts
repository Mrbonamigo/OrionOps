import type { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';
import { runWithRequestContext } from '../request-context/storage';

type RequestWithContext = Request & { requestId?: string };

function firstHeader(req: Request, name: string): string | null {
  const v = req.headers[name];
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v[0] ?? null;
  return null;
}

export function requestContext(
  req: RequestWithContext,
  _res: Response,
  next: NextFunction,
) {
  const incomingRequestId =
    firstHeader(req, 'x-request-id')?.trim() ||
    firstHeader(req, 'x-correlation-id')?.trim();

  const requestId =
    incomingRequestId && incomingRequestId.length > 0
      ? incomingRequestId
      : crypto.randomUUID();

  // Express may return ::1 locally; that’s fine.
  const ip = req.ip ?? req.socket?.remoteAddress ?? null;

  const userAgent = firstHeader(req, 'user-agent');

  req.requestId = requestId;

  runWithRequestContext({ requestId, ip, userAgent }, () => next());
}
