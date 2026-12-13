# Monochrome surfaces — 13 December 2026

Owner requested a full minimalist monochrome redesign from https://pin.it/3sqoaDIuC,
with restrained Tactile Glass UI. The source image depicts a BIORG shop concept:
graphite surfaces, large rounded tiles, white selection, compact category pills.
Its products, branding and purchasing controls are not copied.

`src/monochrome.css` is the final surface layer after the older brand/compact styles.
Neutral surfaces replace the previous warm/crimson/lime UI treatments. Existing
brand tokens/assets remain available, and `HomeOrbit.tsx` / `home-orbit.css` remain
untouched: the owner will replace that scene with an image separately.

## Surface contract

- Light: canvas #f5f5f5, surface #eaeaea, ink #171717, secondary text #666.
- Dark: canvas #101010, surface #1d1d1d, ink #f5f5f5, secondary text #aaa.
- Glass stages: graphite #303030 → #171717, white text, #bcbcbc secondary text.
- Main tiles: 28px corners; grouped controls / search / pills: 24px.
- Existing Inter/system typography, stronger 28px screen headings.
- Active navigation is white with black text, no glow or colored underline.
- Theme follows Telegram, or OS outside Telegram; no manual switch.

Glass uses the existing shared renderer with zero dispersion, lower refraction,
slower and dimmer caustics, and softer press feedback. Membership card retains
the real TactileCreditCard and its custom content. Grouped actions share one hull
per group; catalog rows do not mount additional WebGL surfaces. Static and
reduced-motion fallbacks, native Telegram BackButton and fixed-scale viewport
remain in place. Catalog data, authentication and administrator records are unchanged.

Design is implemented, awaiting owner visual review. Not a deployment record.

## Verification

- TypeScript check, production build and all five authentication tests passed.
- Viewed live glass home/profile at 390×844 in the browser panel.
- Chromium at 360×640: light and dark themes, all four tabs, store, FAQ and
  wallet dialogs, close buttons/Escape, runtime OS theme switching passed.
- Reduced-motion static surfaces checked in both themes; no horizontal page
  overflow or JavaScript page errors in those runs.
- Physical Telegram iOS/Android and persisted admin editing were not exercised.
