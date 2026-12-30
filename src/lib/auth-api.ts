import "server-only";
import {
  BlogApiError,
  getJsonApi,
  postJsonApi,
  postNoContentApi,
} from "./blog-api";

type TokenResponse = {
  token_type: string;
  access_token: string;
  expires_in: number;
};

export type AuthenticatedUser = {
  id: number;
  email: string;
  display_name: string;
  role: string;
};

function isTokenResponse(value: unknown): value is TokenResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const token = value as Partial<TokenResponse>;
  return (
    typeof token.access_token === "string" &&
    token.access_token.length > 0 &&
    typeof token.expires_in === "number" &&
    Number.isSafeInteger(token.expires_in) &&
    token.expires_in > 0 &&
    (token.token_type === undefined || token.token_type.toLowerCase() === "bearer")
  );
}

function isAuthenticatedUser(value: unknown): value is AuthenticatedUser {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const user = value as Partial<AuthenticatedUser>;
  return (
    Number.isSafeInteger(user.id) &&
    typeof user.email === "string" &&
    typeof user.display_name === "string" &&
    typeof user.role === "string"
  );
}

export async function requestSignupCode(email: string): Promise<void> {
  await postJsonApi<{ message: string }>("/api/v1/auth/signup", { email });
}

export async function confirmSignup(input: {
  email: string;
  code: string;
  password: string;
  display_name: string;
}): Promise<void> {
  await postJsonApi<{ role: "member" }>(
    "/api/v1/auth/signup/confirm",
    input,
  );
}

export async function authenticateMember(
  email: string,
  password: string,
): Promise<{
  accessToken: string;
  expiresIn: number;
  user: AuthenticatedUser;
}> {
  const token: unknown = await postJsonApi<unknown>("/api/v1/auth/login", {
    email,
    password,
  });
  if (!isTokenResponse(token)) {
    throw new BlogApiError("La réponse de connexion de l’API est invalide.");
  }

  const user = await getAuthenticatedUser(token.access_token);

  return {
    accessToken: token.access_token,
    expiresIn: token.expires_in,
    user,
  };
}

export async function getAuthenticatedUser(
  accessToken: string,
): Promise<AuthenticatedUser> {
  const user: unknown = await getJsonApi<unknown>("/api/v1/auth/me", {
    Authorization: `Bearer ${accessToken}`,
  });
  if (!isAuthenticatedUser(user)) {
    throw new BlogApiError("Le profil renvoyé par l’API est invalide.");
  }
  return user;
}

export async function logoutMember(accessToken: string): Promise<void> {
  await postNoContentApi("/api/v1/auth/logout", {
    Authorization: `Bearer ${accessToken}`,
  });
}
