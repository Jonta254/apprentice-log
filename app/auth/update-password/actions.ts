"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "../../lib/supabase/server";
export type UpdateState={message:string};
export async function updatePassword(_state:UpdateState,form:FormData):Promise<UpdateState>{const parsed=z.string().min(12).max(128).safeParse(form.get("password"));if(!parsed.success)return{message:"Use at least 12 characters."};const supabase=await createSupabaseServerClient();const{data:claims}=await supabase.auth.getClaims();if(!claims?.claims?.sub)return{message:"Your recovery session has expired. Request a new link."};const{error}=await supabase.auth.updateUser({password:parsed.data});if(error)return{message:"We could not update the password. Request a new recovery link."};redirect("/dashboard")}
