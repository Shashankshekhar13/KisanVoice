import { z } from "zod";

const optionalLocationField = z
  .string()
  .trim()
  .max(100, "Must be 100 characters or fewer")
  .optional()
  .transform((val) => (val === "" ? undefined : val));

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be 100 characters or fewer"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password must be 128 characters or fewer")
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  preferredLanguage: z.enum(["en", "hi"]).default("en"),
  village: optionalLocationField,
  district: optionalLocationField,
  state: optionalLocationField,
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
