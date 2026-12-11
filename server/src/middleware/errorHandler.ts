import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodError } from "zod";
import { env } from "../config/env";
import { sendError } from "../utils/apiResponse";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, message: string, code = "APP_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(
    res,
    404,
    `Route ${req.method} ${req.originalUrl} not found`,
    "ROUTE_NOT_FOUND"
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message, err.code);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    sendError(res, 400, "Validation failed", "VALIDATION_ERROR", details);
    return;
  }

  if (err instanceof jwt.TokenExpiredError) {
    sendError(res, 401, "Authentication token has expired", "TOKEN_EXPIRED");
    return;
  }

  if (err instanceof jwt.JsonWebTokenError) {
    sendError(res, 401, "Invalid authentication token", "INVALID_TOKEN");
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  ) {
    sendError(res, 409, "Resource already exists", "DUPLICATE_RESOURCE");
    return;
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    sendError(res, 400, "Malformed JSON request body", "INVALID_JSON");
    return;
  }

  if (env.nodeEnv !== "production" && env.nodeEnv !== "test") {
    console.error("Unhandled server error:", err);
  }

  sendError(res, 500, "Internal server error", "INTERNAL_SERVER_ERROR");
}
