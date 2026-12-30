import Link from "next/link";
import { Suspense } from "react";
import {
  BlogApiError,
  getCategories,
  getTopics,
  getTopicsWithCommentCounts,
  type Category,
  type TopicWithCommentCount,
} from "@/lib/blog-api";

function Point({ couleur }: { couleur?: string }) {
  return (
    <span
      className="mr-2 inline-block h-2 w-2 rounded-full"
      style={{ backgroundColor: couleur }}
    />
  );
}

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl p-6 text-slate-600">
          Chargement des sujets…
        </main>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}) {
  const { categorie } = await searchParams;
  let categories: Category[] = [];
  let sujets: TopicWithCommentCount[] = [];
  let erreur: string | null = null;

  try {
    const [categoriesApi, sujetsApi] = await Promise.all([
      getCategories(),
      getTopics(),
    ]);
    categories = categoriesApi;
    sujets = await getTopicsWithCommentCounts(sujetsApi);
  } catch (error) {
    if (!(error instanceof BlogApiError)) {
      throw error;
    }
    erreur = error.message;
  }

  const categorieSelectionnee = categories.find(
    (item) => item.code === categorie || item.name === categorie,
  );
  const sujetsAffiches = categorieSelectionnee
    ? sujets.filter((sujet) => sujet.category.id === categorieSelectionnee.id)
    : categorie
      ? []
      : sujets;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <main className="mx-auto max-w-5xl p-6">
        <header className="border-b pb-6">
          <h1 className="text-4xl font-bold">Blog officiel de l'ESTM</h1>
          <p className="mt-2 text-slate-600">
            Retrouvez les actualités du campus, les projets et les discussions de la communauté ESTM.
          </p>
        </header>

        <div className="mt-8 grid gap-8 md:grid-cols-[240px_1fr]">
          <aside>
            <h2 className="mb-3 font-semibold">Catégories</h2>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/">Toutes les catégories</Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={{ pathname: "/", query: { categorie: c.code } }}
                    className={categorie === c.code ? "font-bold" : ""}
                  >
                    <Point couleur={c.color_hex} />
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>

          <section>
            <div className="mb-4 flex justify-between">
              <h2 className="text-xl font-semibold">Sujets récents</h2>
              <span className="text-sm text-slate-500">{sujetsAffiches.length} sujet(s)</span>
            </div>
            {erreur && (
              <p role="alert" className="rounded-lg border border-red-200 p-4 text-red-700">
                Impossible de charger les sujets : {erreur}
              </p>
            )}
            {!erreur && sujetsAffiches.length === 0 && (
              <p>
                {categorie
                  ? "Aucun sujet dans cette catégorie."
                  : "Aucun sujet pour le moment."}
              </p>
            )}
            {sujetsAffiches.map((s) => (
              <article key={s.id} className="mb-4 rounded-lg border p-4">
                <p className="text-xs text-slate-500">
                  <Point couleur={s.category.color_hex} />
                  {s.category.name}
                </p>
                <h3 className="mt-2 font-semibold underline">
                  <Link href={`/sujets/${s.id}`}>{s.title}</Link>
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {s.body.replace(/\s+/g, " ").trim().slice(0, 180)}
                  {s.body.trim().length > 180 ? "…" : ""}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Par {s.author.display_name} · {s.commentCount} commentaire(s)
                </p>
              </article>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}