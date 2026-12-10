"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { buttonStyles, cx } from "./ui";

/** Animated confirmation dialog, used instead of the browser's confirm(). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  tone = "primary",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus(); // safe default: Enter does not confirm by accident
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 animate-backdrop-in bg-brand-900/35 backdrop-blur-sm" onClick={onCancel} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full max-w-sm animate-modal-in rounded-3xl border border-white/70 bg-white/90 p-6 shadow-float backdrop-blur-xl"
      >
        <span
          className={cx(
            "grid size-11 place-items-center rounded-full",
            tone === "danger" ? "bg-alert/10 text-alert" : "bg-brand-100 text-brand-700",
          )}
          aria-hidden
        >
          {tone === "danger" ? (
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          )}
        </span>
        <h2 id="confirm-title" className="mt-3 text-lg font-bold text-brand-900">
          {title}
        </h2>
        {message && <p className="mt-1 text-sm leading-relaxed text-brand-900/75">{message}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" onClick={onCancel} className={buttonStyles.secondary}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={buttonStyles[tone]}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
