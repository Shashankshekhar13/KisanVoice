import mongoose, { type Document, Schema } from "mongoose";

export interface IPlot extends Document {
  userId: mongoose.Types.ObjectId;
  farmId: mongoose.Types.ObjectId;
  name: string;
  areaAcres?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const plotSchema = new Schema<IPlot>(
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
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    areaAcres: {
      type: Number,
      min: 0,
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

plotSchema.index({ farmId: 1, name: 1 }, { unique: true });

export const Plot = mongoose.model<IPlot>("Plot", plotSchema);
