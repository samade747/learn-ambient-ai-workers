import {defineConfig,bindings} from "cf/config"
export default defineConfig({worker:{name:"ambient-step-10-worker",entrypoint:"src/index.js",compatibilityDate:"2026-12-29",previewUrls:false,env:{AI:bindings.ai(),MAIL:bindings.queue({name:"ambient-step-10-mail"})}}})
