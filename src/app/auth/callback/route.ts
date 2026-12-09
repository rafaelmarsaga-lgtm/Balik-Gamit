import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sign-in lands here with a one-time code that we exchange for a session.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const fail = (msg: string) =>
    NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, url.origin));

  if (!code) return fail("Sign-in was cancelled.");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return fail("Could not complete Google sign-in.");

  const domain = (process.env.ALLOWED_EMAIL_DOMAIN ?? "").trim().toLowerCase();
  if (domain && !data.user.email?.toLowerCase().endsWith("@" + domain)) {
    await supabase.auth.signOut();
    return fail(`Please use your @${domain} Google account.`);
  }
  return NextResponse.redirect(new URL("/dashboard", url.origin));
}
