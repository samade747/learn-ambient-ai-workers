import { bindings, defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-02-verifier",
    entrypoint: "index.ts",
    env: { TARGET: bindings.worker({worker: "ambient-step-02-worker"}) },
    compatibilityDate: "2026-12-23",
  },
});
