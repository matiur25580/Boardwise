import mongoose from "mongoose";
import {Router} from "express";
import {z} from "zod";
import {Types} from "mongoose";
import {AuditEvent,BoardPack,BoardPackRecipient,Meeting,Membership} from "../models/index.js";
import {allow,authenticate} from "../middleware/auth.js";

export const boardPacksRouter=Router();
boardPacksRouter.use(authenticate);
const manager=allow("owner","admin","secretary");
const createInput=z.object({
  meetingId:z.string().regex(/^[a-f\d]{24}$/i),
  title:z.string().trim().min(3).max(180),
  summary:z.string().trim().max(2000).optional(),
  category:z.enum(["agenda","minutes","finance","strategy","risk","legal","other"]),
  classification:z.enum(["internal","confidential","restricted"]),
  storageReference:z.string().trim().min(8).max(240).regex(/^[a-zA-Z0-9/_-]+$/),
  checksumSha256:z.string().regex(/^[a-f\d]{64}$/i).optional()
});
const canRead=(role:string,classification:string)=>classification==="internal"||((classification==="confidential")&&["owner","admin","secretary","director"].includes(role))||(classification==="restricted"&&["owner","admin","secretary"].includes(role));
const readableClassifications=(role:string)=>role==="owner"||role==="admin"||role==="secretary"?["internal","confidential","restricted"]:role==="director"?["internal","confidential"]:["internal"];
boardPacksRouter.get("/board-packs",async(req,res,next)=>{try{const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(50,Math.max(1,Number(req.query.limit)||20));const recipientIds=await BoardPackRecipient.find({organizationId:req.organizationId,userId:req.userId}).distinct("boardPackId");const filter={organizationId:req.organizationId,_id:{$in:recipientIds},status:"circulated",classification:{$in:readableClassifications(req.role??"")}};const [items,total]=await Promise.all([BoardPack.find(filter).sort({circulatedAt:-1}).skip((page-1)*limit).limit(limit).lean(),BoardPack.countDocuments(filter)]);res.json({items,page,limit,total});}catch(e){next(e);}});
boardPacksRouter.post("/board-packs",manager,async(req,res,next)=>{try{
 const body=createInput.parse(req.body);
 const meeting=await Meeting.findOne({_id:body.meetingId,organizationId:req.organizationId}).select("_id");
 if(!meeting)return res.status(404).json({error:{code:"MEETING_NOT_FOUND",message:"Meeting not found"}});
 const item=await BoardPack.create({...body,organizationId:req.organizationId,createdBy:req.userId,status:"draft",version:1});
 await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action:"board_pack.created",resourceType:"board_pack",resourceId:String(item._id),metadata:{classification:item.classification,category:item.category}});
 res.status(201).json({item});
 }catch(e){next(e);}});
boardPacksRouter.post("/board-packs/:id/circulate",manager,async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{session=await mongoose.startSession();let failure:"missing"|"no_recipients"|null=null;let response:any;await session.withTransaction(async()=>{failure=null;response=undefined;const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId,status:"draft"}).session(session!);if(!item){failure="missing";return;}const allowedRoles=item.classification==="internal"?["owner","admin","secretary","director","viewer"]:item.classification==="confidential"?["owner","admin","secretary","director"]:["owner","admin","secretary"];const members=await Membership.find({organizationId:req.organizationId,status:"active",role:{$in:allowedRoles}}).select("userId").session(session!).lean();if(!members.length){failure="no_recipients";return;}const circulatedAt=new Date();const updated=await BoardPack.findOneAndUpdate({_id:item._id,organizationId:req.organizationId,status:"draft"},{$set:{status:"circulated",circulatedAt,circulatedBy:req.userId}},{new:true,session:session!});if(!updated){failure="missing";return;}await BoardPackRecipient.insertMany(members.map(m=>({organizationId:req.organizationId,boardPackId:item._id,userId:m.userId,status:"pending"})),{ordered:true,session:session!});await AuditEvent.create([{organizationId:req.organizationId,actorId:req.userId,action:"board_pack.circulated",resourceType:"board_pack",resourceId:String(item._id),metadata:{recipientCount:members.length,classification:item.classification}}],{session:session!});response={item:updated,recipientCount:members.length};});if(failure==="no_recipients")return res.status(409).json({error:{code:"NO_ELIGIBLE_RECIPIENTS",message:"No eligible active members"}});if(failure==="missing")return res.status(409).json({error:{code:"DRAFT_PACK_NOT_FOUND",message:"Draft board pack not found or already circulated"}});res.json(response);}catch(e){next(e);}finally{await session?.endSession();}});
boardPacksRouter.get("/board-packs/:id",async(req,res,next)=>{try{
 const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId,status:"circulated"}).lean();
 if(!item||!canRead(req.role??"",item.classification))return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 const recipient=await BoardPackRecipient.findOne({organizationId:req.organizationId,boardPackId:item._id,userId:req.userId}).lean();
 if(!recipient)return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 res.json({item,recipient});
 }catch(e){next(e);}});
boardPacksRouter.post("/board-packs/:id/acknowledge",async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{session=await mongoose.startSession();let unavailable=false;let recipient:any;await session.withTransaction(async()=>{unavailable=false;recipient=undefined;const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId,status:"circulated"}).session(session!);const allowed=!!item&&(item.classification==="internal"||item.classification==="confidential"&&["owner","admin","secretary","director"].includes(req.role??"")||item.classification==="restricted"&&["owner","admin","secretary"].includes(req.role??""));if(!item||!allowed){unavailable=true;return;}recipient=await BoardPackRecipient.findOneAndUpdate({organizationId:req.organizationId,boardPackId:item._id,userId:req.userId,status:"pending"},{$set:{status:"acknowledged",acknowledgedAt:new Date()}},{new:true,session:session!});if(!recipient){unavailable=true;return;}await AuditEvent.create([{organizationId:req.organizationId,actorId:req.userId,action:"board_pack.acknowledged",resourceType:"board_pack",resourceId:String(item._id),metadata:{version:item.version}}],{session:session!});});if(unavailable)return res.status(409).json({error:{code:"ACKNOWLEDGEMENT_UNAVAILABLE",message:"Pack is not assigned or has already been acknowledged"}});res.json({recipient});}catch(e){next(e);}finally{await session?.endSession();}});
boardPacksRouter.get("/board-packs/:id/recipients",manager,async(req,res,next)=>{try{
 const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId}).select("_id").lean();
 if(!item)return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 const items=await BoardPackRecipient.find({organizationId:req.organizationId,boardPackId:item._id}).sort({createdAt:1}).lean();
 res.json({items});
 }catch(e){next(e);}});
