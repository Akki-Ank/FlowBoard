/**
 * HTTP controller for authentication: cookies, OAuth redirects, and sessions.
 */
import type { CookieOptions, Request, Response } from "express";
import { REFRESH_COOKIE_NAME, REFRESH_TOKEN_TTL_DAYS } from "../config/constants";
import { env, isProd } from "../config/env";
import { callerId } from "../middleware/auth";
import * as authService from "../services/auth/auth.service";
import * as oauthService from "../services/auth/oauth.service";
import { ApiError } from "../utils/errors";
import { sendSuccess } from "../utils/response";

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

export async function register(req: Request, res: Response): Promise<void> {
  const tokens = await authService.register(req.body, requestContext(req));
  setRefreshCookie(res, tokens.refreshToken);
  sendSuccess(res, { user: tokens.user, accessToken: tokens.accessToken }, "Registered", 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const tokens = await authService.login(req.body, requestContext(req));
  setRefreshCookie(res, tokens.refreshToken);
  sendSuccess(res, { user: tokens.user, accessToken: tokens.accessToken }, "Signed in");
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const raw = refreshCookie(req);
  if (!raw) throw ApiError.unauthorized("No session");
  const tokens = await authService.rotateRefreshToken(raw, requestContext(req));
  setRefreshCookie(res, tokens.refreshToken);
  sendSuccess(res, { user: tokens.user, accessToken: tokens.accessToken }, "Session refreshed");
}

export async function logout(req: Request, res: Response): Promise<void> {
  const raw = refreshCookie(req);
  if (raw) await authService.revokeRefreshToken(raw);
  clearRefreshCookie(res);
  sendSuccess(res, { ok: true }, "Signed out");
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  await authService.verifyEmail(req.body.token);
  sendSuccess(res, { ok: true }, "Email verified");
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  await authService.resendVerification(callerId(req));
  sendSuccess(res, { ok: true }, "Verification email sent");
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  await authService.forgotPassword(req.body.email);
  sendSuccess(res, { ok: true }, "If an account exists, a reset email was sent");
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  await authService.resetPassword(req.body.token, req.body.password);
  sendSuccess(res, { ok: true }, "Password reset");
}

export async function listSessions(req: Request, res: Response): Promise<void> {
  const sessions = await authService.listSessions(callerId(req), refreshCookie(req));
  sendSuccess(res, { sessions });
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  await authService.revokeSession(callerId(req), req.params.sessionId as string);
  sendSuccess(res, { ok: true }, "Session revoked");
}

export async function revokeOtherSessions(req: Request, res: Response): Promise<void> {
  await authService.revokeOtherSessions(callerId(req), refreshCookie(req));
  sendSuccess(res, { ok: true }, "Other sessions revoked");
}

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

async function oauthCallback(
  provider: "google" | "github",
  req: Request,
  res: Response,
): Promise<void> {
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
