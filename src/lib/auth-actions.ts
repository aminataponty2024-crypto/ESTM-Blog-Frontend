"use server";

import { redirect } from "next/navigation";
import {
  authenticateMember,
  confirmSignup,
  logoutMember,
  requestSignupCode,
} from "./auth-api";
import { BlogApiError } from "./blog-api";
import type {
  LoginActionState,
  LogoutActionState,
  SignupActionState,
} from "./auth-form-state";
import {
  createSession,
  deleteSession,
  getSession,
  SessionConfigurationError,
} from "./session";

function getStringField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function signupError(error: unknown, confirming: boolean) {
  if (!(error instanceof BlogApiError)) {
    throw error;
  }

  if (error.status === 429) {
    return "Trop de demandes. Veuillez patienter avant de réessayer.";
  }
  if (confirming && error.status === 400) {
    return "Le code est invalide, expiré ou déjà utilisé.";
  }
  if (error.status === 422) {
    return "Vérifiez les informations saisies puis réessayez.";
  }
  return "L’inscription est momentanément indisponible. Réessayez plus tard.";
}

export async function signupAction(
  _previousState: SignupActionState,
  formData: FormData,
): Promise<SignupActionState> {
  const confirming = formData.get("phase") === "confirm";
  const email = getStringField(formData, "email").trim();

  if (!email || email.length > 320) {
    return {
      step: confirming ? "confirm" : "request-code",
      email,
      error: "Saisissez une adresse courriel valide.",
    };
  }

  if (!confirming) {
    try {
      await requestSignupCode(email);
      return {
        step: "confirm",
        email,
        message:
          "Si cette adresse est disponible, un code valable 10 minutes vous sera envoyé.",
      };
    } catch (error) {
      return {
        step: "request-code",
        email,
        error: signupError(error, false),
      };
    }
  }

  const code = getStringField(formData, "code").trim();
  const password = getStringField(formData, "password");
  const displayName = getStringField(formData, "display_name").trim();
  if (
    !code ||
    code.length > 128 ||
    !password ||
    password.length > 1024 ||
    !displayName ||
    displayName.length > 120
  ) {
    return {
      step: "confirm",
      email,
      error: "Vérifiez le code, le mot de passe et le nom affiché.",
    };
  }

  try {
    await confirmSignup({
      email,
      code,
      password,
      display_name: displayName,
    });
    return {
      step: "complete",
      email,
      message: "Votre compte est créé. Vous pouvez maintenant vous connecter.",
    };
  } catch (error) {
    return {
      step: "confirm",
      email,
      error: signupError(error, true),
    };
  }
}

function loginError(error: unknown) {
  if (error instanceof SessionConfigurationError) {
    return "La session n’est pas correctement configurée sur le serveur.";
  }
  if (!(error instanceof BlogApiError)) {
    throw error;
  }

  if (error.status === 401) {
    return "Adresse courriel ou mot de passe incorrect.";
  }
  if (error.status === 422) {
    return "Vérifiez l’adresse courriel et le mot de passe.";
  }
  return "La connexion est momentanément indisponible. Réessayez plus tard.";
}

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = getStringField(formData, "email").trim();
  const password = getStringField(formData, "password");

  if (!email || email.length > 320 || !password || password.length > 1024) {
    return { error: "Saisissez votre adresse courriel et votre mot de passe." };
  }

  try {
    const authenticated = await authenticateMember(email, password);
    await createSession(
      authenticated.accessToken,
      authenticated.expiresIn,
      authenticated.user,
    );
  } catch (error) {
    return { error: loginError(error) };
  }

  redirect("/");
}

export async function logoutAction(
  previousState: LogoutActionState,
  formData: FormData,
): Promise<LogoutActionState> {
  void previousState;
  void formData;
  const session = await getSession();
  if (!session) {
    await deleteSession();
    redirect("/");
  }

  try {
    await logoutMember(session.accessToken);
  } catch (error) {
    if (error instanceof BlogApiError && error.status === 401) {
      await deleteSession();
      redirect("/");
    }
    if (!(error instanceof BlogApiError)) {
      throw error;
    }
    return {
      error: "La déconnexion auprès du service est impossible pour le moment.",
    };
  }

  await deleteSession();
  redirect("/");
}

