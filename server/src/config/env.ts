import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().trim().min(1, "MONGO_URI is required").optional(),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long")
    .optional(),
  JWT_EXPIRES_IN: z.string().trim().min(1).default("7d"),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://127.0.0.1:5173"),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
});

export interface EnvConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  mongoUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  authRateLimitWindowMs: number;
  authRateLimitMax: number;
}

export function loadEnv(): EnvConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = parsed.data;
  const isTest = data.NODE_ENV === "test";

  const mongoUri = data.MONGO_URI ?? (isTest ? "mongodb://127.0.0.1:27017/kisanvoice_test" : "");
  if (!mongoUri) {
    throw new Error("Invalid environment configuration: MONGO_URI is required");
  }

  const jwtSecret =
    data.JWT_SECRET ??
    (isTest ? "test-only-jwt-secret-key-minimum-32-chars" : "");
  if (!jwtSecret) {
    throw new Error(
      "Invalid environment configuration: JWT_SECRET is required (min 32 chars)"
    );
  }

  const corsOrigins = data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    mongoUri,
    jwtSecret,
    jwtExpiresIn: data.JWT_EXPIRES_IN,
    corsOrigins,
    authRateLimitWindowMs: data.AUTH_RATE_LIMIT_WINDOW_MS,
    authRateLimitMax: data.AUTH_RATE_LIMIT_MAX,
  };
}

export const env = loadEnv();
