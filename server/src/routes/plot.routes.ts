import { Router } from "express";
import mongoose from "mongoose";
import { type AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { validateBody } from "../middleware/validate";
import { Farm } from "../models/Farm";
import { Plot } from "../models/Plot";
import { sendSuccess } from "../utils/apiResponse";
import {
  type CreatePlotInput,
  createPlotSchema,
  type UpdatePlotInput,
  updatePlotSchema,
} from "../validators/farm.validator";

const router = Router();

function assertObjectId(id: string, label = "ID"): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`, "INVALID_ID");
  }
}

router.use(requireAuth);

router.post(
  "/farms/:farmId/plots",
  validateBody(createPlotSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { farmId } = req.params;
      assertObjectId(farmId, "farmId");

      const farm = await Farm.findOne({ _id: farmId, userId: req.user!._id });
      if (!farm) {
        throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
      }
      if (farm.isArchived) {
        throw new AppError(
          400,
          "Cannot add plots to an archived farm",
          "FARM_ARCHIVED"
        );
      }

      const body = req.body as CreatePlotInput;
      const plot = await Plot.create({
        ...body,
        farmId: farm._id,
        userId: req.user!._id,
      });

      sendSuccess(res, 201, "Plot created successfully", { plot });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  "/farms/:farmId/plots",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { farmId } = req.params;
      assertObjectId(farmId, "farmId");

      const farm = await Farm.findOne({ _id: farmId, userId: req.user!._id });
      if (!farm) {
        throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
      }

      const plots = await Plot.find({ farmId: farm._id, userId: req.user!._id })
        .sort({ createdAt: 1 })
        .lean();

      sendSuccess(res, 200, "Plots retrieved successfully", { plots });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/plots/:plotId", async (req: AuthenticatedRequest, res, next) => {
  try {
    const { plotId } = req.params;
    assertObjectId(plotId, "plotId");

    const plot = await Plot.findOne({
      _id: plotId,
      userId: req.user!._id,
    }).lean();
    if (!plot) {
      throw new AppError(404, "Plot not found", "PLOT_NOT_FOUND");
    }

    sendSuccess(res, 200, "Plot retrieved successfully", { plot });
  } catch (err) {
    next(err);
  }
});

router.patch(
  "/plots/:plotId",
  validateBody(updatePlotSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { plotId } = req.params;
      assertObjectId(plotId, "plotId");

      const plot = await Plot.findOne({ _id: plotId, userId: req.user!._id });
      if (!plot) {
        throw new AppError(404, "Plot not found", "PLOT_NOT_FOUND");
      }

      const farm = await Farm.findOne({
        _id: plot.farmId,
        userId: req.user!._id,
      });
      if (!farm) {
        throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
      }
      if (farm.isArchived) {
        throw new AppError(
          400,
          "Cannot modify plots on an archived farm",
          "FARM_ARCHIVED"
        );
      }

      const body = req.body as UpdatePlotInput;
      if (body.name !== undefined) plot.name = body.name;
      if (body.areaAcres !== undefined) plot.areaAcres = body.areaAcres;
      if (body.notes !== undefined) plot.notes = body.notes;

      await plot.save();
      sendSuccess(res, 200, "Plot updated successfully", { plot });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
