import {bindings,defineConfig} from 'cf/config';
export default defineConfig({accountId:'1c69f973b0d62a313dee95603b7e1b77',worker:{
  name:'esco-info-bot',entrypoint:'./index.ts',compatibilityDate:'2026-12-08',
  env:{DB:bindings.d1({name:'esco-miniapp-db',id:'f763d48c-7205-44e1-a197-f3d42a19dcba'}),BOT_TOKEN:bindings.secret(),GEMINI_API_KEY:bindings.secret(),GEMINI_MODEL:bindings.secret(),WEBHOOK_SECRET:bindings.secret()},
  workersDev:true,previewUrls:false,
  observability:{enabled:true,redactQueryString:true,logs:{invocationLogs:false},traces:{enabled:false}}
}});
