/**
 * Data lifecycle job: hard-deletes trash older than the retention window and
 * prunes expired/revoked auth tokens. Runs after boot and daily thereafter.
 */
import { LIMITS } from "@flowboard/shared";
import { prisma } from "./prisma";
import { logger } from "./logger";

const RETENTION_MS = LIMITS.trashRetentionDays * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

async function sweep(): Promise<void> {
  const threshold = new Date(Date.now() - RETENTION_MS);
  const [workspaces, boards, files, folders, refreshTokens, authTokens] = await prisma.$transaction([
    prisma.workspace.deleteMany({ where: { deletedAt: { lt: threshold } } }),
    prisma.board.deleteMany({ where: { deletedAt: { lt: threshold } } }),
    prisma.fileAsset.deleteMany({ where: { deletedAt: { lt: threshold } } }),
    prisma.fileFolder.deleteMany({ where: { deletedAt: { lt: threshold } } }),
    prisma.refreshToken.deleteMany({
      where: { OR: [{ expiresAt: { lt: new Date() } }, { revokedAt: { lt: threshold } }] },
    }),
    prisma.authToken.deleteMany({
      where: { OR: [{ expiresAt: { lt: new Date() } }, { usedAt: { not: null } }] },
    }),
  ]);
  const total =
    workspaces.count +
    boards.count +
    files.count +
    folders.count +
    refreshTokens.count +
    authTokens.count;
  if (total > 0) {
    logger.info("Cleanup sweep finished", {
      workspaces: workspaces.count,
      boards: boards.count,
      files: files.count,
      tokens: refreshTokens.count + authTokens.count,
    });
  }
}

export function startCleanupJob(): void {
  const run = (): void => {
    void sweep().catch((error: unknown) =>
      logger.warn("Cleanup sweep failed", {
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  };
  // Delay boot sweep so it never competes with cold-start traffic.
  setTimeout(run, 30_000).unref();
  setInterval(run, DAY_MS).unref();
}
