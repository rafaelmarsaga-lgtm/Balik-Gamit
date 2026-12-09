import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { Card, ConsentNotice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { LostReportFields } from "@/components/lost-report-fields";
import { createLostReport } from "../actions";

export const metadata: Metadata = { title: "Report a lost item" };

export default async function NewLostReportPage() {
  const user = await requireRole();
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Report a lost item" subtitle="I-report ang imong nawala nga gamit. We will notify you here if a likely match is found." />
      <Card>
        <form action={createLostReport} className="space-y-4">
          <LostReportFields categories={categories} userId={user.id} />
          <ConsentNotice />
          <SubmitButton className="w-full" pendingText="Filing report…">File report · I-submit</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
