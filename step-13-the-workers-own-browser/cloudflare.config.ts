import { bindings, defineConfig, exports, triggers } from "cf/config";
const worker = "ambient-step-13-worker";
export default defineConfig({
  worker: {
    name: worker,
    entrypoint: "src/index.ts",
    previewUrls: false,
    triggers: [triggers.scheduled({ schedule: "0 3 * * THU" })],
    compatibilityDate: "2026-12-29",
    compatibilityFlags: ["nodejs_compat"],
    env: {
      AI: bindings.ai(),
      BROWSER: bindings.browser(),
      RUNS: bindings.durableObject({ worker, exportName: "Duty" }),
    },
    exports: { Duty: exports.durableObject({ storage: "sqlite" }) },
  },
});
