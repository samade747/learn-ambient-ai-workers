import { bindings, defineConfig, exports } from "cf/config";
const worker = "ambient-step-13-sources";
export default defineConfig({
  worker: {
    name: worker,
    entrypoint: "src/index.ts",
    previewUrls: false,
    compatibilityDate: "2026-12-29",
    env: { PORTAL: bindings.durableObject({ worker, exportName: "Portal" }) },
    exports: { Portal: exports.durableObject({ storage: "sqlite" }) },
  },
});
