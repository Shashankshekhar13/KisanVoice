import { connectDatabase, disconnectDatabase } from "../config/db";
import { env } from "../config/env";
import { Crop } from "../models/Crop";
import { CROP_SEED_DATA } from "./crops.data";

export interface SeedResult {
  total: number;
  inserted: number;
  updated: number;
}

export async function seedCrops(): Promise<SeedResult> {
  let inserted = 0;
  let updated = 0;

  for (const item of CROP_SEED_DATA) {
    const res = await Crop.updateOne(
      { cropId: item.cropId },
      { $set: item },
      { upsert: true }
    );
    if (res.upsertedCount > 0) {
      inserted += 1;
    } else if (res.modifiedCount > 0 || res.matchedCount > 0) {
      updated += 1;
    }
  }

  return {
    total: CROP_SEED_DATA.length,
    inserted,
    updated,
  };
}

async function runCli(): Promise<void> {
  try {
    await connectDatabase(env.mongoUri);
    const result = await seedCrops();
    console.log(
      `Crop seed complete: total=${result.total}, inserted=${result.inserted}, updated=${result.updated}`
    );
  } catch (err) {
    console.error("Failed to seed crops:", err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  void runCli();
}
