import { bindings, defineConfig, exports } from "cf/config";
const worker = "ambient-step-19-sources";
export default defineConfig({
  worker: {
    name: worker,
    entrypoint: "src/index.ts",
    previewUrls: false,
    compatibilityDate: "2027-01-01",
    env: { PORTAL: bindings.durableObject({ worker, exportName: "Portal" }) },
    exports: { Portal: exports.durableObject({ storage: "sqlite" }) },
  },
});
