import { bindings, defineConfig } from 'cf/config';
export default defineConfig({accountId:'1c69f973b0d62a313dee95603b7e1b77',worker: {
  name: 'esco-miniapp', entrypoint: './worker/index.ts', compatibilityDate: '2026-12-08',
  assets: {notFoundHandling:'single-page-application',runWorkerFirst:['/api/*']},
  env: {DB: bindings.d1({name:'esco-miniapp-db',id:'f763d48c-7205-44e1-a197-f3d42a19dcba'}), BOT_TOKEN:bindings.secret(), ASSETS:bindings.assets()},
  observability:{enabled:true,redactQueryString:true,traces:{enabled:true,headSamplingRate:0.1}},
  workersDev:true
}});
