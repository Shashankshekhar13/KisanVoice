import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { RevokedToken } from "../models/RevokedToken";
import { type IUser, User } from "../models/User";
import { sendError } from "../utils/apiResponse";
import { verifyAuthToken } from "../utils/jwt";

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  authToken?: {
    jti: string;
    exp?: number;
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      sendError(res, 401, "Authentication required", "AUTH_REQUIRED");
      return;
    }

    const token = header.slice(7).trim();
    if (!token) {
      sendError(res, 401, "Authentication required", "AUTH_REQUIRED");
      return;
    }

    const payload = verifyAuthToken(token);

    const revoked = await RevokedToken.exists({ jti: payload.jti });
    if (revoked) {
      sendError(
        res,
        401,
        "Authentication token has been revoked",
        "TOKEN_REVOKED"
      );
      return;
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      sendError(res, 401, "User account no longer exists", "USER_NOT_FOUND");
      return;
    }

    req.user = user;
    req.authToken = { jti: payload.jti, exp: payload.exp };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      sendError(res, 401, "Authentication token has expired", "TOKEN_EXPIRED");
      return;
    }
    if (err instanceof jwt.JsonWebTokenError) {
      sendError(res, 401, "Invalid authentication token", "INVALID_TOKEN");
      return;
    }
    next(err);
  }
}
