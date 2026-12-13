# Esco Mini App

React + TypeScript + Vite + Cloudflare Workers, cf CLI configuration. Work on feat/esco-miniapp; do not modify main.

Latest visual direction follows the supplied posters: warm paper #f8f3eb, crimson #a10929, lime #c0fa38, black typography. No violet or temporary iPhone/electronics seed content. Native-height app shell, fixed header, floating dark Tactile Glass capsule without a full-width backing plate, one content scroll container, SVG icons. Glass content stays in one block wrapper; static fallback for reduced motion / no WebGL2.

Request fullscreen/expand automatically only on Telegram iOS/Android, never macOS/desktop/web clients.

Navigation back belongs to Telegram BackButton only: no custom back arrows in header/editor. One subscription via useTelegramBack; close the innermost sheet/confirmation/editor first, then route history, hide on home. Keep explicit form cancel and dialog close actions. See docs/native-back.md.

Owner explicitly requires fixed-scale Mini App: viewport minimum/maximum scale 1, no pinch/double-tap magnification, WebKit gesture and trackpad pinch guards in src/viewport.ts. Preserve single-finger panning, native text input, keyboard accessibility, and card interaction. Inputs remain at least 16px to prevent iOS focus magnification. Do not replace this with touch-action:none on the whole app.

Appearance follows Telegram colorScheme/themeChanged, or OS prefers-color-scheme outside Telegram. No manual theme switch. Red/lime brand accents remain stable. The profile card uses real TactileCreditCard with custom membership content, never fake bank credentials; press feedback stays on-card, explanation uses the separate info button. See docs/bonus-card-and-themes.md.

Admin panel is for ordinary unregulated products only; server-verified admin IDs: 726186585, 784079458. Product edits and photos persist in D1. No checkout or regulated catalog. Do not invent inventory. Do not delete saved administrator records during a visual change.

Secrets only in gitignored .dev.vars or Cloudflare Secrets. Never put tokens in source, commands, prompts, reports or logs. Telegram identity must be validated on the Worker.

Brand references: docs/brand/reference-notes.md; implementation: src/brand.css. Latest supplied posters override historical image briefs and earlier colour directions. Use official ESCOSHOP wordmark, bold headings, red editorial panels, lime marker-loop emphasis and original lime glossy motifs. Keep the compact app layout; do not restore a long landing page.

Latest polish request removes the promotional hero, slogans, decorative counters and repeated microcopy. Use compact glass action tiles consistent with the navbar. Main/profile/assistant should fit ordinary phone viewports, with FAQ answers in sheets. Never clip long catalogs/forms or enlarged accessibility text; those retain one internal scroller. Current compact overrides: src/app-polish.css, rationale docs/compact-screens.md.

Latest home request adds the reference-inspired clipped 3D orbit (src/HomeOrbit.tsx), using only Esco motifs. Hours/about rows are removed from home; retain them in store/profile. No foreign reference video in the shipped app. Orbit pauses offscreen/background and has reduced-motion and manual pause support. Keep the primary action buttons still and reachable.

Image-only Codex task: modify only assigned images and docs/assets/IMAGE_REPORT.md. Application code belongs to the implementation task.

Commands: npm run typecheck; npm run build; npm run test:auth; npm run dev; npm run deploy. Cloudflare account is pinned in cloudflare.config.ts. D1 migrations are in migrations/.
