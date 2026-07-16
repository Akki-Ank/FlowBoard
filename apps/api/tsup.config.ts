import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  target: "node20",
  outDir: "dist",
  sourcemap: true,
  clean: true,
  // Bundle the workspace package so the deploy artifact is self-contained;
  // everything else stays external and resolves from node_modules.
  noExternal: ["@flowboard/shared"],
});
