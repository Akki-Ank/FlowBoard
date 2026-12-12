/**
 * Express application assembly: security middleware, CORS, parsers, the
 * versioned API router, and centralized error handling.
 */
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { JSON_BODY_LIMIT } from "./config/constants";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { globalLimiter } from "./middleware/rate-limit";
import { apiRouter } from "./routes";
import { prisma } from "./utils/prisma";
import { pingRedis } from "./utils/redis";
import { sendSuccess } from "./utils/response";

export function createApp(): express.Express {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: env.WEB_URL,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    }),
  );
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());
  app.use(globalLimiter);

  app.get("/healthz", (_req, res) => {
    sendSuccess(res, { ok: true, uptime: process.uptime() }, "Healthy");
  });

  app.get("/readyz", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      const redisOk = await pingRedis();
      if (!redisOk) throw new Error("redis unreachable");
      sendSuccess(res, { ok: true }, "Ready");
    } catch (error) {
      const message = error instanceof Error ? error.message : "dependency check failed";
      res.status(503).json({
        success: false,
        data: null,
        message,
        error: { code: "NOT_READY", message },
      });
    }
  });

  app.use("/api/v1", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
