import { z } from "zod";

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((val) => (val === "" ? undefined : val));

const locationSchema = z.object({
  place: z.string().trim().min(1, "Place name is required").max(150),
  district: optionalTrimmedString(100),
  state: optionalTrimmedString(100),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const soilTypeEnum = z.enum([
  "alluvial",
  "black",
  "red",
  "laterite",
  "sandy",
  "loamy",
  "other",
]);

const irrigationTypeEnum = z.enum([
  "rainfed",
  "drip",
  "sprinkler",
  "canal",
  "borewell",
  "other",
]);

const seasonEnum = z.enum(["kharif", "rabi", "zaid", "perennial"]);
const cycleStatusEnum = z.enum(["planned", "active", "completed", "failed"]);

const isoDateString = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Invalid date format",
  })
  .transform((val) => new Date(val));

export const createFarmSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Farm name is required")
    .max(120, "Farm name must be 120 characters or fewer"),
  location: locationSchema,
  totalAreaAcres: z.number().min(0, "Area cannot be negative").optional(),
  soilType: soilTypeEnum.optional(),
  irrigationType: irrigationTypeEnum.optional(),
  notes: optionalTrimmedString(1000),
});

export const updateFarmSchema = createFarmSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const createPlotSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Plot name is required")
    .max(120, "Plot name must be 120 characters or fewer"),
  areaAcres: z.number().min(0, "Area cannot be negative").optional(),
  notes: optionalTrimmedString(1000),
});

export const updatePlotSchema = createPlotSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const createCycleSchema = z
  .object({
    cropId: z.string().trim().toLowerCase().min(1, "cropId is required"),
    variety: optionalTrimmedString(120),
    season: seasonEnum.optional(),
    sowingDate: isoDateString,
    expectedHarvestDate: isoDateString.optional(),
    actualHarvestDate: isoDateString.optional(),
    status: cycleStatusEnum.default("active"),
    notes: optionalTrimmedString(1000),
  })
  .superRefine((data, ctx) => {
    if (
      data.expectedHarvestDate &&
      data.expectedHarvestDate.getTime() < data.sowingDate.getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedHarvestDate"],
        message: "Expected harvest date cannot be before sowing date",
      });
    }
    if (
      data.actualHarvestDate &&
      data.actualHarvestDate.getTime() < data.sowingDate.getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["actualHarvestDate"],
        message: "Actual harvest date cannot be before sowing date",
      });
    }
  });

export const updateCycleSchema = z
  .object({
    variety: optionalTrimmedString(120),
    season: seasonEnum.optional(),
    sowingDate: isoDateString.optional(),
    expectedHarvestDate: isoDateString.optional(),
    actualHarvestDate: isoDateString.optional(),
    status: cycleStatusEnum.optional(),
    notes: optionalTrimmedString(1000),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const completeCycleSchema = z.object({
  actualHarvestDate: isoDateString.optional(),
  notes: optionalTrimmedString(1000),
});

export type CreateFarmInput = z.infer<typeof createFarmSchema>;
export type UpdateFarmInput = z.infer<typeof updateFarmSchema>;
export type CreatePlotInput = z.infer<typeof createPlotSchema>;
export type UpdatePlotInput = z.infer<typeof updatePlotSchema>;
export type CreateCycleInput = z.infer<typeof createCycleSchema>;
export type UpdateCycleInput = z.infer<typeof updateCycleSchema>;
export type CompleteCycleInput = z.infer<typeof completeCycleSchema>;
