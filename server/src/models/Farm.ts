import mongoose, { type Document, Schema } from "mongoose";

export type SoilType =
  | "alluvial"
  | "black"
  | "red"
  | "laterite"
  | "sandy"
  | "loamy"
  | "other";

export type IrrigationType =
  | "rainfed"
  | "drip"
  | "sprinkler"
  | "canal"
  | "borewell"
  | "other";

export interface IFarm extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  location: {
    place: string;
    district?: string;
    state?: string;
    latitude?: number;
    longitude?: number;
  };
  totalAreaAcres?: number;
  soilType?: SoilType;
  irrigationType?: IrrigationType;
  notes?: string;
  isArchived: boolean;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const farmSchema = new Schema<IFarm>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    location: {
      place: { type: String, required: true, trim: true, maxlength: 150 },
      district: { type: String, trim: true, maxlength: 100 },
      state: { type: String, trim: true, maxlength: 100 },
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
    },
    totalAreaAcres: {
      type: Number,
      min: 0,
    },
    soilType: {
      type: String,
      enum: ["alluvial", "black", "red", "laterite", "sandy", "loamy", "other"],
    },
    irrigationType: {
      type: String,
      enum: ["rainfed", "drip", "sprinkler", "canal", "borewell", "other"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

farmSchema.index({ userId: 1, isArchived: 1, createdAt: -1 });

export const Farm = mongoose.model<IFarm>("Farm", farmSchema);
