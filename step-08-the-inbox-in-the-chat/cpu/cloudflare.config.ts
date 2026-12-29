import {defineConfig, bindings, exports} from "cf/config";
const worker = "ambient-step-08-cpu";
export default defineConfig({worker:{
  name:worker, entrypoint:"index.ts", compatibilityDate:"2026-12-29",
  env:{BRIDGE:bindings.durableObject({worker, exportName:"Bridge"})},
  exports:{Bridge:exports.durableObject({storage:"sqlite"})},
}});
