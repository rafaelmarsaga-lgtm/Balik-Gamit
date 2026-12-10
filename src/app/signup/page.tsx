import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getProfile } from "@/lib/auth";
import { signUp } from "@/app/auth/actions";
import { Card, ConsentNotice, Input, Label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { PasswordInput } from "@/components/password-input";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage() {
  if (await getProfile()) redirect("/dashboard");
  const domain = process.env.ALLOWED_EMAIL_DOMAIN;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-1 text-2xl font-bold text-brand-900">Create an account</h1>
      <p className="mb-5 text-sm text-stone-600">
        For DNSC students, faculty and staff.{domain ? ` Use your @${domain} email.` : ""}
      </p>
      <Card>
        <form action={signUp} className="space-y-4">
          <div>
            <Label htmlFor="full_name">Full name</Label>
            <Input id="full_name" name="full_name" autoComplete="name" required />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <Label htmlFor="password" hint="(at least 8 characters)">Password</Label>
            <PasswordInput id="password" name="password" minLength={8} autoComplete="new-password" required />
          </div>
          <ConsentNotice />
          <SubmitButton className="w-full" pendingText="Creating account…">Sign up</SubmitButton>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-700 underline">Log in</Link>
      </p>
    </div>
  );
}
