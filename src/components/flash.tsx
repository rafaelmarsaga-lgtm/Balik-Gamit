"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { buttonStyles } from "./ui";

const TOAST_MS = 5000;

/**
 * Shows ?ok= messages as a toast that closes itself, and ?error= messages as a
 * modal the user must acknowledge (errors need reading; successes don't).
 */
export function Flash() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ok = params.get("ok");
  const error = params.get("error");

  const clear = useCallback(() => {
    const next = new URLSearchParams(params);
    next.delete("ok");
    next.delete("error");
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  if (error) return <ErrorModal key={error} message={error} onClose={clear} />;
  if (ok) return <SuccessToast key={ok} message={ok} onClose={clear} />;
  return null;
}

function SuccessToast({ message, onClose }: { message: string; onClose: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const close = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    if (paused || leaving) return;
    const t = setTimeout(close, TOAST_MS);
    return () => clearTimeout(t);
  }, [paused, leaving, close]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3 sm:top-5 sm:right-6 sm:left-auto sm:justify-end">
      <div
        role="status"
        aria-live="polite"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onAnimationEnd={(e) => e.target === e.currentTarget && leaving && onClose()}
        className={
          "pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/70 bg-white/80 p-4 pr-11 shadow-float backdrop-blur-xl " +
          (leaving ? "animate-toast-out" : "animate-toast-in")
        }
      >
        <div className="flex items-start gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <p className="pt-1 text-sm leading-snug font-medium text-brand-900">{message}</p>
        </div>
        <button
          onClick={close}
          aria-label="Close message"
          className="absolute top-3 right-3 grid size-7 place-items-center rounded-full text-brand-900/50 hover:bg-brand-900/[0.06] hover:text-brand-900"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        {/* Time left before the toast closes; pauses while hovered. */}
        <span
          className="absolute bottom-0 left-0 h-1 w-full origin-left animate-progress bg-brand-500/70"
          style={{ animationDuration: `${TOAST_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
          aria-hidden
        />
      </div>
    </div>
  );
}

function ErrorModal({ message, onClose }: { message: string; onClose: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 animate-backdrop-in bg-brand-900/35 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="error-title"
        aria-describedby="error-message"
        className="relative w-full max-w-sm animate-modal-in rounded-3xl border border-white/70 bg-white/90 p-6 text-center shadow-float backdrop-blur-xl"
      >
        <span className="mx-auto grid size-12 animate-shake place-items-center rounded-full bg-alert/10 text-alert">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            <path d="M12 7.5v5.5M12 16.5h.01" />
            <circle cx="12" cy="12" r="9.5" />
          </svg>
        </span>
        <h2 id="error-title" className="mt-3 text-lg font-bold text-brand-900">
          That didn&apos;t go through
        </h2>
        <p id="error-message" className="mt-1 text-sm leading-relaxed text-brand-900/75">
          {message}
        </p>
        <button ref={buttonRef} onClick={onClose} className={buttonStyles.primary + " mt-5 w-full"}>
          OK, got it
        </button>
      </div>
    </div>
  );
}
