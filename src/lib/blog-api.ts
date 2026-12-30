import "server-only";

export type Category = {
  id: number;
  code: string;
  name: string;
  color_hex: string;
  sort_order: number;
};

type Author = {
  id: number;
  username: string;
  display_name: string;
};

export type Topic = {
  id: number;
  title: string;
  body: string;
  category: Category;
  author: Author;
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: number;
  topic_id: number;
  parent_id: number | null;
  body: string;
  author: {
    id: number;
    username: string;
    display_name: string;
  };
  created_at: string;
};

export type TopicWithCommentCount = Topic & {
  commentCount: number;
};

function isComment(value: unknown): value is Comment {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const comment = value as Partial<Comment>;
  const author = comment.author as Partial<Comment["author"]> | undefined;
  return (
    typeof comment.id === "number" &&
    Number.isSafeInteger(comment.id) &&
    typeof comment.topic_id === "number" &&
    Number.isSafeInteger(comment.topic_id) &&
    (comment.parent_id === null ||
      (typeof comment.parent_id === "number" &&
        Number.isSafeInteger(comment.parent_id))) &&
    typeof comment.body === "string" &&
    typeof comment.created_at === "string" &&
    typeof author?.id === "number" &&
    Number.isSafeInteger(author.id) &&
    typeof author.username === "string" &&
    typeof author.display_name === "string"
  );
}

function isTopic(value: unknown): value is Topic {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const topic = value as Partial<Topic>;
  const category = topic.category as Partial<Category> | undefined;
  const author = topic.author as Partial<Topic["author"]> | undefined;
  return (
    typeof topic.id === "number" &&
    Number.isSafeInteger(topic.id) &&
    typeof topic.title === "string" &&
    typeof topic.body === "string" &&
    typeof topic.created_at === "string" &&
    typeof topic.updated_at === "string" &&
    typeof category?.id === "number" &&
    typeof category.code === "string" &&
    typeof category.name === "string" &&
    typeof category.color_hex === "string" &&
    typeof category.sort_order === "number" &&
    typeof author?.id === "number" &&
    typeof author.username === "string" &&
    typeof author.display_name === "string"
  );
}

export class BlogApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "BlogApiError";
  }
}

const pageSize = 100;

function getApiUrl(path: string) {
  const baseUrl = process.env.ESTM_BLOG_API_URL;
  if (!baseUrl) {
    throw new BlogApiError("La configuration de l’API du blog est absente.");
  }

  try {
    return new URL(path, `${baseUrl.replace(/\/+$/, "")}/`);
  } catch {
    throw new BlogApiError("La configuration de l’API du blog est invalide.");
  }
}

async function request(path: string, init: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(getApiUrl(path), {
      ...init,
      headers: {
        Accept: "application/json",
        ...Object.fromEntries(new Headers(init.headers).entries()),
      },
      cache: "no-store",
    });
  } catch {
    throw new BlogApiError("L’API du blog est momentanément indisponible.");
  }

  if (!response.ok) {
    throw new BlogApiError(
      `L’API du blog a répondu avec l’erreur HTTP ${response.status}.`,
      response.status,
    );
  }

  return response;
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await request(path, init);
  const bytes = await response.arrayBuffer();
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new BlogApiError("La réponse de l’API n’est pas un texte UTF-8 valide.");
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new BlogApiError("La réponse de l’API n’est pas un JSON valide.");
  }
}

export async function postNoContentApi(
  path: string,
  headers?: HeadersInit,
): Promise<void> {
  const response = await request(path, {
    method: "POST",
    headers,
  });
  if (response.status !== 204) {
    throw new BlogApiError(
      "L’API a renvoyé une réponse inattendue lors de la déconnexion.",
      response.status,
    );
  }
}

export function getJsonApi<T>(
  path: string,
  headers?: HeadersInit,
): Promise<T> {
  return requestJson<T>(path, { headers });
}

export function postJsonApi<T>(
  path: string,
  body: unknown,
  headers?: HeadersInit,
): Promise<T> {
  return requestJson<T>(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...Object.fromEntries(new Headers(headers).entries()),
    },
    body: JSON.stringify(body),
  });
}

async function getJson<T>(path: string): Promise<T> {
  return getJsonApi<T>(path);
}

export async function getCategories(): Promise<Category[]> {
  const categories = await getJson<Category[]>("/api/v1/categories");
  if (!Array.isArray(categories)) {
    throw new BlogApiError("Le format de la liste des catégories est invalide.");
  }
  return categories;
}

export async function getTopics(): Promise<Topic[]> {
  const topics: Topic[] = [];
  let offset = 0;

  while (true) {
    const page = await getJson<{
      items: Topic[];
      offset: number;
      limit: number;
    }>(`/api/v1/topics?offset=${offset}&limit=${pageSize}`);

    if (
      !Array.isArray(page.items) ||
      page.offset !== offset ||
      page.items.length > pageSize
    ) {
      throw new BlogApiError("Le format de la liste des sujets est invalide.");
    }

    topics.push(...page.items);
    if (page.items.length < pageSize) {
      return topics;
    }

    offset += page.items.length;
  }
}

async function getCommentCount(topicId: number) {
  const comments = await getJson<unknown[]>(
    `/api/v1/topics/${topicId}/comments`,
  );
  if (!Array.isArray(comments)) {
    throw new BlogApiError("Le format de la liste des commentaires est invalide.");
  }
  return comments.length;
}

export async function getTopicsWithCommentCounts(
  topics: Topic[],
): Promise<TopicWithCommentCount[]> {
  const topicsWithCounts = new Array<TopicWithCommentCount>(topics.length);
  let nextIndex = 0;

  async function countCommentsForNextTopic() {
    while (nextIndex < topics.length) {
      const index = nextIndex++;
      const topic = topics[index];
      const commentCount = await getCommentCount(topic.id);
      topicsWithCounts[index] = { ...topic, commentCount };
    }
  }

  const workerCount = Math.min(8, topics.length);
  await Promise.all(
    Array.from({ length: workerCount }, () => countCommentsForNextTopic()),
  );

  return topicsWithCounts;
}

export async function getTopic(topicId: number): Promise<Topic> {
  return getJson<Topic>(`/api/v1/topics/${topicId}`);
}

export async function getComments(topicId: number): Promise<Comment[]> {
  const comments = await getJson<unknown>(
    `/api/v1/topics/${topicId}/comments`,
  );
  if (!Array.isArray(comments) || !comments.every(isComment)) {
    throw new BlogApiError("Le format de la liste des commentaires est invalide.");
  }
  return comments;
}

export async function createTopic(
  accessToken: string,
  input: { title: string; body: string; category_id: number },
): Promise<Topic> {
  const topic = await postJsonApi<unknown>("/api/v1/topics", input, {
    Authorization: `Bearer ${accessToken}`,
  });
  if (!isTopic(topic) || topic.id <= 0) {
    throw new BlogApiError("La réponse de création du sujet est invalide.");
  }
  return topic;
}

export async function createComment(
  accessToken: string,
  topicId: number,
  input: { body: string },
): Promise<Comment> {
  const comment = await postJsonApi<unknown>(
    `/api/v1/topics/${topicId}/comments`,
    input,
    { Authorization: `Bearer ${accessToken}` },
  );
  if (!isComment(comment)) {
    throw new BlogApiError("La réponse d’ajout du commentaire est invalide.");
  }
  return comment;
}
