import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";

describe("Boardwise decision and attendance access boundaries",()=>{
  it("requires authentication to list resolutions",async()=>{const r=await request(app).get("/api/v1/resolutions");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});
  it("requires authentication to read meeting attendance",async()=>{const r=await request(app).get("/api/v1/meetings/507f1f77bcf86cd799439011/attendance");expect(r.status).toBe(401);});
  it("requires authentication to create a resolution",async()=>{const r=await request(app).post("/api/v1/resolutions").send({title:"Approve annual plan"});expect(r.status).toBe(401);});
  it("requires authentication to cast a vote",async()=>{const r=await request(app).post("/api/v1/resolutions/507f1f77bcf86cd799439011/votes").send({choice:"for"});expect(r.status).toBe(401);});
  it("requires authentication to record attendance",async()=>{const r=await request(app).put("/api/v1/meetings/507f1f77bcf86cd799439011/attendance/507f1f77bcf86cd799439012").send({status:"present"});expect(r.status).toBe(401);});
});
