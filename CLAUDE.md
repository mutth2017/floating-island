# Floating Island (เกาะลอยฟ้า) — Phase 1

A personal self-improvement PWA. The player does real-life quests (Phase 1: reading only, at the Library),
submits light evidence, earns coins, and spends them to upgrade a low-poly 3D floating island.
Owner/designer: Mut. Source of truth for scope and numbers: SPEC.md (Thai).

## Stack (do not change without asking)
- Vite + TypeScript (strict) + three.js, no UI framework unless clearly needed (vanilla TS + small components is fine)
- Storage: IndexedDB (use `idb` package), JSON export/import
- Tests: Vitest. PWA: vite-plugin-pwa
- Fonts: Mitr (headings) + Sarabun (body), Thai UI text; code, identifiers and comments in English
- Target: iPhone 14 Pro Max portrait, 430 x 932 CSS px first; must work in iOS Safari as an installed PWA

## Hard rules
1. All locked numbers live ONLY in `src/config/economy.ts`. Never change a value without asking Mut.
2. Build only Phase 1 scope (see SPEC.md "ไม่ทำในเฟส 1"). If something seems needed outside scope, ask first.
3. No real money, no ads, no loot boxes bought with anything. Rewards come only from completed real-life quests.
4. Missing days never removes coins, levels or items. No punishing streaks.
5. Every stored row has `player_id` (Phase 1 value: "mut"). Buildings and quests are data in `src/data/`, not hardcoded in the engine.
6. `src/engine/` is pure TypeScript: no DOM, no three.js, no IndexedDB, and takes `now: Date` as a parameter (no hidden `new Date()`), so it is fully unit-testable.
7. Day boundary is 04:00 local time. Week is Monday–Sunday (by game day).
8. Never claim something works without running `npm test` and `npm run build`. Report failures honestly.
9. Keep dependencies minimal. Explain any new dependency before adding it.
10. Models are built from primitives in code. Any external asset must be CC0 and listed in CREDITS.md.

## Folder layout
src/config/economy.ts   locked numbers
src/data/               buildings, quests, shop items (data only)
src/engine/             pure game rules + tests (*.test.ts next to the file)
src/storage/            IndexedDB repo + export/import
src/scene/              three.js island, library levels, cat
src/ui/                 screens: island, quests, shop, week, settings
reference/              (optional) economy_sim.py, lowpoly-sample.html from the design phase

## Workflow
- Work one step of SPEC.md "ลำดับการทำ" at a time. Plan first, then implement, then test, then summarise in Thai.
- After each step: `npm test` and `npm run build` must pass; suggest a git commit message.
- When a SPEC detail is ambiguous, pick the reading that is kinder to the player, write it in DECISIONS.md, and tell Mut.
