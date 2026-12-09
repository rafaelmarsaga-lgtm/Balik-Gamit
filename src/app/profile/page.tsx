import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/types";
import { Badge, Card, ConsentNotice, Input, Label, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { updateProfile } from "./actions";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const p = await requireRole();
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Your profile" subtitle={p.email} action={<Badge tone="green">{ROLE_LABEL[p.role]}</Badge>} />
      <Card>
        <form action={updateProfile} className="space-y-4">
          <div>
            <Label htmlFor="full_name">Full name</Label>
            <Input id="full_name" name="full_name" defaultValue={p.full_name ?? ""} required />
          </div>
          <div>
            <Label htmlFor="student_number" hint="(for ID auto-notify)">Student / employee number</Label>
            <Input id="student_number" name="student_number" defaultValue={p.student_number ?? ""} placeholder="e.g. 2023-01234" />
            <p className="mt-1 text-xs text-stone-500">
              If your school ID is turned in, we match it to this number and notify you right away. It is never shown publicly.
            </p>
          </div>
          <div>
            <Label htmlFor="department" hint="(optional)">Department / course</Label>
            <Input id="department" name="department" defaultValue={p.department ?? ""} placeholder="e.g. BSIT – Institute of Computing" />
          </div>
          <ConsentNotice />
          <SubmitButton>Save profile</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
