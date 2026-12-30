import Link from "next/link";
import { Suspense } from "react";
import {
  BlogApiError,
  getComments,
  getTopic,
  type Comment,
  type Topic,
} from "@/lib/blog-api";
import { getSession as getMemberSession } from "@/lib/session";
import CommentForm from "./comment-form";

export default function PageSujet({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl p-6 text-slate-600">
          Chargement du sujet…
        </main>
      }
    >
      <SujetContent params={params} />
    </Suspense>
  );
}

async function SujetContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const topicId = Number(id);
  let sujet: Topic | null = null;
  let erreur: string | null = null;
  let commentaires: Comment[] = [];
  let erreurCommentaires: string | null = null;
  let session: Awaited<ReturnType<typeof getMemberSession>> = null;

  if (Number.isSafeInteger(topicId) && topicId > 0) {
    try {
      sujet = await getTopic(topicId);
    } catch (error) {
      if (!(error instanceof BlogApiError)) {
        throw error;
      }
      if (error.status !== 404) {
        erreur = error.message;
      }
    }

    if (sujet) {
      session = await getMemberSession();
      try {
        commentaires = await getComments(topicId);
      } catch (error) {
        if (!(error instanceof BlogApiError)) {
          throw error;
        }
        erreurCommentaires =
          "Impossible de charger les commentaires pour le moment.";
      }
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <main className="mx-auto max-w-3xl p-6">
        <Link href="/" className="underline">← Retour à l’accueil</Link>
        {erreur && (
          <p role="alert" className="mt-6 rounded-lg border border-red-200 p-4 text-red-700">
            Impossible de charger ce sujet : {erreur}
          </p>
        )}
        {sujet ? (
          <article className="mt-6">
            <p className="text-xs text-slate-500">
              {sujet.category.name}
            </p>
            <h1 className="mt-2 text-3xl font-bold">{sujet.title}</h1>
            <p className="mt-2 text-sm text-slate-500">
              Par {sujet.author.display_name}
            </p>
            <p className="mt-4 whitespace-pre-wrap">{sujet.body}</p>
            <section className="mt-8 border-t pt-6">
              <h2 className="text-xl font-semibold">
                Commentaires ({commentaires.length})
              </h2>
              {erreurCommentaires && (
                <p role="alert" className="mt-4 text-red-700">
                  {erreurCommentaires}
                </p>
              )}
              {!erreurCommentaires && commentaires.length === 0 && (
                <p className="mt-4 text-sm text-slate-600">
                  Aucun commentaire pour le moment.
                </p>
              )}
              <ul className="mt-4 space-y-3">
                {commentaires.map((commentaire) => (
                  <li
                    key={commentaire.id}
                    className="rounded-lg border p-4"
                  >
                    <p className="text-xs text-slate-500">
                      Par {commentaire.author.display_name} ·{" "}
                      <time dateTime={commentaire.created_at}>
                        {new Date(commentaire.created_at).toLocaleString(
                          "fr-FR",
                          { dateStyle: "medium", timeStyle: "short" },
                        )}
                      </time>
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm">
                      {commentaire.body}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <h3 className="font-semibold">Ajouter un commentaire</h3>
                {session ? (
                  <CommentForm topicId={topicId} />
                ) : (
                  <p className="mt-2 text-sm text-slate-600">
                    <Link href="/connexion" className="underline">
                      Connectez-vous
                    </Link>{" "}
                    pour commenter.
                  </p>
                )}
              </div>
            </section>
          </article>
        ) : !erreur ? (
          <p className="mt-6">Sujet introuvable.</p>
        ) : null}
      </main>
    </div>
  );
}