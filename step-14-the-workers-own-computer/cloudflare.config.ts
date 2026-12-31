import {
  bindings,
  defineContainer,
  defineConfig,
  exports,
  triggers,
} from "cf/config";
const worker = "ambient-step-14-worker";
const paid = process.env.STEP14_CONTAINERS === "enabled";
const computer = defineContainer({
  name: "ambient-step-14-computer",
  schedulingPolicy: "durable-object",
  images: { base: { dockerfile: "./Dockerfile" } },
});
export default defineConfig({
  ...(paid ? { containers: [computer] } : {}),
  worker: {
    name: worker,
    entrypoint: "src/index.ts",
    previewUrls: false,
    triggers: [
      triggers.scheduled({ schedule: "0 4 5 * *" }),
      triggers.scheduled({ schedule: "0 3 * * THU" }),
    ],
    compatibilityDate: "2026-12-29",
    env: {
      AI: bindings.ai(),
      ...(paid
        ? {
            COMPUTER: bindings.durableObject({
              worker,
              exportName: "Computer",
            }),
            FOLDERS: bindings.r2({ name: "ambient-step-14-folders" }),
          }
        : {}),
      BROWSER: bindings.browser(),
      RUNS: bindings.durableObject({ worker, exportName: "Duty" }),
    },
    exports: {
      ...(paid
        ? {
            Computer: exports.durableObject({
              storage: "sqlite",
              container: computer,
            }),
          }
        : {}),
      Duty: exports.durableObject({ storage: "sqlite" }),
    },
  },
});
