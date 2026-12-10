"use client";

import { useState } from "react";
import type { Category } from "@/lib/types";
import { Input, Label, Select } from "./ui";

/**
 * Category picker for found items. The student number field appears only when
 * a school ID category is chosen, since only IDs use it (for auto-notify).
 */
export function CategoryField({
  categories,
  label = "What is it? · Unsa ni?",
  defaultCategoryId,
  defaultStudentNumber,
}: {
  categories: Category[];
  label?: string;
  defaultCategoryId?: number;
  defaultStudentNumber?: string | null;
}) {
  const [categoryId, setCategoryId] = useState<string>(defaultCategoryId ? String(defaultCategoryId) : "");
  const isSchoolId = categories.find((c) => String(c.id) === categoryId)?.is_school_id ?? false;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor="category_id">{label}</Label>
        <Select
          id="category_id"
          name="category_id"
          required
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      {isSchoolId && (
        <div className="animate-modal-in">
          <Label htmlFor="student_number">Student number on the ID</Label>
          <Input
            id="student_number"
            name="student_number"
            defaultValue={defaultStudentNumber ?? ""}
            placeholder="e.g. 2023-01234"
            autoFocus={!defaultStudentNumber}
          />
          <p className="mt-1 text-xs text-brand-900/60">We notify the owner right away. IDs are never shown publicly.</p>
        </div>
      )}
    </div>
  );
}
