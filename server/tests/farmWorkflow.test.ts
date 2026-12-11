import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { connectDatabase, disconnectDatabase } from "../src/config/db";
import { Crop } from "../src/models/Crop";
import { CropCycle } from "../src/models/CropCycle";
import { Farm } from "../src/models/Farm";
import { Plot } from "../src/models/Plot";
import { RevokedToken } from "../src/models/RevokedToken";
import { User } from "../src/models/User";
import { seedCrops } from "../src/seeds/seedCrops";

let mongoServer: MongoMemoryServer;
const app = createApp();

async function registerAndGetToken(email: string, fullName: string) {
  const res = await request(app).post("/api/v1/auth/register").send({
    fullName,
    email,
    password: "FarmerPass123",
    preferredLanguage: "en",
  });
  expect(res.status).toBe(201);
  return res.body.data.token as string;
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
});

beforeEach(async () => {
  await Promise.all([
    Crop.deleteMany({}),
    CropCycle.deleteMany({}),
    Plot.deleteMany({}),
    Farm.deleteMany({}),
    User.deleteMany({}),
    RevokedToken.deleteMany({}),
  ]);
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("Phase 2 (Part 1): Crops, Farms, Plots & Crop Cycles", () => {
  it("runs seedCrops twice without duplicates and keeps wheat non-AI", async () => {
    const first = await seedCrops();
    const second = await seedCrops();

    expect(first.total).toBe(10);
    expect(first.inserted).toBe(10);
    expect(second.inserted).toBe(0);

    const count = await Crop.countDocuments();
    expect(count).toBe(10);

    const resAll = await request(app).get("/api/v1/crops");
    expect(resAll.status).toBe(200);
    expect(resAll.body.data.crops).toHaveLength(10);

    const resAi = await request(app).get("/api/v1/crops?aiSupported=true");
    expect(resAi.status).toBe(200);
    expect(resAi.body.data.crops).toHaveLength(9);

    const resWheat = await request(app).get("/api/v1/crops/wheat");
    expect(resWheat.status).toBe(200);
    expect(resWheat.body.data.crop.name.en).toBe("Wheat");
    expect(resWheat.body.data.crop.name.hi).toBe("गेहूं");
    expect(resWheat.body.data.crop.aiSupported).toBe(false);
    expect(resWheat.body.data.crop.modelIdentifier).toBeNull();
  });

  it("supports full farmer workflow across two plots, multiple seasons, edit, archive, and history", async () => {
    await seedCrops();
    const token = await registerAndGetToken(
      "farmer1@example.com",
      "Suresh Verma"
    );

    // 1. Create a farm
    const farmRes = await request(app)
      .post("/api/v1/farms")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Green Valley Farm",
        location: { place: "Baramati", district: "Pune", state: "Maharashtra" },
        totalAreaAcres: 5,
        soilType: "black",
        irrigationType: "drip",
      });
    expect(farmRes.status).toBe(201);
    const farmId = farmRes.body.data.farm._id as string;

    // 2. Add two named plots
    const plot1Res = await request(app)
      .post(`/api/v1/farms/${farmId}/plots`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "North Plot", areaAcres: 2.5 });
    expect(plot1Res.status).toBe(201);
    const plot1Id = plot1Res.body.data.plot._id as string;

    const plot2Res = await request(app)
      .post(`/api/v1/farms/${farmId}/plots`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "South Plot", areaAcres: 2.5 });
    expect(plot2Res.status).toBe(201);
    const plot2Id = plot2Res.body.data.plot._id as string;

    // 3. Two crops on one farm (tomato + wheat)
    const cycle1Res = await request(app)
      .post(`/api/v1/plots/${plot1Id}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        cropId: "tomato",
        season: "kharif",
        sowingDate: "2026-06-15",
        expectedHarvestDate: "2026-09-20",
      });
    expect(cycle1Res.status).toBe(201);
    expect(cycle1Res.body.data.cycle.cropId).toBe("tomato");
    const cycle1Id = cycle1Res.body.data.cycle._id as string;

    const cycle2Res = await request(app)
      .post(`/api/v1/plots/${plot2Id}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        cropId: "wheat",
        season: "rabi",
        sowingDate: "2026-11-01",
        expectedHarvestDate: "2027-03-15",
      });
    expect(cycle2Res.status).toBe(201);
    expect(cycle2Res.body.data.cycle.cropId).toBe("wheat");

    // 4. Finish first season on North Plot and start next season
    const completeRes = await request(app)
      .post(`/api/v1/cycles/${cycle1Id}/complete`)
      .set("Authorization", `Bearer ${token}`)
      .send({ actualHarvestDate: "2026-09-25", notes: "Good yield" });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.cycle.status).toBe("completed");

    const nextSeasonRes = await request(app)
      .post(`/api/v1/plots/${plot1Id}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        cropId: "potato",
        season: "rabi",
        sowingDate: "2026-10-15",
        expectedHarvestDate: "2027-01-30",
      });
    expect(nextSeasonRes.status).toBe(201);
    expect(nextSeasonRes.body.data.cycle.cropId).toBe("potato");

    // 5. Still see both seasons on North Plot
    const plot1CyclesRes = await request(app)
      .get(`/api/v1/plots/${plot1Id}/cycles`)
      .set("Authorization", `Bearer ${token}`);
    expect(plot1CyclesRes.status).toBe(200);
    expect(plot1CyclesRes.body.data.cycles).toHaveLength(2);
    expect(plot1CyclesRes.body.data.cycles[0].cropId).toBe("potato");
    expect(plot1CyclesRes.body.data.cycles[0].status).toBe("active");
    expect(plot1CyclesRes.body.data.cycles[1].cropId).toBe("tomato");
    expect(plot1CyclesRes.body.data.cycles[1].status).toBe("completed");

    // 6. Edit farm
    const editRes = await request(app)
      .patch(`/api/v1/farms/${farmId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Green Valley Organic Farm", totalAreaAcres: 6 });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.farm.name).toBe("Green Valley Organic Farm");
    expect(editRes.body.data.farm.totalAreaAcres).toBe(6);

    // 7. Archive farm
    const archiveRes = await request(app)
      .post(`/api/v1/farms/${farmId}/archive`)
      .set("Authorization", `Bearer ${token}`);
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data.farm.isArchived).toBe(true);
    expect(archiveRes.body.data.farm.archivedAt).toBeTruthy();

    // Hidden from default active list, visible when includeArchived=true
    const activeList = await request(app)
      .get("/api/v1/farms")
      .set("Authorization", `Bearer ${token}`);
    expect(activeList.status).toBe(200);
    expect(activeList.body.data.farms).toHaveLength(0);

    const allList = await request(app)
      .get("/api/v1/farms?includeArchived=true")
      .set("Authorization", `Bearer ${token}`);
    expect(allList.status).toBe(200);
    expect(allList.body.data.farms).toHaveLength(1);

    // Adding new plot or cycle on archived farm is rejected
    const blockedPlot = await request(app)
      .post(`/api/v1/farms/${farmId}/plots`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "East Plot" });
    expect(blockedPlot.status).toBe(400);
    expect(blockedPlot.body.error.code).toBe("FARM_ARCHIVED");

    const blockedCycle = await request(app)
      .post(`/api/v1/plots/${plot2Id}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({ cropId: "maize", sowingDate: "2027-06-10" });
    expect(blockedCycle.status).toBe(400);
    expect(blockedCycle.body.error.code).toBe("FARM_ARCHIVED");

    // 8. History is still preserved and retrievable after archiving
    const historyRes = await request(app)
      .get(`/api/v1/farms/${farmId}/history`)
      .set("Authorization", `Bearer ${token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.farm.isArchived).toBe(true);
    expect(historyRes.body.data.plots).toHaveLength(2);
    expect(historyRes.body.data.cycles).toHaveLength(3);
  });

  it("rejects harvest dates before sowing date and invalid crops", async () => {
    await seedCrops();
    const token = await registerAndGetToken(
      "dates@example.com",
      "Anita Kulkarni"
    );

    const farmRes = await request(app)
      .post("/api/v1/farms")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Sunrise Farm", location: { place: "Nashik" } });
    const farmId = farmRes.body.data.farm._id as string;

    const plotRes = await request(app)
      .post(`/api/v1/farms/${farmId}/plots`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Plot A" });
    const plotId = plotRes.body.data.plot._id as string;

    const badExpected = await request(app)
      .post(`/api/v1/plots/${plotId}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        cropId: "tomato",
        sowingDate: "2026-08-10",
        expectedHarvestDate: "2026-08-01",
      });
    expect(badExpected.status).toBe(400);
    expect(badExpected.body.error.code).toBe("VALIDATION_ERROR");

    const badCrop = await request(app)
      .post(`/api/v1/plots/${plotId}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        cropId: "unicorn_fruit",
        sowingDate: "2026-08-10",
      });
    expect(badCrop.status).toBe(400);
    expect(badCrop.body.error.code).toBe("INVALID_CROP");

    const validCycle = await request(app)
      .post(`/api/v1/plots/${plotId}/cycles`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        cropId: "tomato",
        sowingDate: "2026-08-10",
      });
    const cycleId = validCycle.body.data.cycle._id as string;

    const badComplete = await request(app)
      .post(`/api/v1/cycles/${cycleId}/complete`)
      .set("Authorization", `Bearer ${token}`)
      .send({ actualHarvestDate: "2026-08-05" });
    expect(badComplete.status).toBe(400);
    expect(badComplete.body.error.code).toBe("INVALID_HARVEST_DATE");
  });

  it("denies a second farmer account access to another farmer's farm, plots, and cycles", async () => {
    await seedCrops();
    const tokenA = await registerAndGetToken("owner@example.com", "Farmer A");
    const tokenB = await registerAndGetToken("other@example.com", "Farmer B");

    const farmRes = await request(app)
      .post("/api/v1/farms")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Owner Farm", location: { place: "Indore" } });
    const farmId = farmRes.body.data.farm._id as string;

    const plotRes = await request(app)
      .post(`/api/v1/farms/${farmId}/plots`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Owner Plot" });
    const plotId = plotRes.body.data.plot._id as string;

    const cycleRes = await request(app)
      .post(`/api/v1/plots/${plotId}/cycles`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ cropId: "maize", sowingDate: "2026-07-01" });
    const cycleId = cycleRes.body.data.cycle._id as string;

    expect(
      (
        await request(app)
          .get(`/api/v1/farms/${farmId}`)
          .set("Authorization", `Bearer ${tokenB}`)
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .patch(`/api/v1/farms/${farmId}`)
          .set("Authorization", `Bearer ${tokenB}`)
          .send({ name: "Hacked" })
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .post(`/api/v1/farms/${farmId}/archive`)
          .set("Authorization", `Bearer ${tokenB}`)
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .get(`/api/v1/farms/${farmId}/history`)
          .set("Authorization", `Bearer ${tokenB}`)
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .post(`/api/v1/farms/${farmId}/plots`)
          .set("Authorization", `Bearer ${tokenB}`)
          .send({ name: "Intruder Plot" })
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .post(`/api/v1/plots/${plotId}/cycles`)
          .set("Authorization", `Bearer ${tokenB}`)
          .send({ cropId: "wheat", sowingDate: "2026-11-01" })
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .post(`/api/v1/cycles/${cycleId}/complete`)
          .set("Authorization", `Bearer ${tokenB}`)
          .send({ actualHarvestDate: "2026-10-01" })
      ).status
    ).toBe(404);
  });
});
