/**
 * Singleton Prisma client. tsx watch-mode restarts get a fresh process, so
 * one instance per process suffices.
 */
import { PrismaClient } from "@prisma/client";
import { isProd } from "../config/env";

export const prisma = new PrismaClient({
  log: isProd ? ["error"] : ["warn", "error"],
});
