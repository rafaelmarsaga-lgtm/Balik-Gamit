export type Role = "user" | "guard" | "staff" | "admin";
export type ItemLocation = "guard_house" | "sdsd";
export type ItemStatus =
  | "held_at_guard"
  | "sent_to_sdsd"
  | "held_at_sdsd"
  | "matched"
  | "released"
  | "disposed";
export type ReportStatus = "open" | "matched" | "resolved" | "closed";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  student_number: string | null;
  department: string | null;
  created_at: string;
};

export type Category = {
  id: number;
  name: string;
  sensitive: boolean;
  is_school_id: boolean;
};

export type FoundItem = {
  id: string;
  code: string;
  category_id: number;
  description: string;
  color: string | null;
  brand: string | null;
  features: string[];
  public_summary: string | null;
  summary_approved: boolean;
  ai_tagged: boolean;
  verification_details: string | null;
  place_found: string;
  found_at: string;
  finder_name: string | null;
  finder_contact: string | null;
  finder_course: string | null;
  location: ItemLocation;
  status: ItemStatus;
  photo_path: string | null;
  student_number: string | null;
  owner_id: string | null;
  logged_by: string | null;
  created_at: string;
  updated_at: string;
};

export type LostReport = {
  id: string;
  owner_id: string;
  category_id: number;
  color: string | null;
  brand: string | null;
  description: string;
  place_lost: string;
  lost_on: string;
  photo_path: string | null;
  tags: unknown;
  status: ReportStatus;
  created_at: string;
};

export const STATUS_LABEL: Record<ItemStatus, string> = {
  held_at_guard: "At guard house",
  sent_to_sdsd: "Sent to SDSD",
  held_at_sdsd: "At SDSD office",
  matched: "Matched",
  released: "Released",
  disposed: "Disposed",
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  open: "Open",
  matched: "Possible match",
  resolved: "Resolved",
  closed: "Closed",
};

export const ROLE_LABEL: Record<Role, string> = {
  user: "Campus user",
  guard: "Guard",
  staff: "SDSD staff",
  admin: "Admin",
};
