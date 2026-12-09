"use client";

import { useSearchParams, usePathname, useRouter } from "next/navigation";

/** Shows ?ok= / ?error= messages set by server actions, with a dismiss button. */
export function Flash() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ok = params.get("ok");
  const error = params.get("error");
  if (!ok && !error) return null;

  const dismiss = () => {
    const next = new URLSearchParams(params);
    next.delete("ok");
    next.delete("error");
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  return (
    <div
      role={error ? "alert" : "status"}
      className={
        "mb-4 flex items-start justify-between gap-3 rounded-xl border p-3 text-sm " +
        (error
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-brand-200 bg-brand-50 text-brand-900")
      }
    >
      <span>{error ?? ok}</span>
      <button onClick={dismiss} className="font-semibold underline" aria-label="Dismiss message">
        OK
      </button>
    </div>
  );
}
