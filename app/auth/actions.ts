"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "../lib/supabase/server";
import { safeRedirectPath } from "../lib/server/safe-redirect";
import { enforceRateLimit } from "../lib/server/rate-limit";
export type AuthActionState = { message: string };
const credentials = z.object({ email: z.string().email().max(254), password: z.string().min(12).max(128) });
const genericFailure = "We could not complete that request. Check the details or try again later.";
export async function signIn(_state: AuthActionState, form: FormData): Promise<AuthActionState> {
  const parsed=credentials.safeParse(Object.fromEntries(form));if(!parsed.success)return{message:genericFailure};
  const limit=await enforceRateLimit("auth",parsed.data.email);if(!limit.allowed)return{message:"Too many attempts. Try again later."};
  const supabase=await createSupabaseServerClient();const{error}=await supabase.auth.signInWithPassword(parsed.data);
  if(error)return{message:genericFailure};redirect(safeRedirectPath(String(form.get("next")??"")));
}
export async function signUp(_state: AuthActionState, form: FormData): Promise<AuthActionState> {
  const parsed=credentials.safeParse(Object.fromEntries(form));if(!parsed.success)return{message:genericFailure};
  const limit=await enforceRateLimit("auth",parsed.data.email);if(!limit.allowed)return{message:"Too many attempts. Try again later."};
  const supabase=await createSupabaseServerClient(),origin=process.env.APP_ORIGIN??"http://localhost:3000";
  const{error}=await supabase.auth.signUp({...parsed.data,options:{emailRedirectTo:`${origin}/auth/callback?next=/dashboard`}});
  return{message:error?genericFailure:"If the address can be used, verification instructions will arrive shortly."};
}
export async function requestRecovery(_state: AuthActionState,form:FormData):Promise<AuthActionState>{
  const parsed=z.string().email().max(254).safeParse(form.get("email"));if(!parsed.success)return{message:genericFailure};
  const limit=await enforceRateLimit("recovery",parsed.data);if(!limit.allowed)return{message:"Too many attempts. Try again later."};
  const supabase=await createSupabaseServerClient(),origin=process.env.APP_ORIGIN??"http://localhost:3000";
  await supabase.auth.resetPasswordForEmail(parsed.data,{redirectTo:`${origin}/auth/callback?next=/auth/update-password`});
  return{message:"If an account matches, recovery instructions will arrive shortly."};
}
export async function signOut(){const supabase=await createSupabaseServerClient();await supabase.auth.signOut();redirect("/")}
