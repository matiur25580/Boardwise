import {Router} from "express";
import {z} from "zod";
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
const canRead=(role:string,classification:string)=>classification==="internal"||((classification==="confidential")&&["owner","admin","secretary","director"].includes(role))||(classification==="restricted"&&["owner","admin","secretary","director"].includes(role));
boardPacksRouter.get("/board-packs",async(req,res,next)=>{try{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(50,Math.max(1,Number(req.query.limit)||20));
 const memberships=await Membership.find({organizationId:req.organizationId,status:"active"}).select("_id role").lean();
 const membership=memberships.find(m=>String((m as any).userId)===req.userId);
 const recipientIds=await BoardPackRecipient.find({organizationId:req.organizationId,userId:req.userId}).distinct("boardPackId");
 const filter={organizationId:req.organizationId,_id:{$in:recipientIds},status:"circulated"};
 const [items,total]=await Promise.all([BoardPack.find(filter).sort({circulatedAt:-1}).skip((page-1)*limit).limit(limit).lean(),BoardPack.countDocuments(filter)]);
 res.json({items:items.filter(i=>canRead(req.role??"",i.classification)),page,limit,total});
 }catch(e){next(e);}});
boardPacksRouter.post("/board-packs",manager,async(req,res,next)=>{try{
 const body=createInput.parse(req.body);
 const meeting=await Meeting.findOne({_id:body.meetingId,organizationId:req.organizationId}).select("_id");
 if(!meeting)return res.status(404).json({error:{code:"MEETING_NOT_FOUND",message:"Meeting not found"}});
 const item=await BoardPack.create({...body,organizationId:req.organizationId,createdBy:req.userId,status:"draft",version:1});
 await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action:"board_pack.created",resourceType:"board_pack",resourceId:String(item._id),metadata:{classification:item.classification,category:item.category}});
 res.status(201).json({item});
 }catch(e){next(e);}});
boardPacksRouter.post("/board-packs/:id/circulate",manager,async(req,res,next)=>{try{
 const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId,status:"draft"});
 if(!item)return res.status(404).json({error:{code:"DRAFT_PACK_NOT_FOUND",message:"Draft board pack not found"}});
 const allowedRoles=item.classification==="internal"?["owner","admin","secretary","director","viewer"]:["owner","admin","secretary","director"];
 const members=await Membership.find({organizationId:req.organizationId,status:"active",role:{$in:allowedRoles}}).select("userId").lean();
 if(!members.length)return res.status(409).json({error:{code:"NO_ELIGIBLE_RECIPIENTS",message:"No eligible active members"}});
 await BoardPackRecipient.insertMany(members.map(m=>({organizationId:req.organizationId,boardPackId:item._id,userId:m.userId,status:"pending"})),{ordered:false});
 item.status="circulated";item.circulatedAt=new Date();item.circulatedBy=req.userId;await item.save();
 await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action:"board_pack.circulated",resourceType:"board_pack",resourceId:String(item._id),metadata:{recipientCount:members.length,classification:item.classification}});
 res.json({item,recipientCount:members.length});
 }catch(e){next(e);}});
boardPacksRouter.get("/board-packs/:id",async(req,res,next)=>{try{
 const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId,status:"circulated"}).lean();
 if(!item||!canRead(req.role??"",item.classification))return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 const recipient=await BoardPackRecipient.findOne({organizationId:req.organizationId,boardPackId:item._id,userId:req.userId}).lean();
 if(!recipient)return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 res.json({item,recipient});
 }catch(e){next(e);}});
boardPacksRouter.post("/board-packs/:id/acknowledge",async(req,res,next)=>{try{
 const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId,status:"circulated"}).lean();
 if(!item||!canRead(req.role??"",item.classification))return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 const recipient=await BoardPackRecipient.findOneAndUpdate({organizationId:req.organizationId,boardPackId:item._id,userId:req.userId,status:"pending"},{$set:{status:"acknowledged",acknowledgedAt:new Date()}},{new:true});
 if(!recipient)return res.status(409).json({error:{code:"ACKNOWLEDGEMENT_UNAVAILABLE",message:"Pack is not assigned or has already been acknowledged"}});
 await AuditEvent.create({organizationId:req.organizationId,actorId:req.userId,action:"board_pack.acknowledged",resourceType:"board_pack",resourceId:String(item._id),metadata:{version:item.version}});
 res.json({recipient});
 }catch(e){next(e);}});
boardPacksRouter.get("/board-packs/:id/recipients",manager,async(req,res,next)=>{try{
 const item=await BoardPack.findOne({_id:String(req.params.id),organizationId:req.organizationId}).select("_id").lean();
 if(!item)return res.status(404).json({error:{code:"BOARD_PACK_NOT_FOUND",message:"Board pack not found"}});
 const items=await BoardPackRecipient.find({organizationId:req.organizationId,boardPackId:item._id}).sort({createdAt:1}).lean();
 res.json({items});
 }catch(e){next(e);}});
