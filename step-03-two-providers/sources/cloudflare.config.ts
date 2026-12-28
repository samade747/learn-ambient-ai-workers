import { defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-03-sources",
    entrypoint: "index.ts",
    compatibilityDate: "2026-12-27",
  },
});
