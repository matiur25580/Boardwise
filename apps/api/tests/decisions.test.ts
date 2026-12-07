import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";
import {canCloseResolution} from "../src/routes/decisions.js";

describe("Boardwise decision and attendance access boundaries",()=>{
  it("requires authentication to list resolutions",async()=>{const r=await request(app).get("/api/v1/resolutions");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});
  it("requires authentication to read meeting attendance",async()=>{const r=await request(app).get("/api/v1/meetings/507f1f77bcf86cd799439011/attendance");expect(r.status).toBe(401);});
  it("requires authentication to create a resolution",async()=>{const r=await request(app).post("/api/v1/resolutions").send({title:"Approve annual plan"});expect(r.status).toBe(401);});
  it("requires authentication to cast a vote",async()=>{const r=await request(app).post("/api/v1/resolutions/507f1f77bcf86cd799439011/votes").send({choice:"for"});expect(r.status).toBe(401);});
  it("requires authentication to record attendance",async()=>{const r=await request(app).put("/api/v1/meetings/507f1f77bcf86cd799439011/attendance/507f1f77bcf86cd799439012").send({status:"present"});expect(r.status).toBe(401);});
});


describe("Resolution voting close controls",()=>{
  it("does not allow closure before the published voting deadline",()=>{const closesAt=new Date("2030-01-02T12:00:00.000Z");expect(canCloseResolution(closesAt,new Date("2030-01-02T11:59:59.999Z"))).toBe(false);});
  it("allows closure at or after the published voting deadline",()=>{const closesAt=new Date("2030-01-02T12:00:00.000Z");expect(canCloseResolution(closesAt,new Date("2030-01-02T12:00:00.000Z"))).toBe(true);expect(canCloseResolution(closesAt,new Date("2030-01-02T12:01:00.000Z"))).toBe(true);});
  it("fails closed when the voting deadline is missing or invalid",()=>{expect(canCloseResolution(null,new Date())).toBe(false);expect(canCloseResolution(undefined,new Date())).toBe(false);expect(canCloseResolution(new Date("invalid"),new Date())).toBe(false);});
});
