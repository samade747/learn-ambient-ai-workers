import { defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-02-verifier",
    entrypoint: "index.ts",
    compatibilityDate: "2026-12-23",
  },
});
