import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "../supabase/server";
import { LIMITS } from "./limits";
export type LimitKind="auth"|"recovery"|"upload"|"migration"|"export"|"report";
export async function enforceRateLimit(kind:LimitKind,subject="anonymous"):Promise<{allowed:boolean;retryAfter:number}> {
  const incoming=await headers(),ip=(incoming.get("x-forwarded-for")??"unknown").split(",")[0].trim();
  const identity=createHash("sha256").update(`${ip}:${subject.toLowerCase()}`).digest("hex"),config=LIMITS[kind];
  const supabase=await createSupabaseServerClient();
  const{data,error}=await supabase.rpc("consume_rate_limit",{bucket_key:`${kind}:${identity}`,maximum:config.attempts,window_seconds:config.windowSeconds});
  if(error)return{allowed:false,retryAfter:60};
  const row=Array.isArray(data)?data[0]:data;
  return{allowed:Boolean(row?.allowed),retryAfter:Number(row?.retry_after??60)};
}
