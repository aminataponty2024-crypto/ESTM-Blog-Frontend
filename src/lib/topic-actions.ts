"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  BlogApiError,
  createComment,
  createTopic,
  getCategories,
} from "./blog-api";
import type {
  CommentActionState,
  TopicActionState,
} from "./auth-form-state";
import { deleteSession, getSession } from "./session";

function getStringField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function topicSubmissionError(error: unknown) {
  if (!(error instanceof BlogApiError)) {
    throw error;
  }
  if (error.status === 401) {
    return "Votre session a expiré. Reconnectez-vous pour publier.";
  }
  if (error.status === 403) {
    return "Votre compte n’est pas autorisé à publier ce sujet.";
  }
  if (error.status === 404) {
    return "La catégorie sélectionnée n’existe plus.";
  }
  if (error.status === 422) {
    return "Le sujet est refusé par l’API. Vérifiez le titre, le contenu et la catégorie.";
  }
  if (error.status === 429) {
    return "Trop de publications. Veuillez patienter avant de réessayer.";
  }
  return "Impossible de publier le sujet pour le moment. Réessayez.";
}

export async function createTopicAction(
  previousState: TopicActionState,
  formData: FormData,
): Promise<TopicActionState> {
  void previousState;
  const session = await getSession();
  if (!session) {
    redirect("/connexion");
  }

  const title = getStringField(formData, "title").trim();
  const body = getStringField(formData, "body").trim();
  const categoryId = Number(getStringField(formData, "category_id"));

  if (title.length < 4 || title.length > 180) {
    return { error: "Le titre doit contenir de 4 à 180 caractères." };
  }
  if (body.length < 10 || body.length > 20000) {
    return { error: "Le contenu doit contenir de 10 à 20 000 caractères." };
  }
  if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
    return { error: "Choisissez une catégorie valide." };
  }

  let createdTopic;
  try {
    const categories = await getCategories();
    if (!categories.some((category) => category.id === categoryId)) {
      return { error: "Choisissez une catégorie disponible." };
    }

    createdTopic = await createTopic(session.accessToken, {
      title,
      body,
      category_id: categoryId,
    });
  } catch (error) {
    if (error instanceof BlogApiError && error.status === 401) {
      await deleteSession();
      redirect("/connexion");
    }
    return { error: topicSubmissionError(error) };
  }

  redirect(`/sujets/${createdTopic.id}`);
}

function commentSubmissionError(error: unknown) {
  if (!(error instanceof BlogApiError)) {
    throw error;
  }
  if (error.status === 401) {
    return "Votre session a expiré. Reconnectez-vous pour commenter.";
  }
  if (error.status === 403) {
    return "Votre compte n’est pas autorisé à commenter.";
  }
  if (error.status === 404) {
    return "Ce sujet n’existe plus.";
  }
  if (error.status === 422) {
    return "Le commentaire est refusé par l’API. Vérifiez son contenu.";
  }
  if (error.status === 429) {
    return "Trop de commentaires. Veuillez patienter avant de réessayer.";
  }
  return "Impossible de publier le commentaire pour le moment. Réessayez.";
}

export async function createCommentAction(
  previousState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  void previousState;
  const session = await getSession();
  if (!session) {
    redirect("/connexion");
  }

  const topicId = Number(getStringField(formData, "topic_id"));
  const body = getStringField(formData, "body").trim();
  if (!Number.isSafeInteger(topicId) || topicId <= 0) {
    return { error: "L’identifiant du sujet est invalide." };
  }
  if (!body || body.length > 5000) {
    return { error: "Le commentaire doit contenir de 1 à 5 000 caractères." };
  }

  try {
    await createComment(session.accessToken, topicId, { body });
  } catch (error) {
    if (error instanceof BlogApiError && error.status === 401) {
      await deleteSession();
      redirect("/connexion");
    }
    return { error: commentSubmissionError(error) };
  }

  revalidatePath(`/sujets/${topicId}`);
  revalidatePath("/");
  return { success: "Votre commentaire a été publié." };
}
