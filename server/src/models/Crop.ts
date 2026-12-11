import mongoose, { type Document, Schema } from "mongoose";

export type CropSeason = "kharif" | "rabi" | "zaid" | "perennial";
export type CropCategory =
  | "vegetable"
  | "fruit"
  | "cereal"
  | "pulse"
  | "oilseed"
  | "cash_crop"
  | "other";

export interface ICrop extends Document {
  cropId: string;
  name: {
    en: string;
    hi: string;
  };
  aliases: string[];
  category: CropCategory;
  seasons: CropSeason[];
  aiSupported: boolean;
  modelIdentifier: string | null;
  verifiedSources: { title: string; url: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const sourceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const cropSchema = new Schema<ICrop>(
  {
    cropId: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: {
      en: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    aliases: {
      type: [String],
      default: [],
    },
    category: {
      type: String,
      enum: [
        "vegetable",
        "fruit",
        "cereal",
        "pulse",
        "oilseed",
        "cash_crop",
        "other",
      ],
      default: "other",
    },
    seasons: {
      type: [String],
      enum: ["kharif", "rabi", "zaid", "perennial"],
      default: [],
    },
    aiSupported: {
      type: Boolean,
      required: true,
      default: false,
    },
    modelIdentifier: {
      type: String,
      default: null,
      trim: true,
    },
    verifiedSources: {
      type: [sourceSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Crop = mongoose.model<ICrop>("Crop", cropSchema);
