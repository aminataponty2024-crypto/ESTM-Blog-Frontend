import "server-only";
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { AuthenticatedUser } from "./auth-api";
import { BlogApiError } from "./blog-api";

const cookieName = "estm-blog-session";
const cookiePurpose = Buffer.from("estm-blog-session-v1");

type SessionData = {
  accessToken: string;
  expiresAt: number;
  user: AuthenticatedUser;
};

export class SessionConfigurationError extends Error {
  constructor() {
    super("La configuration de la session est absente ou invalide.");
    this.name = "SessionConfigurationError";
  }
}

function getEncryptionKey() {
  const secret = process.env.ESTM_AUTH_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new SessionConfigurationError();
  }

  return createHmac("sha256", secret).update(cookiePurpose).digest();
}

function encryptSession(session: SessionData) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  cipher.setAAD(cookiePurpose);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ]);
  return [
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

function isSessionData(value: unknown): value is SessionData {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const session = value as Partial<SessionData>;
  const user = session.user as Partial<AuthenticatedUser> | undefined;
  return (
    typeof session.accessToken === "string" &&
    session.accessToken.length > 0 &&
    typeof session.expiresAt === "number" &&
    Number.isSafeInteger(session.expiresAt) &&
    typeof user?.id === "number" &&
    Number.isSafeInteger(user.id) &&
    typeof user.email === "string" &&
    typeof user.display_name === "string" &&
    typeof user.role === "string"
  );
}

function decryptSession(value: string): SessionData | null {
  const [encodedIv, encodedTag, encodedData, extra] = value.split(".");
  if (!encodedIv || !encodedTag || !encodedData || extra) {
    return null;
  }

  try {
    const iv = Buffer.from(encodedIv, "base64url");
    const tag = Buffer.from(encodedTag, "base64url");
    if (iv.length !== 12 || tag.length !== 16) {
      return null;
    }

    const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
    decipher.setAAD(cookiePurpose);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encodedData, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    const session: unknown = JSON.parse(decrypted);

    if (!isSessionData(session) || session.expiresAt <= Date.now()) {
      return null;
    }
    return session;
  } catch (error) {
    if (error instanceof SessionConfigurationError) {
      throw error;
    }
    return null;
  }
}

export async function createSession(
  accessToken: string,
  expiresIn: number,
  user: AuthenticatedUser,
) {
  if (!Number.isSafeInteger(expiresIn) || expiresIn <= 0) {
    throw new BlogApiError("La durée de session renvoyée par l’API est invalide.");
  }

  const expiresAt = Date.now() + expiresIn * 1000;
  const session = encryptSession({ accessToken, expiresAt, user });
  const cookieStore = await cookies();
  cookieStore.set(cookieName, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: expiresIn,
    expires: new Date(expiresAt),
  });
}

export async function getSession(): Promise<SessionData | null> {
  const value = (await cookies()).get(cookieName)?.value;
  if (!value) {
    return null;
  }

  return decryptSession(value);
}

export async function deleteSession() {
  (await cookies()).delete(cookieName);
}
