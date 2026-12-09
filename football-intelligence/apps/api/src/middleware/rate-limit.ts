import type {NextFunction,Request,Response} from "express";
type Bucket={count:number;resetAt:number};
const buckets=new Map<string,Bucket>();
export function createRateLimiter(limit:number,windowMs:number){
 return (request:Request,response:Response,next:NextFunction)=>{
  const now=Date.now();
  const key=request.ip||request.socket.remoteAddress||"unknown";
  let bucket=buckets.get(key);
  if(!bucket||bucket.resetAt<=now){bucket={count:0,resetAt:now+windowMs};buckets.set(key,bucket);}
  if(bucket.count>=limit){
   response.setHeader("Retry-After",Math.ceil((bucket.resetAt-now)/1000));
   response.status(429).json({error:"RATE_LIMITED",message:"Too many synchronization requests. Try again later."});
   return;
  }
  bucket.count++;
  if(buckets.size>1000){for(const [ip,value] of buckets){if(value.resetAt<=now)buckets.delete(ip);}}
  next();
 };
}
