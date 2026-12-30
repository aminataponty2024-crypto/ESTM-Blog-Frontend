import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BlogApiError } from "@/lib/blog-api";
import { getAuthenticatedUser } from "@/lib/auth-api";
import { getSession } from "@/lib/session";

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen w-full bg-white px-6 py-10 text-slate-600 [color-scheme:light]">
          <div className="mx-auto w-full max-w-5xl">Chargement du compte…</div>
        </main>
      }
    >
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const session = await getSession();
  if (!session) {
    redirect("/connexion");
  }

  let user;
  try {
    user = await getAuthenticatedUser(session.accessToken);
  } catch (error) {
    if (error instanceof BlogApiError && error.status === 401) {
      redirect("/connexion");
    }
    if (!(error instanceof BlogApiError)) {
      throw error;
    }

    return (
      <main className="min-h-screen w-full bg-white px-6 py-10 text-slate-900 [color-scheme:light]">
        <section className="mx-auto mt-8 w-full max-w-xl rounded-xl border border-red-200 bg-white p-6 text-red-700 shadow-sm">
          <h1 className="text-2xl font-bold">Mon compte</h1>
          <p role="alert" className="mt-4">
            Impossible de vérifier votre session auprès du service. Réessayez
            plus tard.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-white px-6 py-10 text-slate-900 [color-scheme:light]">
      <section className="mx-auto mt-8 w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
        <h1 className="text-2xl font-bold">Mon compte</h1>
        <dl className="mt-6 space-y-4">
          <div>
            <dt className="text-sm text-slate-500">Nom affiché</dt>
            <dd className="font-medium">{user.display_name}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Adresse courriel</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Rôle</dt>
            <dd className="font-medium">{user.role}</dd>
          </div>
        </dl>
        <Link href="/" className="mt-6 inline-block text-blue-900 underline hover:text-blue-700">
          Retour à l’accueil
        </Link>
      </section>
    </main>
  );
}
