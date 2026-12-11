import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { authRateLimiter } from "./middleware/rateLimit";
import authRoutes from "./routes/auth.routes";
import cropRoutes from "./routes/crop.routes";
import cycleRoutes from "./routes/cycle.routes";
import farmRoutes from "./routes/farm.routes";
import healthRoutes from "./routes/health.routes";
import plotRoutes from "./routes/plot.routes";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server / Postman / test requests with no Origin header
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
    })
  );

  if (env.nodeEnv !== "test") {
    // Log method, path, status, and response time only (no headers/body/tokens)
    app.use(morgan(":method :url :status :response-time ms"));
  }

  app.use(express.json({ limit: "1mb" }));

  app.use("/api/v1", healthRoutes);
  app.use("/api/v1/auth", authRateLimiter, authRoutes);
  app.use("/api/v1/crops", cropRoutes);
  app.use("/api/v1/farms", farmRoutes);
  app.use("/api/v1", plotRoutes);
  app.use("/api/v1", cycleRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
