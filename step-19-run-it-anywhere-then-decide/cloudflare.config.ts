import {
  bindings,
  defineContainer,
  defineConfig,
  exports,
  triggers,
} from "cf/config";
const worker =
  process.env.STEP19_REPLICA === "yes"
    ? "ambient-step-19-replica"
    : "ambient-step-19-worker";
const paid = process.env.STEP19_CONTAINERS === "enabled";
const computer = defineContainer({
  name: "ambient-step-19-computer",
  schedulingPolicy: "durable-object",
  images: { base: { dockerfile: "./Dockerfile" } },
});
export default defineConfig({
  ...(paid ? { containers: [computer] } : {}),
  worker: {
    name: worker,
    entrypoint: "src/index.ts",
    previewUrls: false,
    triggers:
      process.env.STEP19_CRON === "enabled"
        ? [
            triggers.scheduled({ schedule: "0 4 5 * *" }),
            triggers.scheduled({ schedule: "0 3 * * THU" }),
          ]
        : [],
    compatibilityDate: "2027-01-01",
    env: {
      FEED: bindings.worker({ worker: "ambient-step-19-sources" }),
      SUNRISE_V1: bindings.secretsStoreSecret({
        storeId: process.env.STEP19_STORE || "48ba841cdfe347c2a82371edbc9dbe5f",
        secretName: "STEP19_SUNRISE_V1",
      }),
      SUNRISE_V2: bindings.secretsStoreSecret({
        storeId: process.env.STEP19_STORE || "48ba841cdfe347c2a82371edbc9dbe5f",
        secretName: "STEP19_SUNRISE_V2",
      }),
      CRESCENT_BYOK: bindings.secretsStoreSecret({
        storeId: process.env.STEP19_STORE || "48ba841cdfe347c2a82371edbc9dbe5f",
        secretName: "STEP19_CRESCENT_BYOK",
      }),
      AI: bindings.ai(),
      ...(paid
        ? {
            COMPUTER: bindings.durableObject({
              worker,
              exportName: "Computer",
            }),
            FOLDERS: bindings.r2({ name: "ambient-step-19-folders" }),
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
