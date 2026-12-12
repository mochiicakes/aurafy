# Aura-fy

A short, playful self-reflection web app. You pick a nickname, answer 22 questions, add a photo, and get an "aura" reading: a colour portrait, a description in two parts (**The Now** and **Who I am**), an angel number with a message, and a shareable image.

It is for fun and self-reflection. It is **not** a medical or psychological test. The aura colours and angel numbers are our own writing and are not science.

Inspired by the idea of aura photography. It does not copy any existing brand.

## Quick start

Requires Node 20 or newer.

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # TypeScript, no output files
npm run build      # typecheck, then build one self-contained dist/index.html
```

The build produces a single HTML file with fonts, styles and scripts inlined. Open `dist/index.html` directly or host it anywhere static.

## What happens in the app

1. Loading, welcome, **nickname** ("What should we call you?"; can be skipped).
2. "Hello, [name]. Here's what we'll do:" with three steps, then **Start**.
3. **The Now** intro, mood-map tap, 12 mood words.
4. **Who I am** intro, 10 personality statements.
5. Photo (camera or upload, or continue without one; the photo stays on the device and does not change the reading).
6. Aura image, reading, angel number and message.
7. Share image: choose image only, image with a few words, or a 3-page story, on a light or dark background. The nickname is printed on the image.
8. Closing quote.

Email is not in the flow until sending exists (see `docs/BACKEND.md`).

**Preview of all 16 auras:** add `#preview` to the address (for example `dist/index.html#preview`) to see every aura's card, name, angel number, meaning and message on one page.

The question sources are listed in the app (Sources) and in `SPECS.md`.

## Project layout

| Path | What it is |
| --- | --- |
| `src/App.tsx` | Flow and state |
| `src/screens/` | The screens (`Start`, `Quiz`, `Photo`, `Reading`, `Share`) and `Preview` (the `#preview` page) |
| `src/ui.tsx` | Shared `Screen` wrapper (focus, edge fades), button and text helpers |
| `src/Background.tsx` | The moving aura background (two Grainient layers, grain, readability veil) |
| `src/parts/` | `Dial` (answer slider), `MoodMap`, `Glint` (8-point star), `Celestial` (sun, moon, planet, comet, star), `Grainient` (third-party, see licences) |
| `src/lib/score.ts` | Scoring and aura selection |
| `src/lib/canvas.ts` | Canvas drawing for the framed portrait and the share pages |
| `src/content.json` | **All text** shown in the app |
| `aura-content.md` | Readable copy of the text for editing; can lag behind `content.json` |
| `backend/` | API: anonymous reading counter (Cloudflare Worker + D1). Not deployed yet |
| `walk.py` | End-to-end browser test (Playwright) |
| `CONTRIBUTING.md`, `PLAN.md`, `SPECS.md`, `DEVLOG.md` | Contributor rules, plan, specification, history |

## Testing

`walk.py` drives the full flow in headless Chromium at phone size and prints any console or page errors.

```bash
pip install playwright pillow && playwright install chromium
npm run build
python3 walk.py light
python3 walk.py dark
python3 hit.py   # no control may be covered by another element
npm test         # unit tests (scoring, colours, nickname tokens)
python3 scripts/audit.py 3   # contrast on every screen + accessibility checks
```

It writes screenshots to `shots/`. The script needs WebGL2; it launches Chromium with software rendering flags. It does not test real phones, the real camera, or the Web Share sheet.

## Known gaps (read before launch)

- **No email yet.** The email step was removed from the flow until sending is built (`docs/BACKEND.md`).
- **Counter is not deployed.** `counterUrl` is empty, so no number is shown. See `backend/README.md` for deployment.
- **Questionnaire permission.** The 12 mood words are adapted from the HAAS (Roca, Vázquez & Ondé, 2023). Reuse permission on a public site has not been confirmed. Ask the authors before launch. The 10 personality items come from the IPIP, which is public domain.
- **Name and domain not checked.** No trademark, domain or social-handle search has been done for "Aura-fy".
- **The aura is drawn over the photo, not around a cut-out of the person.** There is no subject segmentation.
- **Not tested on real devices.** The background runs two WebGL2 shaders; performance on mid-range phones is unknown.

## Licences and credits

- Background shader: **Grainient** from [React Bits](https://github.com/DavidHDev/react-bits) by David Haz, MIT + Commons Clause. Copied to `src/parts/Grainient.tsx` with its notice kept. The Commons Clause forbids selling the component itself; use inside an application is allowed. Check the terms again if you plan to sell the app.
- Icons: [Phosphor Icons](https://phosphoricons.com) (MIT), light weight.
- Fonts: Instrument Serif, DM Sans, DM Mono (via Fontsource, SIL Open Font Licence).
- Libraries: React, Motion, Tailwind CSS, Vite.

## More docs
`HANDOFF.md` (state and launch checklist), `docs/BACKEND.md`, `docs/QUESTIONS-REVIEW.md`, `docs/WRITING.md`.
