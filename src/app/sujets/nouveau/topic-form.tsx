"use client";

import { useActionState } from "react";
import { createTopicAction } from "@/lib/topic-actions";
import type { Category } from "@/lib/blog-api";
import type { TopicActionState } from "@/lib/auth-form-state";

const initialState: TopicActionState = {};

export default function TopicForm({ categories }: { categories: Category[] }) {
  const [state, formAction, pending] = useActionState(
    createTopicAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-medium">
          Titre
        </label>
        <input
          id="title"
          name="title"
          type="text"
          minLength={4}
          maxLength={180}
          required
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
        />
        <p className="mt-1 text-xs text-slate-500">De 4 à 180 caractères.</p>
      </div>
      <div>
        <label htmlFor="body" className="mb-1 block text-sm font-medium">
          Contenu
        </label>
        <textarea
          id="body"
          name="body"
          minLength={10}
          maxLength={20000}
          rows={8}
          required
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
        />
        <p className="mt-1 text-xs text-slate-500">
          De 10 à 20 000 caractères.
        </p>
      </div>
      <div>
        <label
          htmlFor="category_id"
          className="mb-1 block text-sm font-medium"
        >
          Catégorie
        </label>
        <select
          id="category_id"
          name="category_id"
          required
          defaultValue=""
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
        >
          <option value="" disabled>
            Choisissez une catégorie
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || categories.length === 0}
        className="rounded-md bg-blue-900 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Publication…" : "Publier le sujet"}
      </button>
    </form>
  );
}
