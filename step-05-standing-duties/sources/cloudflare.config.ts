import { defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-05-sources",
    entrypoint: "index.ts",
    compatibilityDate: "2026-12-28",
  },
});
