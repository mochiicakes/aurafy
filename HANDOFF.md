# Handoff

Aura-fy: a mobile-first aura reading web app. 22 questions (12 mood words, 10 personality statements), 16 aura types, 8 background patterns, a photo portrait, share images. Everything runs in the browser. Photo and nickname never leave the device.

## Run it

```
npm install
npm run dev        # local
npm run typecheck
npm run build      # writes dist/index.html (single file)
python3 hit.py     # expects: covered controls: 0
python3 walk.py light   # expects: errors: []
python3 walk.py dark
```
The test scripts need Playwright with Chromium. WebGL flags are inside the scripts.

## Where things are

| Path | What |
| --- | --- |
| `src/content.json` | All words: questions, results, messages, UI copy. Name tokens `{, name}` and `{name}` |
| `aura-content.md` | Generated from `content.json` by `scripts/export_content.py`. Do not edit by hand |
| `src/App.tsx`, `src/screens/` | Flow and state; the screens. `#preview` shows all 16 auras |
| `src/Background.tsx`, `src/parts/Grainient.tsx` | Moving aura background (WebGL) |
| `src/lib/score.ts` | Scoring and the 16 aura types |
| `src/lib/color.ts` | Colour from mood and traits (whole colour wheel) |
| `src/lib/canvas.ts` | Portrait and share images; the 8 patterns (`AURA_PATTERNS`) |
| `docs/aura-patterns-sheet.png` | Picture of the 8 patterns, made with `scripts/sheet.*` |
| `docs/WRITING.md` | Writing rules for all copy |
| `docs/QUESTIONS-REVIEW.md` | Question check and open source questions |
| `docs/BACKEND.md`, `backend/schema.sql` | Backend plan and tested schema |
| `backend/` | API Worker (D1): reading counter. Run and deploy steps in `backend/README.md` |
| `README.md`, `CONTRIBUTING.md`, `SPECS.md`, `PLAN.md`, `DEVLOG.md` | Project docs |

## Done and checked (this round)

- Result writing, trait bands, one-line word notes rewritten; the old content is in `docs/archive/`.
- 8 aura patterns; contact sheet viewed: distinct shapes, colours change with the result.
- Nickname shown in: both intro pages, quiz header, result title, reading, message, ending, portrait and share images.
- Backend schema: tested in SQLite (counter, constraints, cascade delete).
- Build passes, `tsc` passes, `hit.py` 0 covered controls, `walk.py` light and dark with no console errors.

## Not done or not verified

| Item | State |
| --- | --- |
| HAAS permission | Not confirmed. Article is CC BY-NC-ND; no stated permission to reuse the scale. Ask the authors before a public or commercial launch |
| 3 IPIP items | "I feel comfortable around people", "I don't mind being the center of attention", "I am not interested in abstract ideas" not checked on ipip.ori.org |
| Email sending | Not built. The step is removed from the flow |
| Counter | Deployed at `https://aura-fy-api.aura-fy.workers.dev`, closed until `ALLOWED_ORIGINS` is set. Shows dashes until `counterUrl` is set |
| Contact email | Set (`contactEmail` in `content.json`); Contact icon shown |
| Real devices | Not tested. Only desktop Chromium at phone sizes |
| Contrast | Measured on every screen (`scripts/audit.py`, 5 light + 5 dark loads): all text and the slider pass |
| Slider | Text colour in both modes, borderless with a soft shadow; passes 3:1 |
| Shader speed | Colour tween per frame may be heavy on old phones. Not profiled |
| Naming | Name "Aura-fy", domain and trademark not checked |
| Section names | Quiz parts are "The Now" and "Who I am"; result headings still say "What makes YOU". Owner to decide |
| Privacy page | Not written |

## Launch checklist

1. Get HAAS reply. Verify the 3 IPIP items.
2. Pick the domain; check the name.
3. Build the backend (order in `docs/BACKEND.md` section 8). Set `counterUrl`.
4. Real contact email; privacy page; consent text.
5. Test on at least one iPhone and one Android phone, in light and dark mode.
6. Measure contrast on every screen. Decide on the slider.
7. Profile the background on a low-end phone; lower `dpr` or drop to one layer if it stutters.
