import { bindings, defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-13-worker",
    entrypoint: "src/index.ts",
    previewUrls: false,
    compatibilityDate: "2026-12-29",
    env: { AI: bindings.ai() },
  },
});
