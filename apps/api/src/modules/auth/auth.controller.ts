/**
 * HTTP layer for auth: cookie handling, redirects, and translating requests
 * into auth.service / oauth.service calls.
 */
import type { CookieOptions, Request, Response } from "express";
import { env, isProd, REFRESH_COOKIE_NAME, REFRESH_TOKEN_TTL_DAYS } from "../../config/env";
import * as authService from "./auth.service";
import * as oauthService from "./oauth.service";
import { ApiError } from "../../lib/errors";
import { callerId } from "../../middleware/auth";

// Web (vercel.app) and API (onrender.com) are cross-site in production,
// so the refresh cookie must be SameSite=None there. Lax elsewhere.
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  domain: env.COOKIE_DOMAIN || undefined,
  path: "/api/v1/auth",
  maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
};

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, cookieOptions);
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, { ...cookieOptions, maxAge: undefined });
}

function requestContext(req: Request): authService.RequestContext {
  return { userAgent: req.headers["user-agent"] ?? null, ip: req.ip ?? null };
}

function refreshCookie(req: Request): string | null {
  const value = (req.cookies as Record<string, string | undefined>)[REFRESH_COOKIE_NAME];
  return value ?? null;
}

// ---------------------------------------------------------------------------
// Credentials
// ---------------------------------------------------------------------------

export async function register(req: Request, res: Response): Promise<void> {
  const tokens = await authService.register(req.body, requestContext(req));
  setRefreshCookie(res, tokens.refreshToken);
  res.status(201).json({ user: tokens.user, accessToken: tokens.accessToken });
}

export async function login(req: Request, res: Response): Promise<void> {
  const tokens = await authService.login(req.body, requestContext(req));
  setRefreshCookie(res, tokens.refreshToken);
  res.json({ user: tokens.user, accessToken: tokens.accessToken });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const raw = refreshCookie(req);
  if (!raw) throw ApiError.unauthorized("No session");
  const tokens = await authService.rotateRefreshToken(raw, requestContext(req));
  setRefreshCookie(res, tokens.refreshToken);
  res.json({ user: tokens.user, accessToken: tokens.accessToken });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const raw = refreshCookie(req);
  if (raw) await authService.revokeRefreshToken(raw);
  clearRefreshCookie(res);
  res.json({ ok: true });
}

// ---------------------------------------------------------------------------
// Email verification & password reset
// ---------------------------------------------------------------------------

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  await authService.verifyEmail(req.body.token);
  res.json({ ok: true });
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  await authService.resendVerification(callerId(req));
  res.json({ ok: true });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  await authService.forgotPassword(req.body.email);
  res.json({ ok: true });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  await authService.resetPassword(req.body.token, req.body.password);
  res.json({ ok: true });
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function listSessions(req: Request, res: Response): Promise<void> {
  const sessions = await authService.listSessions(callerId(req), refreshCookie(req));
  res.json({ sessions });
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  await authService.revokeSession(callerId(req), req.params.sessionId as string);
  res.json({ ok: true });
}

export async function revokeOtherSessions(req: Request, res: Response): Promise<void> {
  await authService.revokeOtherSessions(callerId(req), refreshCookie(req));
  res.json({ ok: true });
}

// ---------------------------------------------------------------------------
// OAuth
// ---------------------------------------------------------------------------

function sanitizedRedirect(req: Request): string {
  const value = req.query.redirect;
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/dashboard";
}

export function googleStart(req: Request, res: Response): void {
  res.redirect(oauthService.googleAuthorizeUrl(sanitizedRedirect(req)));
}

export function githubStart(req: Request, res: Response): void {
  res.redirect(oauthService.githubAuthorizeUrl(sanitizedRedirect(req)));
}

async function oauthCallback(provider: "google" | "github", req: Request, res: Response): Promise<void> {
  const { code, state, error } = req.query;
  if (error || typeof code !== "string" || typeof state !== "string") {
    res.redirect(`${env.WEB_URL}/login?error=oauth_cancelled`);
    return;
  }
  try {
    const { tokens, redirect } = await oauthService.handleOAuthCallback(
      provider,
      code,
      state,
      requestContext(req),
    );
    setRefreshCookie(res, tokens.refreshToken);
    res.redirect(`${env.WEB_URL}/auth/callback?to=${encodeURIComponent(redirect)}`);
  } catch {
    res.redirect(`${env.WEB_URL}/login?error=oauth_failed`);
  }
}

export const googleCallback = (req: Request, res: Response): Promise<void> =>
  oauthCallback("google", req, res);
export const githubCallback = (req: Request, res: Response): Promise<void> =>
  oauthCallback("github", req, res);
