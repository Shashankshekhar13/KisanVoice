import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  jti: string;
  iat?: number;
  exp?: number;
}

export function signAuthToken(
  userId: string,
  email: string,
  expiresIn: SignOptions["expiresIn"] = env.jwtExpiresIn as SignOptions["expiresIn"]
): { token: string; jti: string; expiresAt: Date } {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: userId, email, jti },
    env.jwtSecret,
    { expiresIn }
  );

  const decoded = jwt.decode(token) as AuthTokenPayload | null;
  const expiresAt = decoded?.exp
    ? new Date(decoded.exp * 1000)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return { token, jti, expiresAt };
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret);
  if (typeof decoded === "string" || !decoded.sub || !decoded.jti) {
    throw new jwt.JsonWebTokenError("Invalid token payload");
  }
  return decoded as AuthTokenPayload;
}
