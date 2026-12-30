"use client";

import { useActionState } from "react";
import { logoutAction } from "@/lib/auth-actions";
import type { LogoutActionState } from "@/lib/auth-form-state";

const initialState: LogoutActionState = {};

export default function LogoutForm() {
  const [state, formAction, pending] = useActionState(
    logoutAction,
    initialState,
  );

  return (
    <form action={formAction} className="contents">
      <button
        type="submit"
        disabled={pending}
        className="hover:text-slate-300 disabled:opacity-60"
      >
        {pending ? "Déconnexion…" : "Déconnexion"}
      </button>
      {state.error && (
        <span role="alert" className="basis-full text-sm text-red-300">
          {state.error}
        </span>
      )}
    </form>
  );
}
