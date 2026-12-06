import {createHmac,randomBytes,scrypt as scryptCallback,timingSafeEqual,createHash} from "node:crypto";
import {promisify} from "node:util";
const scrypt=promisify(scryptCallback);
const secret=process.env.ACCESS_TOKEN_SECRET??(process.env.NODE_ENV==="production"?"":"boardwise-local-development-secret-change-before-production");
if(secret.length<32)throw new Error("ACCESS_TOKEN_SECRET must contain at least 32 characters in production");
export async function hashPassword(password:string,salt=randomBytes(16).toString("hex")){const key=await scrypt(password,salt,64) as Buffer;return {salt,hash:key.toString("hex")};}
export async function verifyPassword(password:string,salt:string,expected:string){const actual=await hashPassword(password,salt);const a=Buffer.from(actual.hash,"hex"),b=Buffer.from(expected,"hex");return a.length===b.length&&timingSafeEqual(a,b);}
export function signAccessToken(userId:string){const payload=Buffer.from(JSON.stringify({sub:userId,exp:Math.floor(Date.now()/1000)+900})).toString("base64url");const sig=createHmac("sha256",secret).update(payload).digest("base64url");return payload+"."+sig;}
export function verifyAccessToken(token:string){const [payload,sig,...rest]=token.split(".");if(!payload||!sig||rest.length)return null;const expected=createHmac("sha256",secret).update(payload).digest();const supplied=Buffer.from(sig,"base64url");if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return null;try{const data=JSON.parse(Buffer.from(payload,"base64url").toString()) as {sub:string;exp:number};return data.exp>Date.now()/1000?data.sub:null;}catch{return null;}}
export function newRefreshToken(){return randomBytes(48).toString("base64url");}
export function hashToken(token:string){return createHash("sha256").update(token).digest("hex");}
