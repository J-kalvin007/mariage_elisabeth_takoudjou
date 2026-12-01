"use client";

import { useActionState, type ReactNode } from "react";
import type { AdminState } from "@/app/admin/actions";

type Props = {
  action: (state: AdminState, formData: FormData) => Promise<AdminState>;
  children: ReactNode;
  className?: string;
  /** Native confirmation before destructive operations. */
  confirm?: string;
};

/** Form bound to an admin server action, with its status message. */
export function ActionForm({ action, children, className, confirm }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {state && (
        <p role="status" className={`mt-2 w-full text-sm ${state.ok ? "text-succes" : "text-erreur"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
