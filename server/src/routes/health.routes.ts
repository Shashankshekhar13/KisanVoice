import { Router } from "express";
import { isDatabaseConnected } from "../config/db";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/health", (_req, res) => {
  sendSuccess(res, 200, "KisanVoice API is healthy", {
    status: "ok",
    service: "kisanvoice-server",
    database: isDatabaseConnected() ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

export default router;
