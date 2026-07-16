/**
 * Zero-install local Postgres for development machines without one.
 * Boots an embedded server on :5432 with a `flowboard` database matching
 * the defaults in .env.example. Run: `pnpm --filter @flowboard/api db:local`
 */
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import fs from "node:fs";

const dataDir = path.resolve(import.meta.dirname, "..", ".pgdata");
const firstRun = !fs.existsSync(dataDir);

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port: 5432,
  persistent: true,
  // Force UTF-8 — Windows initdb otherwise picks WIN1252, which rejects emoji.
  initdbFlags: ["--encoding=UTF8", "--no-locale"],
});

async function main(): Promise<void> {
  if (firstRun) {
    console.log("Initialising embedded Postgres cluster…");
    await pg.initialise();
  }
  await pg.start();
  if (firstRun) {
    await pg.createDatabase("flowboard");
  }
  console.log("✔ Postgres running on postgresql://postgres:postgres@localhost:5432/flowboard");
  console.log("  Press Ctrl+C to stop.");

  const stop = async (): Promise<void> => {
    console.log("\nStopping Postgres…");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", () => void stop());
  process.on("SIGTERM", () => void stop());
}

main().catch((error) => {
  console.error("Failed to start embedded Postgres:", error);
  process.exit(1);
});
