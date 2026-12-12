# Esco Mini App

React + TypeScript + Vite + Cloudflare Workers, cf CLI configuration. Work on feat/esco-miniapp; do not modify main.

Latest visual direction follows the supplied posters: warm paper #f8f3eb, crimson #a10929, lime #c0fa38, black typography. No violet or temporary iPhone/electronics seed content. Native-height app shell, fixed header, floating dark Tactile Glass capsule without a full-width backing plate, one content scroll container, SVG icons. Glass content stays in one block wrapper; static fallback for reduced motion / no WebGL2.

Request fullscreen/expand automatically only on Telegram iOS/Android, never macOS/desktop/web clients.

Admin panel is for ordinary unregulated products only; server-verified admin IDs: 726186585, 784079458. Product edits and photos persist in D1. No checkout or regulated catalog. Do not invent inventory. Do not delete saved administrator records during a visual change.

Secrets only in gitignored .dev.vars or Cloudflare Secrets. Never put tokens in source, commands, prompts, reports or logs. Telegram identity must be validated on the Worker.

Brand references: docs/brand/reference-notes.md; implementation: src/brand.css. Latest supplied posters override historical image briefs and earlier colour directions. Use official ESCOSHOP wordmark, bold headings, red editorial panels, lime marker-loop emphasis and original lime glossy motifs. Keep the compact app layout; do not restore a long landing page.

Image-only Codex task: modify only assigned images and docs/assets/IMAGE_REPORT.md. Application code belongs to the implementation task.

Commands: npm run typecheck; npm run build; npm run test:auth; npm run dev; npm run deploy. Cloudflare account is pinned in cloudflare.config.ts. D1 migrations are in migrations/.
