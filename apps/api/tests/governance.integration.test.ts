import {afterAll,beforeAll,beforeEach,describe,expect,it} from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import {app} from "../src/app.js";
import {signAccessToken} from "../src/lib/tokens.js";
import {AuditEvent,BoardPack,BoardPackRecipient,Meeting,Membership,Resolution,ResolutionVote,User} from "../src/models/index.js";

const mongoUri=process.env.MONGODB_URI?.replace(/\/[^/?]+(?=\?)/,"/boardwise_governance_test");
const integration=mongoUri?describe:describe.skip;

integration("Boardwise transactional governance workflows",()=>{
  beforeAll(async()=>{await mongoose.connect(mongoUri!);});
  beforeEach(async()=>{await mongoose.connection.dropDatabase();await Promise.all(mongoose.modelNames().map(name=>mongoose.model(name).createIndexes()));});
  afterAll(async()=>{await mongoose.disconnect();});

  async function createOwner(label:string){
    const response=await request(app).post("/api/v1/auth/register").send({organizationName:`Boardwise ${label}`,displayName:`${label} Owner`,email:`${label.toLowerCase()}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,password:"Boardwise-Integration-Password-42!"});
    expect(response.status).toBe(201);
    return {token:response.body.accessToken as string,userId:response.body.user.id as string,organizationId:response.body.organization.id as string};
  }
  const auth=(token:string,organizationId:string)=>({Authorization:`Bearer ${token}`,"X-Organization-Id":organizationId});

  it("serializes concurrent board-pack circulation and commits recipients plus audit together",async()=>{
    const owner=await createOwner("Pack");
    const director=await User.create({email:"director@example.test",displayName:"Board Director",passwordHash:"synthetic",passwordSalt:"synthetic"});
    await Membership.create({organizationId:owner.organizationId,userId:director._id,role:"director",status:"active"});
    const meeting=await Meeting.create({organizationId:owner.organizationId,title:"Quarterly board",startsAt:new Date("2031-01-01T10:00:00Z"),endsAt:new Date("2031-01-01T11:00:00Z"),createdBy:owner.userId});
    const pack=await BoardPack.create({organizationId:owner.organizationId,meetingId:meeting._id,title:"Quarterly board pack",category:"agenda",classification:"internal",storageReference:"board-packs/q1-2031",createdBy:owner.userId});
    const circulate=()=>request(app).post(`/api/v1/board-packs/${pack.id}/circulate`).set(auth(owner.token,owner.organizationId));
    const responses=await Promise.all([circulate(),circulate()]);
    expect(responses.map(r=>r.status).sort()).toEqual([200,409]);
    expect(await BoardPackRecipient.countDocuments({organizationId:owner.organizationId,boardPackId:pack._id})).toBe(2);
    expect(await AuditEvent.countDocuments({organizationId:owner.organizationId,action:"board_pack.circulated",resourceId:String(pack._id)})).toBe(1);
    expect((await BoardPack.findById(pack._id))?.status).toBe("circulated");
  });

  it("filters classification before pagination and total counting",async()=>{
    const owner=await createOwner("Classify");
    const viewer=await User.create({email:"viewer@example.test",displayName:"Board Viewer",passwordHash:"synthetic",passwordSalt:"synthetic"});
    await Membership.create({organizationId:owner.organizationId,userId:viewer._id,role:"viewer",status:"active"});
    const meeting=await Meeting.create({organizationId:owner.organizationId,title:"Quarterly board",startsAt:new Date("2031-01-01T10:00:00Z"),endsAt:new Date("2031-01-01T11:00:00Z"),createdBy:owner.userId});
    for(const classification of ["internal","restricted"] as const){
      const pack=await BoardPack.create({organizationId:owner.organizationId,meetingId:meeting._id,title:`${classification} pack`,category:"agenda",classification,storageReference:`board-packs/${classification}-pack`,createdBy:owner.userId,status:"circulated",circulatedAt:new Date()});
      await BoardPackRecipient.create({organizationId:owner.organizationId,boardPackId:pack._id,userId:viewer._id,status:"pending"});
    }
    const response=await request(app).get("/api/v1/board-packs?page=1&limit=1").set(auth(signAccessToken(String(viewer._id)),owner.organizationId));
    expect(response.status).toBe(200);
    expect(response.body.total).toBe(1);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].classification).toBe("internal");
  });

  it("allows only one concurrent resolution close and commits its tally audit once",async()=>{
    const owner=await createOwner("Close");
    const director=await User.create({email:"closer-director@example.test",displayName:"Director",passwordHash:"synthetic",passwordSalt:"synthetic"});
    await Membership.create({organizationId:owner.organizationId,userId:director._id,role:"director",status:"active"});
    const meeting=await Meeting.create({organizationId:owner.organizationId,title:"Annual plan",startsAt:new Date("2031-01-01T10:00:00Z"),endsAt:new Date("2031-01-01T11:00:00Z"),createdBy:owner.userId});
    const resolution=await Resolution.create({organizationId:owner.organizationId,meetingId:meeting._id,title:"Approve annual plan",status:"open",votingOpensAt:new Date(Date.now()-120000),votingClosesAt:new Date(Date.now()-1000),createdBy:owner.userId});
    await ResolutionVote.create({organizationId:owner.organizationId,resolutionId:resolution._id,voterId:director._id,choice:"for"});
    const close=()=>request(app).post(`/api/v1/resolutions/${resolution.id}/close`).set(auth(owner.token,owner.organizationId));
    const responses=await Promise.all([close(),close()]);
    expect(responses.map(r=>r.status).sort()).toEqual([200,404]);
    expect(responses.find(r=>r.status===200)?.body.tally.forVotes).toBe(1);
    expect(await AuditEvent.countDocuments({organizationId:owner.organizationId,action:"resolution.voting_closed",resourceId:String(resolution._id)})).toBe(1);
    expect((await Resolution.findById(resolution._id))?.outcome).toBe("approved");
  });

  it("rejects a director ballot after the resolution is closed",async()=>{
    const owner=await createOwner("Vote");
    const director=await User.create({email:"voter@example.test",displayName:"Director Voter",passwordHash:"synthetic",passwordSalt:"synthetic"});
    await Membership.create({organizationId:owner.organizationId,userId:director._id,role:"director",status:"active"});
    const meeting=await Meeting.create({organizationId:owner.organizationId,title:"Annual plan",startsAt:new Date("2031-01-01T10:00:00Z"),endsAt:new Date("2031-01-01T11:00:00Z"),createdBy:owner.userId});
    const resolution=await Resolution.create({organizationId:owner.organizationId,meetingId:meeting._id,title:"Approve annual plan",status:"open",votingOpensAt:new Date(Date.now()-120000),votingClosesAt:new Date(Date.now()+60000),createdBy:owner.userId});
    const directorAuth=auth(signAccessToken(String(director._id)),owner.organizationId);
    const vote=()=>request(app).post(`/api/v1/resolutions/${resolution.id}/votes`).set(directorAuth).send({choice:"for"});
    const first=await vote();
    expect(first.status).toBe(201);
    await Resolution.updateOne({_id:resolution._id},{$set:{votingClosesAt:new Date(Date.now()-1000)}});
    const close=await request(app).post(`/api/v1/resolutions/${resolution.id}/close`).set(auth(owner.token,owner.organizationId));
    expect(close.status).toBe(200);
    const afterClose=await vote();
    expect(afterClose.status).toBe(404);
    expect(await ResolutionVote.countDocuments({organizationId:owner.organizationId,resolutionId:resolution._id})).toBe(1);
    expect(await AuditEvent.countDocuments({organizationId:owner.organizationId,action:"resolution.voting_closed",resourceId:String(resolution._id)})).toBe(1);
  });
});
