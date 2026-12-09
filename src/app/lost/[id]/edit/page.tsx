import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import type { LostReport } from "@/lib/types";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { LostReportFields } from "@/components/lost-report-fields";
import { updateLostReport } from "../../actions";

export const metadata: Metadata = { title: "Edit lost report" };

export default async function EditLostReportPage({ params }: PageProps<"/lost/[id]/edit">) {
  const user = await requireRole();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("lost_reports").select("*").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!data) notFound();
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Edit lost report" />
      <Card>
        <form action={updateLostReport} className="space-y-4">
          <input type="hidden" name="id" value={id} />
          <LostReportFields categories={categories} userId={user.id} report={data as LostReport} />
          <div className="flex gap-2">
            <SubmitButton className="flex-1">Save changes</SubmitButton>
            <ButtonLink href="/my-reports" variant="secondary">Cancel</ButtonLink>
          </div>
        </form>
      </Card>
    </div>
  );
}
