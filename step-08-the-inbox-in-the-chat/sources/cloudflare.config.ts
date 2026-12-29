import { bindings, defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-08-sources",
    entrypoint: "index.ts",
    compatibilityDate: "2026-12-29",
    env: { TIMELINE: bindings.queue({ name: "ambient-step-08-timeline" }) },
  },
});
