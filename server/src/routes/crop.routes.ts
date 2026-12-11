import { Router } from "express";
import { AppError } from "../middleware/errorHandler";
import { Crop } from "../models/Crop";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.aiSupported === "true") {
      filter.aiSupported = true;
    } else if (req.query.aiSupported === "false") {
      filter.aiSupported = false;
    }

    const crops = await Crop.find(filter).sort({ cropId: 1 }).lean();
    sendSuccess(res, 200, "Crops retrieved successfully", { crops });
  } catch (err) {
    next(err);
  }
});

router.get("/:cropId", async (req, res, next) => {
  try {
    const cropId = req.params.cropId.trim().toLowerCase();
    const crop = await Crop.findOne({ cropId }).lean();
    if (!crop) {
      throw new AppError(404, "Crop not found", "CROP_NOT_FOUND");
    }
    sendSuccess(res, 200, "Crop retrieved successfully", { crop });
  } catch (err) {
    next(err);
  }
});

export default router;
