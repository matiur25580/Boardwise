import {afterAll,beforeAll,beforeEach,describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";
import {signAccessToken,verifyAccessToken} from "../src/lib/tokens.js";
describe("Boardwise API foundation and access boundaries",()=>{
it("serves process liveness",async()=>{const r=await request(app).get("/health/live");expect(r.status).toBe(200);expect(r.body.status).toBe("ok");});
it("returns stable not-found response",async()=>{const r=await request(app).get("/missing");expect(r.status).toBe(404);expect(r.body.error.code).toBe("NOT_FOUND");});
it("does not disclose Express",async()=>{const r=await request(app).get("/health/live");expect(r.headers["x-powered-by"]).toBeUndefined();});
it("requires authentication for organization data",async()=>{const r=await request(app).get("/api/v1/meetings");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});
it("requires organization context after authentication",async()=>{const r=await request(app).get("/api/v1/meetings").set("Authorization","Bearer invalid");expect([400,401]).toContain(r.status);});
it("rejects malformed registration payload",async()=>{const r=await request(app).post("/api/v1/auth/register").send({email:"not-an-email"});expect(r.status).toBe(422);expect(r.body.error.code).toBe("VALIDATION_ERROR");});
});


describe("Boardwise protected route authentication matrix",()=>{
  it.each([
    ["GET","/api/v1/meetings"],["POST","/api/v1/meetings"],["POST","/api/v1/meetings/507f1f77bcf86cd799439011/agenda"],
    ["GET","/api/v1/actions"],["POST","/api/v1/actions"],["PATCH","/api/v1/actions/507f1f77bcf86cd799439011/status"],["GET","/api/v1/audit"],
    ["GET","/api/v1/resolutions"],["POST","/api/v1/resolutions"],["POST","/api/v1/resolutions/507f1f77bcf86cd799439011/open"],["POST","/api/v1/resolutions/507f1f77bcf86cd799439011/votes"],["POST","/api/v1/resolutions/507f1f77bcf86cd799439011/close"],
    ["GET","/api/v1/meetings/507f1f77bcf86cd799439011/attendance"],["PUT","/api/v1/meetings/507f1f77bcf86cd799439011/attendance/507f1f77bcf86cd799439012"],
    ["GET","/api/v1/board-packs"],["POST","/api/v1/board-packs"],["POST","/api/v1/board-packs/507f1f77bcf86cd799439011/circulate"],["GET","/api/v1/board-packs/507f1f77bcf86cd799439011"],["POST","/api/v1/board-packs/507f1f77bcf86cd799439011/acknowledge"],["GET","/api/v1/board-packs/507f1f77bcf86cd799439011/recipients"]
  ])("rejects anonymous %s %s",async(method,path)=>{
    const r=await request(app)[method.toLowerCase() as "get"|"post"|"patch"|"put"](path).send({});
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
  it("rejects malformed bearer tokens",async()=>{
    const r=await request(app).get("/api/v1/meetings").set("Authorization","Bearer invalid.token");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("INVALID_TOKEN");
  });
  it("requires workspace selection after a valid token",async()=>{
    const r=await request(app).get("/api/v1/meetings").set("Authorization",`Bearer ${signAccessToken("507f1f77bcf86cd799439011")}`);
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("ORGANIZATION_REQUIRED");
  });
  it("does not treat a client-supplied organization header as authentication",async()=>{
    const r=await request(app).get("/api/v1/meetings").set("X-Organization-Id","507f1f77bcf86cd799439011");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
});

describe("Boardwise access token verification",()=>{
  it("accepts valid signed tokens and rejects extra segments",()=>{
    const token=signAccessToken("user-123");
    expect(verifyAccessToken(token)).toBe("user-123");
    expect(verifyAccessToken(token+".extra")).toBeNull();
  });
  it("rejects non-canonical base64url and malformed token structures",()=>{
    const token=signAccessToken("user-123");
    expect(verifyAccessToken(token+"=")).toBeNull();
    expect(verifyAccessToken("")).toBeNull();
    expect(verifyAccessToken("a.b.c")).toBeNull();
  });
});


import mongoose from "mongoose";
const mongoUri = process.env.MONGODB_URI;
const mongoIntegration = mongoUri ? describe : describe.skip;

mongoIntegration("Boardwise account revocation integration", () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!);
  });
  beforeEach(async () => {
    await mongoose.connection.dropDatabase();
    await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).createIndexes()));
  });
  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("rejects a deleted account even when its organization membership remains", async () => {
    const registration = await request(app).post("/api/v1/auth/register").send({
      organizationName: "Boardwise Integration",
      displayName: "Integration Owner",
      email: `revoke-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,
      password: "Boardwise-Integration-Password-42!",
    });
    expect(registration.status).toBe(201);
    const { accessToken, user, organization } = registration.body as {
      accessToken: string;
      user: { id: string };
      organization: { id: string };
    };

    await mongoose.model("User").deleteOne({ _id: new mongoose.Types.ObjectId(user.id) });
    const response = await request(app)
      .get("/api/v1/meetings")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("X-Organization-Id", organization.id);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("ACCOUNT_REVOKED");
  });
});
