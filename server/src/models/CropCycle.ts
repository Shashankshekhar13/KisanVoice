import mongoose, { type Document, Schema } from "mongoose";
import type { CropSeason } from "./Crop";

export type CropCycleStatus = "planned" | "active" | "completed" | "failed";

export interface ICropCycle extends Document {
  userId: mongoose.Types.ObjectId;
  farmId: mongoose.Types.ObjectId;
  plotId: mongoose.Types.ObjectId;
  cropId: string;
  cropName: {
    en: string;
    hi: string;
  };
  variety?: string;
  season?: CropSeason;
  sowingDate: Date;
  expectedHarvestDate?: Date;
  actualHarvestDate?: Date;
  status: CropCycleStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const cropCycleSchema = new Schema<ICropCycle>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    farmId: {
      type: Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },
    plotId: {
      type: Schema.Types.ObjectId,
      ref: "Plot",
      required: true,
      index: true,
    },
    cropId: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    cropName: {
      en: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    variety: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    season: {
      type: String,
      enum: ["kharif", "rabi", "zaid", "perennial"],
    },
    sowingDate: {
      type: Date,
      required: true,
    },
    expectedHarvestDate: {
      type: Date,
    },
    actualHarvestDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["planned", "active", "completed", "failed"],
      default: "active",
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

cropCycleSchema.index({ plotId: 1, sowingDate: -1 });
cropCycleSchema.index({ farmId: 1, userId: 1, sowingDate: -1 });

export const CropCycle = mongoose.model<ICropCycle>(
  "CropCycle",
  cropCycleSchema
);
