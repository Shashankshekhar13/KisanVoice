import { Router } from "express";
import mongoose from "mongoose";
import { type AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { validateBody } from "../middleware/validate";
import { CropCycle } from "../models/CropCycle";
import { Farm } from "../models/Farm";
import { Plot } from "../models/Plot";
import { sendSuccess } from "../utils/apiResponse";
import {
  type CreateFarmInput,
  createFarmSchema,
  type UpdateFarmInput,
  updateFarmSchema,
} from "../validators/farm.validator";

const router = Router();

function assertObjectId(id: string, label = "ID"): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`, "INVALID_ID");
  }
}

router.use(requireAuth);

router.get("/", async (req: AuthenticatedRequest, res, next) => {
  try {
    const includeArchived = req.query.includeArchived === "true";
    const filter: Record<string, unknown> = { userId: req.user!._id };
    if (!includeArchived) {
      filter.isArchived = false;
    }

    const farms = await Farm.find(filter).sort({ createdAt: -1 }).lean();
    sendSuccess(res, 200, "Farms retrieved successfully", { farms });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  validateBody(createFarmSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = req.body as CreateFarmInput;
      const farm = await Farm.create({
        ...body,
        userId: req.user!._id,
        isArchived: false,
        archivedAt: null,
      });

      sendSuccess(res, 201, "Farm created successfully", { farm });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:farmId", async (req: AuthenticatedRequest, res, next) => {
  try {
    const { farmId } = req.params;
    assertObjectId(farmId, "farmId");

    const farm = await Farm.findOne({
      _id: farmId,
      userId: req.user!._id,
    }).lean();
    if (!farm) {
      throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
    }

    const plots = await Plot.find({ farmId: farm._id, userId: req.user!._id })
      .sort({ createdAt: 1 })
      .lean();

    sendSuccess(res, 200, "Farm retrieved successfully", { farm, plots });
  } catch (err) {
    next(err);
  }
});

router.patch(
  "/:farmId",
  validateBody(updateFarmSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { farmId } = req.params;
      assertObjectId(farmId, "farmId");

      const farm = await Farm.findOne({ _id: farmId, userId: req.user!._id });
      if (!farm) {
        throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
      }

      const body = req.body as UpdateFarmInput;
      if (body.name !== undefined) farm.name = body.name;
      if (body.location !== undefined) farm.location = body.location;
      if (body.totalAreaAcres !== undefined) {
        farm.totalAreaAcres = body.totalAreaAcres;
      }
      if (body.soilType !== undefined) farm.soilType = body.soilType;
      if (body.irrigationType !== undefined) {
        farm.irrigationType = body.irrigationType;
      }
      if (body.notes !== undefined) farm.notes = body.notes;

      await farm.save();
      sendSuccess(res, 200, "Farm updated successfully", { farm });
    } catch (err) {
      next(err);
    }
  }
);

router.post("/:farmId/archive", async (req: AuthenticatedRequest, res, next) => {
  try {
    const { farmId } = req.params;
    assertObjectId(farmId, "farmId");

    const farm = await Farm.findOne({ _id: farmId, userId: req.user!._id });
    if (!farm) {
      throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
    }

    if (!farm.isArchived) {
      farm.isArchived = true;
      farm.archivedAt = new Date();
      await farm.save();
    }

    sendSuccess(res, 200, "Farm archived successfully", { farm });
  } catch (err) {
    next(err);
  }
});

router.get("/:farmId/history", async (req: AuthenticatedRequest, res, next) => {
  try {
    const { farmId } = req.params;
    assertObjectId(farmId, "farmId");

    const farm = await Farm.findOne({
      _id: farmId,
      userId: req.user!._id,
    }).lean();
    if (!farm) {
      throw new AppError(404, "Farm not found", "FARM_NOT_FOUND");
    }

    const [plots, cycles] = await Promise.all([
      Plot.find({ farmId: farm._id, userId: req.user!._id })
        .sort({ createdAt: 1 })
        .lean(),
      CropCycle.find({ farmId: farm._id, userId: req.user!._id })
        .sort({ sowingDate: -1, createdAt: -1 })
        .lean(),
    ]);

    sendSuccess(res, 200, "Farm history retrieved successfully", {
      farm,
      plots,
      cycles,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
