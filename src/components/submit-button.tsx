"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { buttonStyles, cx } from "./ui";
import { ConfirmDialog } from "./confirm-dialog";

/**
 * Submit button with a pending label. With `confirm`, it first opens an
 * animated confirmation dialog and submits only if the user confirms.
 */
export function SubmitButton({
  children,
  pendingText = "Saving…",
  variant = "primary",
  className,
  confirm,
  ...rest
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: keyof typeof buttonStyles;
  className?: string;
  confirm?: { title: string; message?: string; confirmLabel: string; tone?: "primary" | "danger" };
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const [asking, setAsking] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={ref}
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={cx(buttonStyles[variant], className)}
        onClick={(e) => {
          if (confirm) {
            e.preventDefault();
            setAsking(true);
          }
        }}
        {...rest}
      >
        {pending && <Spinner />}
        {pending ? pendingText : children}
      </button>
      {confirm && (
        <ConfirmDialog
          open={asking}
          {...confirm}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            // Submits the form as if this button was pressed (keeps name/value).
            ref.current?.form?.requestSubmit(ref.current);
          }}
        />
      )}
    </>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 animate-spin" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
