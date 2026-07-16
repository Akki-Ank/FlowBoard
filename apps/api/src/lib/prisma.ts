/**
 * Singleton Prisma client. tsx watch-mode restarts get a fresh process, so
 * no global caching gymnastics are needed here — one instance per process.
 */
import { PrismaClient } from "@prisma/client";
import { isProd } from "../config/env";

export const prisma = new PrismaClient({
  log: isProd ? ["error"] : ["warn", "error"],
});
