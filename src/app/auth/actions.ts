"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { field, withMessage } from "@/lib/utils";

const allowedDomain = () => (process.env.ALLOWED_EMAIL_DOMAIN ?? "").trim().toLowerCase();

function domainAllowed(email: string) {
  const domain = allowedDomain();
  return !domain || email.toLowerCase().endsWith("@" + domain);
}

export async function signUp(formData: FormData) {
  const email = field(formData, "email")?.toLowerCase();
  const password = field(formData, "password");
  const fullName = field(formData, "full_name");
  if (!email || !password || !fullName) {
    redirect(withMessage("/signup", "error", "Please fill in your name, email and password."));
  }
  if (password.length < 8) {
    redirect(withMessage("/signup", "error", "Password must be at least 8 characters."));
  }
  if (!domainAllowed(email)) {
    redirect(withMessage("/signup", "error", `Use your @${allowedDomain()} email address.`));
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) redirect(withMessage("/signup", "error", error.message));
  if (!data.session) {
    redirect(withMessage("/login", "ok", "Account created. Check your email to confirm it, then log in."));
  }
  redirect(withMessage("/profile", "ok", "Welcome to BalikGamit! Add your student number so we can return your ID if it is found."));
}

export async function logIn(formData: FormData) {
  const email = field(formData, "email");
  const password = field(formData, "password");
  if (!email || !password) redirect(withMessage("/login", "error", "Enter your email and password."));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(withMessage("/login", "error", "Wrong email or password."));
  redirect("/dashboard");
}

export async function logInWithGoogle() {
  const supabase = await createClient();
  const h = await headers();
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const domain = allowedDomain();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      // "hd" asks Google to show only accounts from the school's Workspace domain.
      queryParams: domain ? { hd: domain } : undefined,
    },
  });
  if (error || !data.url) {
    redirect(withMessage("/login", "error", "Google sign-in is not available right now."));
  }
  redirect(data.url);
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(withMessage("/", "ok", "You have logged out."));
}
