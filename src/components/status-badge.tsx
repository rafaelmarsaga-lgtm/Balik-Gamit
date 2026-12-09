import { Badge } from "./ui";
import { REPORT_STATUS_LABEL, STATUS_LABEL, type ItemStatus, type ReportStatus } from "@/lib/types";

const itemTone: Record<ItemStatus, "green" | "yellow" | "gray" | "red" | "blue"> = {
  held_at_guard: "yellow",
  sent_to_sdsd: "yellow",
  held_at_sdsd: "green",
  matched: "blue",
  released: "gray",
  disposed: "red",
};

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return <Badge tone={itemTone[status]}>{STATUS_LABEL[status]}</Badge>;
}

const reportTone: Record<ReportStatus, "green" | "yellow" | "gray" | "blue"> = {
  open: "yellow",
  matched: "blue",
  resolved: "green",
  closed: "gray",
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return <Badge tone={reportTone[status]}>{REPORT_STATUS_LABEL[status]}</Badge>;
}
