import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { connectDatabase, disconnectDatabase } from "../src/config/db";
import { RevokedToken } from "../src/models/RevokedToken";
import { User } from "../src/models/User";
import { signAuthToken } from "../src/utils/jwt";

let mongoServer: MongoMemoryServer;
const app = createApp();

const validFarmer = {
  fullName: "Ramesh Patil",
  email: "Ramesh.Patil@Example.com",
  password: "FarmerPass123",
  preferredLanguage: "hi" as const,
  village: "Baramati",
  district: "Pune",
  state: "Maharashtra",
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
});

beforeEach(async () => {
  await User.deleteMany({});
  await RevokedToken.deleteMany({});
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("Phase 1: Health & Authentication APIs", () => {
  it("GET /api/v1/health returns 200 and connected database status", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.database).toBe("connected");
  });

  it("POST /api/v1/auth/register registers a farmer, normalizes email, and omits passwordHash", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validFarmer);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTypeOf("string");
    expect(res.body.data.user.email).toBe("ramesh.patil@example.com");
    expect(res.body.data.user.fullName).toBe("Ramesh Patil");
    expect(res.body.data.user.preferredLanguage).toBe("hi");
    expect(res.body.data.user.village).toBe("Baramati");
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it("POST /api/v1/auth/register rejects duplicate email (case-insensitive)", async () => {
    await request(app).post("/api/v1/auth/register").send(validFarmer);

    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        ...validFarmer,
        email: "ramesh.patil@example.com",
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("POST /api/v1/auth/register rejects invalid email", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        ...validFarmer,
        email: "not-an-email",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/v1/auth/register rejects weak password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        ...validFarmer,
        password: "short",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/v1/auth/login authenticates valid credentials and returns JWT", async () => {
    await request(app).post("/api/v1/auth/register").send(validFarmer);

    const res = await request(app).post("/api/v1/auth/login").send({
      email: "ramesh.patil@example.com",
      password: validFarmer.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTypeOf("string");
    expect(res.body.data.user.email).toBe("ramesh.patil@example.com");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("POST /api/v1/auth/login rejects incorrect password", async () => {
    await request(app).post("/api/v1/auth/register").send(validFarmer);

    const res = await request(app).post("/api/v1/auth/login").send({
      email: "ramesh.patil@example.com",
      password: "WrongPassword99",
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("GET /api/v1/auth/me rejects requests with missing authentication", async () => {
    const res = await request(app).get("/api/v1/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("AUTH_REQUIRED");
  });

  it("GET /api/v1/auth/me rejects invalid JWT tokens", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INVALID_TOKEN");
  });

  it("GET /api/v1/auth/me rejects expired JWT tokens", async () => {
    const reg = await request(app)
      .post("/api/v1/auth/register")
      .send(validFarmer);
    const userId = reg.body.data.user.id as string;
    const { token: expiredToken } = signAuthToken(
      userId,
      "ramesh.patil@example.com",
      "-1s"
    );

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("TOKEN_EXPIRED");
  });

  it("GET /api/v1/auth/me returns the authenticated farmer profile", async () => {
    const reg = await request(app)
      .post("/api/v1/auth/register")
      .send(validFarmer);
    const token = reg.body.data.token as string;

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("ramesh.patil@example.com");
    expect(res.body.data.user.fullName).toBe("Ramesh Patil");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("POST /api/v1/auth/logout revokes the token so subsequent /me requests fail", async () => {
    const reg = await request(app)
      .post("/api/v1/auth/register")
      .send(validFarmer);
    const token = reg.body.data.token as string;

    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
    expect(logoutRes.body.data.loggedOut).toBe(true);

    const meAfterLogout = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meAfterLogout.status).toBe(401);
    expect(meAfterLogout.body.success).toBe(false);
    expect(meAfterLogout.body.error.code).toBe("TOKEN_REVOKED");
  });
});
