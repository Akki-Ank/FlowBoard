/**
 * Access-token signing/verification and short-lived OAuth state tokens.
 * Refresh tokens are opaque random strings (see lib/tokens.ts) — only the
 * access token is a JWT.
 */
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_TTL_SECONDS, env } from "../config/env";
import { ApiError } from "./errors";

interface AccessPayload {
  sub: string;
}

export function signAccessToken(userId: string): string {
  return jwt.sign({}, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    issuer: "flowboard",
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: "flowboard" });
    if (typeof payload === "string" || !payload.sub) throw new Error("malformed");
    return { sub: payload.sub };
  } catch {
    throw ApiError.unauthorized("Your session has expired — please sign in again");
  }
}

interface OAuthStatePayload {
  redirect: string;
}

/** Stateless CSRF-safe OAuth state parameter (10 minute validity). */
export function signOAuthState(redirect: string): string {
  return jwt.sign({ redirect }, env.JWT_ACCESS_SECRET, { expiresIn: "10m", issuer: "flowboard-oauth" });
}

export function verifyOAuthState(state: string): OAuthStatePayload {
  try {
    const payload = jwt.verify(state, env.JWT_ACCESS_SECRET, { issuer: "flowboard-oauth" });
    if (typeof payload === "string") throw new Error("malformed");
    const redirect = typeof payload.redirect === "string" ? payload.redirect : "/dashboard";
    return { redirect };
  } catch {
    throw ApiError.badRequest("OAuth state is invalid or expired — please try again");
  }
}
