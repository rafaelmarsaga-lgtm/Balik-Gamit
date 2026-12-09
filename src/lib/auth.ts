import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import type { Profile, Role } from "@/lib/types";

/** The signed-in user's profile, or null. Cached per request. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  await connection(); // always render per request: pages depend on who is signed in
  if (!supabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile) ?? null;
});

/** Redirects to /login when signed out, or home when the role is not allowed. */
export async function requireRole(roles?: Role[]): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (roles && !roles.includes(profile.role)) {
    redirect("/?error=" + encodeURIComponent("You do not have access to that page."));
  }
  return profile;
}

export const isStaffRole = (role: Role) => role === "staff" || role === "admin";
