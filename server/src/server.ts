import type { Server } from "node:http";
import { createApp } from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { env } from "./config/env";

let httpServer: Server | null = null;
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}. Shutting down gracefully...`);

  try {
    if (httpServer) {
      await new Promise<void>((resolve, reject) => {
        httpServer!.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDatabase();
    console.log("Shutdown complete.");
    process.exit(0);
  } catch (err) {
    console.error("Error during graceful shutdown:", err);
    process.exit(1);
  }
}

async function start(): Promise<void> {
  try {
    await connectDatabase(env.mongoUri);
    console.log("Connected to MongoDB.");

    const app = createApp();
    httpServer = app.listen(env.port, () => {
      console.log(`KisanVoice server listening on port ${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start KisanVoice server:", err);
    process.exit(1);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void start();
