# Esco Mini App

React + TypeScript + Vite + Cloudflare Workers, cf CLI configuration. Work on feat/esco-miniapp; do not modify main.

Read docs/assets/brief.md for visual direction. Use actual tactile-glass-ui on focal navigation and wallet surfaces, opaque surfaces for readable content. Russian copy, no checkout or regulated catalog.

Secrets only in gitignored .dev.vars or Cloudflare Secrets. Never place tokens in source, commands, prompts, reports or logs. Telegram identity must be validated on the Worker; local browser profile is development-only.

Image-only Codex task: modify only the five images named in docs/assets/manifest.json and docs/assets/IMAGE_REPORT.md. Application code belongs to the main implementation task.

Commands: npm run typecheck; npm run build; npm run test:auth; npm run dev; npm run deploy. Cloudflare account is pinned in cloudflare.config.ts. D1 migrations are in migrations/.
