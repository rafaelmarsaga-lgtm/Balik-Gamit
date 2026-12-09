import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";

// Sends each role to its home page after sign-in.
export default async function DashboardRedirect() {
  const profile = await requireRole();
  const home = { user: "/my-reports", guard: "/guard", staff: "/staff", admin: "/staff" }[profile.role];
  redirect(home);
}
