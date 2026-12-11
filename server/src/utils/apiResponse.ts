import type { Response } from "express";

export interface ApiResponseBody<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  error: {
    code: string;
    details?: unknown;
  } | null;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T | null = null
): Response<ApiResponseBody<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    error: null,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code: string,
  details?: unknown
): Response<ApiResponseBody<null>> {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    error: details !== undefined ? { code, details } : { code },
  });
}
