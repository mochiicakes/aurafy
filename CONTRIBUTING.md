# Contributing to Aura-fy

Read this first, then `SPECS.md` (what the app must do) and `PLAN.md` (status and decisions).

## What this is

Aura-fy is a mobile-first, single-page web app: nickname, 22 questions, photo, aura portrait, reading, angel number, share image. React 19 + TypeScript + Vite + Tailwind v4 + Motion. Built to one self-contained `dist/index.html`. The only backend is the anonymous counter API in `backend/` (Cloudflare Worker + D1), deployed separately.

## Commands

```bash
npm install
npm run dev          # dev server
npm run typecheck    # tsc --noEmit, must pass with no output
npm run build        # typecheck + single-file build to dist/index.html
python3 walk.py light && python3 walk.py dark   # end-to-end flow, needs Playwright; prints "errors: []" when clean
python3 hit.py       # checks no button is covered by another element at 7 window sizes; prints "covered controls: 0"
npm test             # unit tests (vitest)
python3 scripts/audit.py 3   # text contrast on every screen, slider contrast, focus and dialog checks
```

## Where things are

- All user-facing text: `src/content.json`. Do not hard-code copy in components. Use `{, name}` / `{name}` tokens for the nickname. Run `python3 scripts/export_content.py` after changes to regenerate `aura-content.md`. Follow `docs/WRITING.md`.
- Flow and state: `src/App.tsx` (steps: loading, welcome, name, explain, introNow, map, quiz, introYou, photo, result, details, angel, share, return). Screens: `src/screens/`. Shared `Screen` (moves focus to the heading) and helpers: `src/ui.tsx`. All 16 auras on one page: `#preview` (`src/screens/Preview.tsx`).
- Scoring: `src/lib/score.ts`. Colours: `src/lib/color.ts`. Canvas drawing (portrait with or without photo, share pages, the 8 patterns in `AURA_PATTERNS`): `src/lib/canvas.ts`.
- Background: `src/Background.tsx` using `src/parts/Grainient.tsx` (third-party, keep its licence header, do not restyle it; configure it through props).
- Quiz items come from HAAS and IPIP (see `docs/QUESTIONS-REVIEW.md`). Do not change them.
- Backend is planned only: `docs/BACKEND.md`, `backend/schema.sql`.

## Non-negotiable product rules

These come from the owner. Do not change them without being asked.

1. **Colours are vivid ("Electric") and cover the whole colour wheel.** Saturation stays high (about 84 to 98%, lightness 52 to 64%). Hue is never fixed to one set: the background starts from a random hue each visit and steps around the wheel; aura colours come from the person's mood and personality (`src/lib/color.ts`). Do not go back to a fixed list of palettes.
2. **Background must look like an aura**: soft, blurred, blended patches in motion, never bands, stripes, visible circles or a clear pattern. Dark mode is mostly true black with one glowing band of two neighbouring colours (no mixing of opposite hues: that turns muddy). Switching light/dark fades gradually. Fine grain on top. Colours shift after every stage and question. The layout is random on each visit.
3. **No scrollbars anywhere.** Content may still scroll; the bar is hidden. Layouts must be flexible at any window size, not tuned to one phone.
4. **Brand mark is the 8-point star** (`Glint`, `STAR_PATH`), also shown before the app name in the header. Bullets are 8-point stars. The tab icon is the same star and follows light/dark mode. The loading screen shows only the star.
5. **No generic template UI**: no small uppercase eyebrow labels above headlines, no generic gradient-card dashboards, no emoji icons, no default icon pack look (Lucide/Feather style), no invented decorative elements. Use only the approved elements (serif headline with one italic accent word, tracked sans labels, mono details, hairlines, instant-film frame, angel-number card, frosted panels with a thin white outline).
6. **Plain words.** Short sentences, simple vocabulary. No marketing filler.
7. **Questionnaires must be real, published instruments.** Never invent questions. The aura and angel-number texts are our own writing and the app must say so (see About).
8. **Privacy:** photo and nickname never leave the device. No analytics, no storage of personal data. The only network call is the optional anonymous counter.
9. **Light and dark mode** both supported. Dark mode is black based. The answer slider is one colour throughout (line, ticks, handle outline and handle fill): **the text colour** (dark ink in light mode, cream in dark mode), no outline, a soft low shadow; the star in the handle is a real hole. Checkboxes are hollow with the tick in the text colour.
10. Part names are **The Now** and **Who I am**. There is no "Part 1 / Part 2" wording.

## Coding standards

- TypeScript `strict`. No `any` in new code. No new `@ts-nocheck`.
- Components stay small and typed. Screens live in `src/screens/`; each new screen's heading gets `tabIndex={-1}` so `Screen` can focus it.
- Animate `transform` and `opacity` only. Use the project ease `cubic-bezier(0.23, 1, 0.32, 1)`. UI transitions stay under 300 ms. Never animate from `scale(0)`. Pressable elements get `:active { transform: scale(0.97) }`. Hover effects only behind `@media (hover: hover) and (pointer: fine)`. Respect `prefers-reduced-motion`.
- Accessibility: contrast 4.5:1 for text, touch targets at least 44 px, visible focus, `aria-label` on icon-only controls, labelled inputs, `role="alert"` for errors, dialogs trap Escape.
- Theme through CSS variables (`--bg`, `--ink`, `--muted`, `--line`). No raw hex in components except palette data and canvas drawing.
- Wrap `localStorage` access in try/catch.
- No secrets in the client. The email step must call a server function, never a provider directly.
- Icons come only from `src/parts/Icons.tsx` (Phosphor Icons, light weight). The brand star and the celestial marks are our own SVGs.
- Never put a full-width fixed element over controls. Use `pointer-events-none` on the strip and `pointer-events-auto` on its buttons. Run `python3 hit.py` after layout changes.
- Do not add dependencies for something a few lines of code or an existing dependency does. Prefer proven libraries over hand-rolled code when the job is non-trivial.

## Definition of done

1. `npm run typecheck` and `npm run build` pass.
2. `walk.py light` and `walk.py dark` both end with `errors: []`, and `hit.py` reports `covered controls: 0`.
3. Screenshots of the changed screens were checked at phone size and at a wide, short window.
4. Text contrast on the changed screens is measured, not guessed: `python3 scripts/audit.py`.
5. `npm test` passes.
6. The change notes say plainly what was tested and what was not.

## Keeping status honest

Report what was run, not what is expected. This project has known gaps (email stub, undeployed counter, placeholder contact email, unconfirmed HAAS permission, no real-device testing). Keep `README.md` "Known gaps" and `PLAN.md` accurate when they change.
