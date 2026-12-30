import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  BlogApiError,
  getCategories,
  type Category,
} from "@/lib/blog-api";
import { getSession } from "@/lib/session";
import TopicForm from "./topic-form";

export default function NewTopicPlaceholderPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen w-full bg-white px-6 py-10 text-slate-600 [color-scheme:light]">
          Chargement…
        </main>
      }
    >
      <NewTopicContent />
    </Suspense>
  );
}

async function NewTopicContent() {
  const session = await getSession();
  if (!session) {
    redirect("/connexion");
  }

  let categories: Category[];
  let error: string | null = null;
  try {
    categories = await getCategories();
  } catch (requestError) {
    if (!(requestError instanceof BlogApiError)) {
      throw requestError;
    }
    categories = [];
    error =
      "Impossible de charger les catégories. Actualisez la page pour réessayer.";
  }

  return (
    <main className="min-h-screen w-full bg-white px-6 py-10 text-slate-900 [color-scheme:light]">
      <section className="mx-auto mt-8 w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm">
        <h1 className="text-2xl font-bold">Créer un sujet</h1>
        {error ? (
          <p role="alert" className="mt-4 text-red-700">
            {error}
          </p>
        ) : (
          <TopicForm categories={categories} />
        )}
      </section>
    </main>
  );
}
