import { defineConfig } from "vitest/config";
import { cloudflareTest } from "@cloudflare/vitest-plugin";

import { buildSync } from "esbuild";
import { randomUUID } from "node:crypto";
const keys = { SUNRISE_KEY: randomUUID(), CRESCENT_KEY: randomUUID() };
const bundle = buildSync({
  entryPoints: ["sources/index.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  target: "es2023",
  conditions: ["workerd"],
  external: ["cloudflare:*", "node:*"],
}).outputFiles[0].text;
export default defineConfig({
  plugins: [
    cloudflareTest({
      config: true, // cloudflare.config.ts, as cf reads it
      miniflare: {
        workers: [
          {
            name: "ambient-step-01-sources",
            modules: true,
            script: bundle,
            compatibilityDate: "2026-12-23",
            bindings: keys,
          },
        ],
        serviceBindings: { SOURCES: "ambient-step-01-sources" },
        bindings: {
          ...keys,
          LAB_TEST: "yes",
          MODEL: process.env.MODEL ?? "haiku",
          APPROVAL_SECRET: randomUUID(),
          WEBHOOK_SECRET: randomUUID(),
        },
      },
    }),
  ],
  // answer-key/ holds a solution with its own tests: they are not part of your run.
  test: {
    testTimeout: 30_000,
    exclude: ["**/node_modules/**", "answer-key/**"],
  },
});
