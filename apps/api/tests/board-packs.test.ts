import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";

describe("Boardwise board-pack access boundaries",()=>{
 it("requires authentication to list circulated packs",async()=>{const r=await request(app).get("/api/v1/board-packs");expect(r.status).toBe(401);});
 it("requires authentication to create a board pack",async()=>{const r=await request(app).post("/api/v1/board-packs").send({title:"Board pack",meetingId:"507f1f77bcf86cd799439011"});expect(r.status).toBe(401);});
 it("requires authentication to circulate a pack",async()=>{const r=await request(app).post("/api/v1/board-packs/507f1f77bcf86cd799439011/circulate");expect(r.status).toBe(401);});
 it("requires authentication to acknowledge a pack",async()=>{const r=await request(app).post("/api/v1/board-packs/507f1f77bcf86cd799439011/acknowledge");expect(r.status).toBe(401);});
 it("requires authentication to read recipient acknowledgements",async()=>{const r=await request(app).get("/api/v1/board-packs/507f1f77bcf86cd799439011/recipients");expect(r.status).toBe(401);});
});
