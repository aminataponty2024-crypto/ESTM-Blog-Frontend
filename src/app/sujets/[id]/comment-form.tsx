"use client";

import { useActionState } from "react";
import { createCommentAction } from "@/lib/topic-actions";
import type { CommentActionState } from "@/lib/auth-form-state";

const initialState: CommentActionState = {};

export default function CommentForm({ topicId }: { topicId: number }) {
  const [state, formAction, pending] = useActionState(
    createCommentAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-4 space-y-3">
      <input type="hidden" name="topic_id" value={topicId} />
      <div>
        <label htmlFor="comment-body" className="mb-1 block text-sm font-medium">
          Votre commentaire
        </label>
        <textarea
          id="comment-body"
          name="body"
          minLength={1}
          maxLength={5000}
          rows={4}
          required
          className="w-full rounded-md border px-3 py-2"
        />
        <p className="mt-1 text-xs text-slate-500">5 000 caractères maximum.</p>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-sm text-green-700">
          {state.success}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
      >
        {pending ? "Publication…" : "Ajouter le commentaire"}
      </button>
    </form>
  );
}
