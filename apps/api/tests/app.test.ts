import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";
describe("Boardwise API foundation and access boundaries",()=>{
it("serves process liveness",async()=>{const r=await request(app).get("/health/live");expect(r.status).toBe(200);expect(r.body.status).toBe("ok");});
it("returns stable not-found response",async()=>{const r=await request(app).get("/missing");expect(r.status).toBe(404);expect(r.body.error.code).toBe("NOT_FOUND");});
it("does not disclose Express",async()=>{const r=await request(app).get("/health/live");expect(r.headers["x-powered-by"]).toBeUndefined();});
it("requires authentication for organization data",async()=>{const r=await request(app).get("/api/v1/meetings");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});
it("requires organization context after authentication",async()=>{const r=await request(app).get("/api/v1/meetings").set("Authorization","Bearer invalid");expect([400,401]).toContain(r.status);});
it("rejects malformed registration payload",async()=>{const r=await request(app).post("/api/v1/auth/register").send({email:"not-an-email"});expect(r.status).toBe(422);expect(r.body.error.code).toBe("VALIDATION_ERROR");});
});
