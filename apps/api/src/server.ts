/**
 * Process entrypoint: HTTP server + Socket.IO lifecycle and graceful shutdown.
 */
import http from "node:http";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { prisma } from "./lib/prisma";
import { closeRedis } from "./lib/redis";
import { startCleanupJob } from "./lib/cleanup";
import { createGateway } from "./sockets/gateway";

const app = createApp();
const server = http.createServer(app);
const io = createGateway(server);

startCleanupJob();

server.listen(env.PORT, () => {
  logger.info(`FlowBoard API listening on :${env.PORT} (${env.NODE_ENV})`);
});

async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received — shutting down gracefully`);
  io.disconnectSockets(true);
  server.close(async () => {
    try {
      await prisma.$disconnect();
      await closeRedis();
      logger.info("Shutdown complete");
      process.exit(0);
    } catch (error) {
      logger.error("Error during shutdown", {
        error: error instanceof Error ? error.message : String(error),
      });
      process.exit(1);
    }
  });
  // Hard exit if connections refuse to drain.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
