"use client";

import { useFormStatus } from "react-dom";
import Spinner from "./Spinner";

// A submit button that shows a spinner while its form is working.
// Optional `confirm` asks "are you sure?" first (for delete buttons).
export default function SubmitButton({
  children,
  className = "btn btn-primary",
  confirm,
}: {
  children: React.ReactNode;
  className?: string;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending && <Spinner className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}
