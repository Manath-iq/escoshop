# Esco Mini App

React + TypeScript + Vite + Cloudflare Workers, cf CLI configuration. Work on feat/esco-miniapp; do not modify main.

Current direction: black and violet, native-height app shell, fixed header and tab bar, one content scroll container, system typography and SVG icons. Latest user request restores an Apple/consumer-electronics reference catalog and restrained Tactile Glass on navigation and wallet only. Keep the glass content in one block wrapper to avoid library flex-layout bugs; use static fallback for reduced motion / no WebGL2. Do not claim the reference products are in stock. No inflated pills, Manrope, green or icy-blue palettes. Russian copy, no checkout or regulated catalog. Historical image briefs describe rejected directions and are not current implementation instructions.

Secrets only in gitignored .dev.vars or Cloudflare Secrets. Never place tokens in source, commands, prompts, reports or logs. Telegram identity must be validated on the Worker; local browser profile is development-only.

Image-only Codex task: modify only the five images named in docs/assets/manifest.json and docs/assets/IMAGE_REPORT.md. Application code belongs to the main implementation task.

Commands: npm run typecheck; npm run build; npm run test:auth; npm run dev; npm run deploy. Cloudflare account is pinned in cloudflare.config.ts. D1 migrations are in migrations/.
