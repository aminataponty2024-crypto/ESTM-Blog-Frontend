"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signupAction } from "@/lib/auth-actions";
import type { SignupActionState } from "@/lib/auth-form-state";

const initialState: SignupActionState = {
  step: "request-code",
  email: "",
};

export default function SignupForm() {
  const [state, formAction, pending] = useActionState(
    signupAction,
    initialState,
  );

  if (state.step === "complete") {
    return (
      <section className="mx-auto mt-8 w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
        <h1 className="text-2xl font-bold">Inscription</h1>
        <p className="mt-4" role="status">{state.message}</p>
        <Link href="/connexion" className="mt-4 inline-block text-blue-900 underline hover:text-blue-700">
          Aller à la connexion
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto mt-8 w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
      <h1 className="text-2xl font-bold">Inscription</h1>
      {state.step === "confirm" ? (
        <>
          <p className="mt-2 text-sm text-slate-600">
            Saisissez le code envoyé à {state.email}, votre nom affiché et un
            mot de passe.
          </p>
          <form action={formAction} className="mt-6 space-y-4">
            <input type="hidden" name="phase" value="confirm" />
            <input type="hidden" name="email" value={state.email} />
            <div>
              <label htmlFor="code" className="mb-1 block text-sm font-medium">
                Code reçu par courriel
              </label>
              <input
                id="code"
                name="code"
                type="text"
                autoComplete="one-time-code"
                maxLength={128}
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
              />
            </div>
            <div>
              <label
                htmlFor="display_name"
                className="mb-1 block text-sm font-medium"
              >
                Nom affiché
              </label>
              <input
                id="display_name"
                name="display_name"
                type="text"
                autoComplete="nickname"
                maxLength={120}
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-medium"
              >
                Mot de passe
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                maxLength={1024}
                required
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
              />
            </div>
            {state.message && (
              <p className="text-sm text-slate-600" role="status">
                {state.message}
              </p>
            )}
            {state.error && (
              <p className="text-sm text-red-700" role="alert">
                {state.error}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-blue-900 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "Création du compte…" : "Confirmer l’inscription"}
            </button>
          </form>
          <Link href="/inscription" className="mt-4 inline-block text-sm text-blue-900 underline hover:text-blue-700">
            Utiliser une autre adresse
          </Link>
        </>
      ) : (
        <form action={formAction} className="mt-6 space-y-4">
          <input type="hidden" name="phase" value="request-code" />
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">
              Adresse courriel
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={320}
              defaultValue={state.email}
              required
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
            />
          </div>
          {state.error && (
            <p className="text-sm text-red-700" role="alert">
              {state.error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-blue-900 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Envoi…" : "Recevoir un code"}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm text-slate-600">
        Déjà membre ?{" "}
        <Link href="/connexion" className="text-blue-900 underline hover:text-blue-700">
          Se connecter
        </Link>
      </p>
    </section>
  );
}
