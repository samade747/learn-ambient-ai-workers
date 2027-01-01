import {
  bindings,
  defineContainer,
  defineConfig,
  exports,
  triggers,
} from "cf/config";
const worker = "ambient-step-17-worker";
const paid = process.env.STEP17_CONTAINERS === "enabled";
const computer = defineContainer({
  name: "ambient-step-17-computer",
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
      process.env.STEP17_CRON === "enabled"
        ? [
            triggers.scheduled({ schedule: "0 4 5 * *" }),
            triggers.scheduled({ schedule: "0 3 * * THU" }),
          ]
        : [],
    compatibilityDate: "2027-01-01",
    env: {
      FEED: bindings.worker({ worker: "ambient-step-17-sources" }),
      SUNRISE_V1: bindings.secretsStoreSecret({
        storeId: "48ba841cdfe347c2a82371edbc9dbe5f",
        secretName: "STEP17_SUNRISE_V1",
      }),
      SUNRISE_V2: bindings.secretsStoreSecret({
        storeId: "48ba841cdfe347c2a82371edbc9dbe5f",
        secretName: "STEP17_SUNRISE_V2",
      }),
      CRESCENT_BYOK: bindings.secretsStoreSecret({
        storeId: "48ba841cdfe347c2a82371edbc9dbe5f",
        secretName: "STEP17_CRESCENT_BYOK",
      }),
      AI: bindings.ai(),
      ...(paid
        ? {
            COMPUTER: bindings.durableObject({
              worker,
              exportName: "Computer",
            }),
            FOLDERS: bindings.r2({ name: "ambient-step-17-folders" }),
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
