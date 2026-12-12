# Esco Mini App

React + TypeScript + Vite + Cloudflare Workers, cf CLI configuration. Work on feat/esco-miniapp; do not modify main.

Current direction: true black surfaces, violet only as a small accent/glow, native-height app shell, fixed header, floating Tactile Glass capsule with no full-width backing plate, one content scroll container, system typography and SVG icons. Tactile Glass on navigation, store summary and wallet. Keep glass content in one block wrapper; static fallback for reduced motion / no WebGL2. User explicitly requested the admin panel for iPhones and ordinary electronics only; server-verified admin IDs are 726186585 and 784079458. Catalog edits and photos persist in D1; see docs/catalog-admin.md. No checkout or regulated catalog. Historical image briefs describe rejected directions and are not current implementation instructions.

Secrets only in gitignored .dev.vars or Cloudflare Secrets. Never place tokens in source, commands, prompts, reports or logs. Telegram identity must be validated on the Worker; local browser profile is development-only.

Channel-derived brand language is documented in docs/brand/reference-notes.md and implemented in src/brand.css: official ESCOSHOP wordmark, dense bold typography, marker-loop emphasis, small violet-adapted glossy motifs from the owner's emoji set. Keep the compact app layout and real SVG navigation icons. Do not turn the home screen into a long landing page.

Image-only Codex task: modify only the five images named in docs/assets/manifest.json and docs/assets/IMAGE_REPORT.md. Application code belongs to the main implementation task.

Commands: npm run typecheck; npm run build; npm run test:auth; npm run dev; npm run deploy. Cloudflare account is pinned in cloudflare.config.ts. D1 migrations are in migrations/.
