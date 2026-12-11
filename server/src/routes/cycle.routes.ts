import { Router } from "express";
import mongoose from "mongoose";
import { type AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { validateBody } from "../middleware/validate";
import { Crop } from "../models/Crop";
import { CropCycle } from "../models/CropCycle";
import { Farm } from "../models/Farm";
import { Plot } from "../models/Plot";
import { sendSuccess } from "../utils/apiResponse";
import {
  type CompleteCycleInput,
  completeCycleSchema,
  type CreateCycleInput,
  createCycleSchema,
  type UpdateCycleInput,
  updateCycleSchema,
} from "../validators/farm.validator";

const router = Router();

function assertObjectId(id: string, label = "ID"): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`, "INVALID_ID");
  }
}

function validateHarvestDates(
  sowingDate: Date,
  expectedHarvestDate?: Date,
  actualHarvestDate?: Date
): void {
  if (expectedHarvestDate && expectedHarvestDate.getTime() < sowingDate.getTime()) {
    throw new AppError(
      400,
      "Expected harvest date cannot be before sowing date",
      "INVALID_HARVEST_DATE"
    );
  }
  if (actualHarvestDate && actualHarvestDate.getTime() < sowingDate.getTime()) {
    throw new AppError(
      400,
      "Actual harvest date cannot be before sowing date",
      "INVALID_HARVEST_DATE"
    );
  }
}

router.use(requireAuth);

router.post(
  "/plots/:plotId/cycles",
  validateBody(createCycleSchema),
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
          "Cannot start a crop cycle on an archived farm",
          "FARM_ARCHIVED"
        );
      }

      const body = req.body as CreateCycleInput;
      const crop = await Crop.findOne({ cropId: body.cropId }).lean();
      if (!crop) {
        throw new AppError(400, "Selected crop does not exist", "INVALID_CROP");
      }

      validateHarvestDates(
        body.sowingDate,
        body.expectedHarvestDate,
        body.actualHarvestDate
      );

      const cycle = await CropCycle.create({
        userId: req.user!._id,
        farmId: farm._id,
        plotId: plot._id,
        cropId: crop.cropId,
        cropName: crop.name,
        variety: body.variety,
        season: body.season,
        sowingDate: body.sowingDate,
        expectedHarvestDate: body.expectedHarvestDate,
        actualHarvestDate: body.actualHarvestDate,
        status: body.status,
        notes: body.notes,
      });

      sendSuccess(res, 201, "Crop cycle created successfully", { cycle });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  "/plots/:plotId/cycles",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { plotId } = req.params;
      assertObjectId(plotId, "plotId");

      const plot = await Plot.findOne({ _id: plotId, userId: req.user!._id });
      if (!plot) {
        throw new AppError(404, "Plot not found", "PLOT_NOT_FOUND");
      }

      const cycles = await CropCycle.find({
        plotId: plot._id,
        userId: req.user!._id,
      })
        .sort({ sowingDate: -1, createdAt: -1 })
        .lean();

      sendSuccess(res, 200, "Crop cycles retrieved successfully", { cycles });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  "/cycles/:cycleId",
  validateBody(updateCycleSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { cycleId } = req.params;
      assertObjectId(cycleId, "cycleId");

      const cycle = await CropCycle.findOne({
        _id: cycleId,
        userId: req.user!._id,
      });
      if (!cycle) {
        throw new AppError(404, "Crop cycle not found", "CYCLE_NOT_FOUND");
      }

      const body = req.body as UpdateCycleInput;
      const effectiveSowingDate = body.sowingDate ?? cycle.sowingDate;
      const effectiveExpected =
        body.expectedHarvestDate ?? cycle.expectedHarvestDate;
      const effectiveActual = body.actualHarvestDate ?? cycle.actualHarvestDate;

      validateHarvestDates(
        effectiveSowingDate,
        effectiveExpected,
        effectiveActual
      );

      if (body.variety !== undefined) cycle.variety = body.variety;
      if (body.season !== undefined) cycle.season = body.season;
      if (body.sowingDate !== undefined) cycle.sowingDate = body.sowingDate;
      if (body.expectedHarvestDate !== undefined) {
        cycle.expectedHarvestDate = body.expectedHarvestDate;
      }
      if (body.actualHarvestDate !== undefined) {
        cycle.actualHarvestDate = body.actualHarvestDate;
      }
      if (body.status !== undefined) cycle.status = body.status;
      if (body.notes !== undefined) cycle.notes = body.notes;

      await cycle.save();
      sendSuccess(res, 200, "Crop cycle updated successfully", { cycle });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/cycles/:cycleId/complete",
  validateBody(completeCycleSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { cycleId } = req.params;
      assertObjectId(cycleId, "cycleId");

      const cycle = await CropCycle.findOne({
        _id: cycleId,
        userId: req.user!._id,
      });
      if (!cycle) {
        throw new AppError(404, "Crop cycle not found", "CYCLE_NOT_FOUND");
      }

      const body = req.body as CompleteCycleInput;
      const harvestDate = body.actualHarvestDate ?? new Date();
      validateHarvestDates(cycle.sowingDate, undefined, harvestDate);

      cycle.status = "completed";
      cycle.actualHarvestDate = harvestDate;
      if (body.notes !== undefined) {
        cycle.notes = body.notes;
      }

      await cycle.save();
      sendSuccess(res, 200, "Crop cycle completed successfully", { cycle });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
