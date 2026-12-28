import { bindings, defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "ambient-step-06-sources",
    entrypoint: "index.ts",
    compatibilityDate: "2026-12-28",
    env: { TIMELINE: bindings.queue({ name: "ambient-step-06-timeline" }) },
  },
});
