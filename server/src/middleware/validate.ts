import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { sendError } from "../utils/apiResponse";

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      sendError(res, 400, "Validation failed", "VALIDATION_ERROR", details);
      return;
    }
    req.body = result.data;
    next();
  };
}
