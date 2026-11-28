# STRATA design reference (read-only)

Copied on 28 Nov 2026 from Bink's STRATA app (`Binayak-Sahu/Mining-2024`), at Bink's request, so FOUNDRY can reuse its look and sounds.

- `globals.css`: STRATA's "Tactile Engineering Studio" design system (Tailwind v4 + CSS variables): Crisp Daylight / Underground Shift Mode themes, `.card`, `.btn-3d` + tones, `.tile-3d`, verdict strips, type sizes.
- `sfx.ts`: STRATA's Web Audio sound palette (tick, tap, correct, wrong, unlock, fanfare).

FOUNDRY does **not** use Tailwind. Port the values (colours, shadows, radii, sizes, transitions) into FOUNDRY's CSS variables and plain CSS as DESIGN.md §0 describes. Never import these files directly; never edit them.
