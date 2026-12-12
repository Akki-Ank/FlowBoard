/**
 * Process entrypoint: HTTP server + Socket.IO lifecycle and graceful shutdown.
 */
import http from "node:http";
import { createApp } from "./app";
import { SHUTDOWN_TIMEOUT_MS } from "./config/constants";
import { env } from "./config/env";
import { createGateway } from "./sockets/gateway";
import { startCleanupJob } from "./utils/cleanup";
import { logger } from "./utils/logger";
import { prisma } from "./utils/prisma";
import { closeRedis } from "./utils/redis";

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
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
