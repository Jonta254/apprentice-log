import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import { safeRedirectPath } from "../../lib/server/safe-redirect";
export async function GET(request: NextRequest) { const code=request.nextUrl.searchParams.get("code"); if(!code)return NextResponse.redirect(new URL("/auth/error?reason=invalid-link",request.url)); const supabase=await createSupabaseServerClient(); const {error}=await supabase.auth.exchangeCodeForSession(code); if(error)return NextResponse.redirect(new URL("/auth/error?reason=expired-link",request.url)); return NextResponse.redirect(new URL(safeRedirectPath(request.nextUrl.searchParams.get("next")),request.url)); }
