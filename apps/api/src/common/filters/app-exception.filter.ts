import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type ErrorResponse = {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    requestId?: string;
    path?: string;
    method?: string;
    timestamp: string;
  };
};

function toErrorResponse(params: {
  code: string;
  message: string;
  details?: unknown;
  req?: Request;
}): ErrorResponse {
  const { code, message, details, req } = params;

  const requestId =
    (req?.headers['x-request-id'] as string | undefined) ||
    (req as any)?.requestId ||
    undefined;

  return {
    ok: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
    meta: {
      requestId,
      path: req?.path,
      method: req?.method,
      timestamp: new Date().toISOString(),
    },
  };
}

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    // Nest HttpExceptions
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      // Nest can return either a string or an object
      if (typeof response === 'string') {
        const body = toErrorResponse({
          code: `HTTP_${status}`,
          message: response,
          req,
        });
        return res.status(status).json(body);
      }

      // Common Nest shape:
      // { statusCode, message, error }
      // Or our custom shape:
      // { message: 'Invalid ...', issues: [...] }
      const anyResp = response as any;

      const message =
        typeof anyResp?.message === 'string'
          ? anyResp.message
          : Array.isArray(anyResp?.message)
            ? anyResp.message.join('; ')
            : exception.message || 'Request failed';

      const details =
        anyResp?.issues !== undefined
          ? { issues: anyResp.issues }
          : // keep original response but avoid duplicating basic fields too much
            (() => {
              const { statusCode, error, ...rest } = anyResp ?? {};
              return Object.keys(rest).length ? rest : undefined;
            })();

      const code =
        status === HttpStatus.BAD_REQUEST
          ? 'BAD_REQUEST'
          : status === HttpStatus.UNAUTHORIZED
            ? 'UNAUTHORIZED'
            : status === HttpStatus.FORBIDDEN
              ? 'FORBIDDEN'
              : status === HttpStatus.NOT_FOUND
                ? 'NOT_FOUND'
                : `HTTP_${status}`;

      const body = toErrorResponse({
        code,
        message,
        details,
        req,
      });

      return res.status(status).json(body);
    }

    // Non-Http errors (coding bugs, thrown Error, etc.)
    const body = toErrorResponse({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Unexpected error',
      // Do not leak stack traces to clients by default
      details: undefined,
      req,
    });

    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
