import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.details && !env.isProduction ? { details: err.details } : {}),
      ...(err.code === 'VALIDATION_ERROR' && err.details ? { details: err.details } : {}),
    });
    return;
  }

  // Handle Express JSON body syntax errors safely
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: 'Malformed JSON request body',
      code: 'INVALID_JSON',
    });
    return;
  }

  // Never log raw headers/bodies that could contain tokens; log safe summary only
  const errSummary = err instanceof Error ? err.message : 'Unexpected server error';
  console.error(`[CareerPilot API Error] ${req.method} ${req.path}: ${errSummary}`);

  res.status(500).json({
    error: env.isProduction ? 'Internal server error' : errSummary,
    code: 'INTERNAL_ERROR',
  });
}
