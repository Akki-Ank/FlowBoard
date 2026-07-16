/**
 * OAuth authorization-code flows for Google and GitHub. The API owns the
 * whole exchange; the browser only ever sees redirects and the refresh
 * cookie. CSRF safety comes from the signed `state` parameter.
 */
import { env, features } from "../../config/env";
import { ApiError } from "../../lib/errors";
import { signOAuthState, verifyOAuthState } from "../../lib/jwt";
import { upsertOAuthUser, type IssuedTokens, type RequestContext } from "./auth.service";

export interface OAuthProfile {
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

const callbackUrl = (provider: "google" | "github"): string =>
  `${env.API_URL}/api/v1/auth/${provider}/callback`;

// ---------------------------------------------------------------------------
// Authorize URLs
// ---------------------------------------------------------------------------

export function googleAuthorizeUrl(redirect: string): string {
  if (!features.googleOAuth) throw ApiError.notFound("Google sign-in is not configured");
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID as string,
    redirect_uri: callbackUrl("google"),
    response_type: "code",
    scope: "openid email profile",
    state: signOAuthState(redirect),
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function githubAuthorizeUrl(redirect: string): string {
  if (!features.githubOAuth) throw ApiError.notFound("GitHub sign-in is not configured");
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID as string,
    redirect_uri: callbackUrl("github"),
    scope: "read:user user:email",
    state: signOAuthState(redirect),
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Code exchange + profile fetch
// ---------------------------------------------------------------------------

async function fetchJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw ApiError.badRequest(`OAuth provider request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

async function googleProfile(code: string): Promise<OAuthProfile> {
  const token = await fetchJson<{ access_token?: string }>("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID as string,
      client_secret: env.GOOGLE_CLIENT_SECRET as string,
      redirect_uri: callbackUrl("google"),
      grant_type: "authorization_code",
    }),
  });
  if (!token.access_token) throw ApiError.badRequest("Google did not return an access token");

  const info = await fetchJson<{ sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string }>(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    { headers: { Authorization: `Bearer ${token.access_token}` } },
  );
  if (!info.email || info.email_verified === false) {
    throw ApiError.badRequest("Your Google account has no verified email");
  }
  return {
    providerAccountId: info.sub,
    email: info.email.toLowerCase(),
    name: info.name ?? info.email.split("@")[0] ?? "Google user",
    avatarUrl: info.picture ?? null,
  };
}

async function githubProfile(code: string): Promise<OAuthProfile> {
  const token = await fetchJson<{ access_token?: string }>("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      code,
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      redirect_uri: callbackUrl("github"),
    }),
  });
  if (!token.access_token) throw ApiError.badRequest("GitHub did not return an access token");

  const headers = {
    Authorization: `Bearer ${token.access_token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "flowboard-api",
  };
  const user = await fetchJson<{ id: number; login: string; name: string | null; avatar_url: string | null; email: string | null }>(
    "https://api.github.com/user",
    { headers },
  );

  let email = user.email;
  if (!email) {
    const emails = await fetchJson<{ email: string; primary: boolean; verified: boolean }[]>(
      "https://api.github.com/user/emails",
      { headers },
    );
    email = emails.find((entry) => entry.primary && entry.verified)?.email
      ?? emails.find((entry) => entry.verified)?.email
      ?? null;
  }
  if (!email) throw ApiError.badRequest("Your GitHub account has no verified email");

  return {
    providerAccountId: String(user.id),
    email: email.toLowerCase(),
    name: user.name ?? user.login,
    avatarUrl: user.avatar_url,
  };
}

// ---------------------------------------------------------------------------
// Callback handling
// ---------------------------------------------------------------------------

export async function handleOAuthCallback(
  provider: "google" | "github",
  code: string,
  state: string,
  ctx: RequestContext,
): Promise<{ tokens: IssuedTokens; redirect: string }> {
  const { redirect } = verifyOAuthState(state);
  const profile = provider === "google" ? await googleProfile(code) : await githubProfile(code);
  const tokens = await upsertOAuthUser(provider === "google" ? "GOOGLE" : "GITHUB", profile, ctx);
  // Only ever redirect within our own web app.
  const safeRedirect = redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/dashboard";
  return { tokens, redirect: safeRedirect };
}
