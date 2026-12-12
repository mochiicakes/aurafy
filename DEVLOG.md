# DEVLOG.md: Aura-fy development log

Newest entries are at the bottom. Dates are given only where known; earlier work is grouped by phase in the order it happened. Each entry says what changed, why, and what was or was not verified.

## Phase 1: Concept and research

- Started from the idea of an aura-photo experience (inspired by Aura Obscura; we do not copy its brand). Goal: fun and self-enrichment, with discovery through a short test.
- Decided the result is a combination: a mood quadrant (4) crossed with a personality flavour (4) = 16 auras, plus an angel number and message.
- The owner asked for proven questionnaires rather than invented ones. Research settled on: Russell's circumplex model (1980), the HAAS mood scale (2023), IPIP Extraversion and Intellect items (public domain), and Forer (1949) for why readings feel personal. **No validated instrument exists for auras or angel numbers**; those texts are our own writing, and the app says so.
- Question count went from an early mini-test to 22: 12 mood words and 10 personality statements.
- Stack chosen: React + TypeScript + Vite + Tailwind + Motion, no backend, one inlined HTML file. Fonts self-hosted.

## Phase 2: First prototype and look

- Built the flow: loading, welcome, explainer, ready, mood map, quiz, photo, result, reading, angel, email, share, closing.
- Look taken from the owner's references: serif headlines with one italic word, tracked sans labels, mono details, hairlines, an instant-film frame, an angel-number card. The owner said to ignore the references' gradients and visuals and keep only the typography and framing.
- Fixed early issues: glitching shader background (replaced), cluttered side margins (removed), angel message below the fold (made the card responsive), weak contrast (frosted panels, darker muted text).
- Added the two-part reading ("The Now" and "What makes YOU"), a complete editable content file (`aura-content.md`), and a Sources list.

## Phase 3: Design review and brand

- Ran a motion/interaction review and a UI/UX accessibility review. Applied: press feedback, easing, reduced motion, 44 px targets, labelled inputs.
- Removed numbering, switched to frosted panels with a white outline. Replaced the 4-point sparkle (looked like an AI product mark) with an 8-point star as the brand mark. Added celestial symbols (sun, moon, planet, comet) across screens; the opening screen keeps only the star.
- Slider: the black handle looked off, then became cream, then a real hollow star using an SVG mask so the background shows through; the track was split so no line shows through the hole.
- Aura image: first version looked like thin halos. Rebuilt with a seeded random generator: lopsided heavy and light areas, random colour placement per reading, plumes and dust, a centre fade with no hard edge. The owner reported a visible oval frame; the fade was changed to have no plateau.
- Dark mode added with a toggle; follows the system until tapped; the choice is saved. Dark base set to black at the owner's request.
- Removed small uppercase eyebrow headers.
- Counter ("Aura no.") written as a Cloudflare Worker with a Durable Object so it stores only a number. Not deployed; the app hides the number when no URL is set.
- Chose the name **Aura-fy**. No trademark, domain or handle search was done.
- Scrollbars hidden everywhere; layouts made flexible after the owner's desktop-window screenshots (mood map, angel card).

## Phase 4: Background

- Several attempts, in order: CSS blurred blobs (read as circles), Paper Design shader (owner: "became circles instead of aura"), then React Bits **Grainient**.
- First Grainient setup produced clear bands and a rainbow look; grain too strong; dark mode not black-dominated. Tuned colours, grain and a black-based ramp for dark mode.
- Made it random per visit: two layers with random angle, scale, seed and colour order. The owner still saw a clear pattern (banded).
- Final approach (2026-12-12): strong domain warping (flow 2.5 to 3, small scale), two layers, 22 px blur with a slight scale-up, grain added separately as a generated noise overlay, half-resolution render. Result: soft blended patches with no bands.
- Contrast problem found by measurement: on 10 random loads, only 5 light and 1 dark passed 4.5:1. Added a vertical veil behind the reading area (white 52% in light, black 60% in dark, lighter at the edges). After: 20 of 20 welcome-screen loads at 4.5 or higher.

## Phase 5: Review round (2026-12-12)

Owner feedback, 12 points plus one addition, all handled:

1. Background should be blurred, blended, patchy: see Phase 4.
2. Typography versus background: measured and fixed with the veil. Only the welcome screen has been measured so far.
3. Slider follows the mode: the handle fill is now `var(--bg)` (cream in light, black in dark) with an ink outline. *Interpretation:* the owner wrote that in dark mode the slider should be "the black hue as well, not white".
4. App name moved from the footer to a header (top-left). The centred name inside the quiz was removed because the header now carries it.
5. Bullets: the explainer list now uses the 8-point star (reading bullets already did). The tab icon is the same star and switches colour with the mode.
6. Footer icons: About, Sources, Contact appear when a screen has 260 px or more of spare height. About and Sources open a dialog; Contact is a `mailto:` link.
7. "Part 1 / Part 2" replaced by **The Now** and **Who I am**, shown in the display font above the progress line.
8. A separate intro page was added before each part. The Now intro comes before the mood map.
9. Photo sparkle reduced: dust particles 1300 to 340, smaller and fainter.
10. The two hex codes under the aura name meant nothing to users. Replaced with two colour swatches labelled "Main colour" and "Undertone". Hex codes also removed from the share page.
11. Share: a Light / Dark background choice (defaults to the current mode).
12. Counter moved to the bottom-left.
13. Added: **nickname step** at the start ("What should we call you?"), used through the session and printed on the portrait caption and share pages. It is kept in memory only. It can be skipped.

Clean-up in the same pass: removed unused CSS (`.spot`, `drift`), unused helpers, the unused `AuraBud` component, an obsolete shader test script and the old prototype HTML; made Electric the default build variant (no env var needed); added `typecheck`, `build` (typecheck first) and `preview` scripts.

Added documentation: `README.md`, `CONTRIBUTING.md`, `SPECS.md`, `PLAN.md`, `DEVLOG.md`.

Verification this round: TypeScript passes; production build passes; `walk.py light` and `walk.py dark` end with no errors across the full flow including nickname, both intros, share in light and dark, and a screenshot review of the main screens.
Not verified: real devices, real camera, Web Share sheet, contrast outside the welcome screen, performance of two shaders on mid-range phones, the About/Sources dialogs beyond opening, and dock behaviour at very wide windows.

## Phase 6: Fixes after review (2026-12-12)

Owner feedback and what was done:

- **Icons:** the hand-drawn About/Sources/Contact icons looked like a default pack. Compared icon libraries and chose Phosphor. Installed `@phosphor-icons/react` (light weight) behind `src/parts/Icons.tsx`. Other packs considered: Iconoir, Remix Icon, Tabler (too close to the default look), Hugeicons. Back is now an arrow icon button.
- **Moon button could not be pressed.** Root cause, reproduced on the previous build with a hit test: the footer icon strip was a full-width fixed element above the toggle and swallowed its clicks; separately, the toggle was disabled whenever a screen could scroll. Fixed both. The strip ignores clicks except on its own buttons, and the toggle is always pressable. New `hit.py` checks every control at 7 window sizes (old build: 28 covered controls; new: 0).
- **"Couldn't press Continue" was not reproduced.** Typing with the keyboard and clicking Continue on the nickname screen worked at 374x465 and 390x844, and no overlay covered any button other than the toggle. If it happens again, note which page.
- **After the nickname:** the next page now reads "Hello, [name]. Here's what we'll do:".
- **Slider:** one colour for line, ticks, handle outline and fill: white in light mode, black in dark mode. *Interpretation of the owner's note.* Contrast is low (see `PLAN.md`).
- **Part headers** have more space above them.
- **Colour values removed** from the reading.
- **Palettes were repetitive.** Cause: aura colours came from four fixed quadrant palettes and the background from four fixed sets. Replaced with generated colours: aura colours from the mood circle angle, extraversion and openness; background from a random hue per visit stepped around the wheel. Checked over 5,625 answer combinations: all 12 thirty-degree hue sectors are reached and 729 distinct palettes result. The fixed Electric sets and the `VITE_VARIANT` switch were removed.
- **Checkbox** is hollow with a tick in the text colour.
- **Counter** stays bottom-left. It has no number because it is not deployed, so it now shows "Aura no. ––––" instead of nothing.

## Decisions worth remembering

- Colours are vivid ("Electric" feel) but are no longer limited to one set; they follow the results and cover the whole colour wheel.
- Shader is configured through props only; the vendored file keeps its licence header.
- The aura text and angel numbers are our own writing and are labelled as such.
- Nickname and photo never leave the device.
- Result headings still say "What makes YOU" while the quiz part is "Who I am". The owner named the quiz parts only; the result headings were left unchanged. Decide whether to align them.

## Handoff round
- Rewrote results and writing (`docs/WRITING.md`); added trait bands and one-line word notes; content exported to `aura-content.md` by script.
- Replaced the single aura layout with 8 patterns (`AURA_PATTERNS`); contact sheet in `docs/aura-patterns-sheet.png`.
- Nickname now appears per part, in results, message, ending and images, through `{, name}` / `{name}` tokens.
- Backend: `backend/schema.sql` (tested in SQLite) and `docs/BACKEND.md`.
- Questions checked against sources: `docs/QUESTIONS-REVIEW.md`. HAAS reuse permission not confirmed.
- Checks: build, tsc, hit.py (0), walk.py light and dark (no errors).

## Queue fixes and launch review (2026-12-12)
- **Launch review** written: `docs/LAUNCH-REVIEW.md` (decision: not ready; P0 items listed there).
- **Small text:** header/footer labels 9 px to 12 px; `.label`, `.sec h3` and the dial end labels 11 px to 12 px (letter-spacing reduced slightly to keep widths).
- **Background colour change** no longer re-renders React every frame. The tween writes to a ref that Grainient reads each frame (new optional `colorSource` prop). Grainient now parses hex colours directly instead of drawing each one on a canvas, and only caches non-hex values (the cache used to grow by thousands of entries per screen change). Licence header kept; local changes noted at the top of the file.
- **Dial:** the handle and the glow move with `transform: translateX` instead of `left`.
- **Nickname tokens:** `{name}` and `{, name}` are replaced at every occurrence, not just the first.
- **Test scripts** use paths relative to the repo; `walk.py` writes its test image to `shots/`.
- Verified: typecheck and build pass; `walk.py light` and `dark` show `errors: []`; `hit.py` shows 0 covered controls; background colour still tweens between screens; no overflow at 320 px.
- Not verified: frame rate on a real phone.

## Counter API, production prep (2026-12-12)
- Replaced the Durable Object counter (`counter/`, removed) with `backend/`: a Worker on D1 as planned in `docs/BACKEND.md`. `POST /v1/counter` adds one atomically and returns `{n}`; optional `{auraKey}` also counts per aura type per day (the app does not send it). `GET /v1/health`.
- Safety: exact-origin allowlist (`ALLOWED_ORIGINS`, empty = closed), per-IP rate limit 20/min (IP never stored), body capped at 256 bytes and validated, `no-store`, errors logged without request data.
- Migration `0001_counter.sql` creates only `counters` and `aura_daily`; email tables wait for the email feature.
- Verified locally (`wrangler dev`, local D1): `test/smoke.mjs` all checks pass, including unique numbers under 15 parallel requests and 429 after the limit.
- D1 database `aura-fy` created in the Cloudflare account. Not done: remote migration, subdomain, `ALLOWED_ORIGINS`, deploy, `counterUrl`.
- Deployed 2026-12-12: subdomain `aura-fy`, remote migration applied, Worker live at `https://aura-fy-api.aura-fy.workers.dev`. Checked live: health 200, POST from any site 403 (no allowed origins yet), GET 405, count still 0.

## Launch-review fixes and to-do round (2026-12-12)
- **Flow:** Ready screen merged into Explain (one tap fewer); email step removed until sending exists; photo optional ("Continue without a photo", the card uses a soft base in the person's colours). Photo copy now says the photo does not change the reading.
- **Accessibility:** focus moves to each new screen's heading and to each question's slider; dialogs trap Tab and return focus; mood map announces its position; header labels at full ink with a soft halo; links in ink; muted text slightly stronger; readability veil a little stronger at the top and bottom edges; Sources list in a panel; slider edge strengthened (colours unchanged).
- **Trust:** no "Aura no. ––––" placeholder; Contact hidden while the address is a placeholder; Again clears the nickname; share fallback message says image(s) correctly; page description and Open Graph text.
- **Background:** aura colours are tinted for the current mode at draw time, so toggling light/dark after the photo also blends. Jump check (headless): nothing larger than idle variation.
- **Code:** `App.tsx` split into `src/screens/` and `src/ui.tsx`; `useDark` in `src/lib/`; `canvas.ts` fully typed (no `@ts-nocheck`); `sampleAura()` in `score.ts`.
- **Preview:** `#preview` shows all 16 auras: card, name, tagline, angel number, meaning, message, colours; pattern picker; light/dark.
- **Tests:** `npm test` (vitest, 14 tests: scoring, tie-breaks, reverse items, all 16 auras reachable, colours, tokens). `scripts/audit.py`: contrast on every screen plus focus/dialog/flow checks.
- Verified: typecheck, build, 14 unit tests, `walk.py` light/dark no errors, `hit.py` 0 covered, audit over 5 light + 5 dark loads: 112 text/screen pairs, 1 below target (angel date, dark, 4.29).
- Not verified: real devices, screen readers (only DOM focus checked), real camera.
- Contact email set in `content.json`; the Contact icon now shows.

## Owner design round (2026-12-12)
- Slider: borderless with a soft low shadow, and now the text colour (dark ink in light mode, cream in dark) instead of white/black. Focus ring shows only for keyboard users.
- Header: star logo before "Aura-fy"; label halo softened.
- Back arrow moved to a fixed bottom-left button, mirroring the light/dark button.
- Counter shown on every screen except the quiz ("No. ––––" under 480 px so it clears the icons); About/Sources/Contact icons on every screen except loading, welcome, nickname and how-it-works, hidden only while content continues below.
- Angel screen label is just "Your message" (no name; the message already uses it).
- Photo card: grain lowered (0.22 to 0.09), aura clears more around the middle and sits lighter over the photo.
- Dark mode background rebuilt after reference images: mostly true black, one glowing band of two neighbouring colours; warm colours fade into deep navy instead of brown/olive; grain lighter. Dark veil kept at 0.52 to 0.6 for contrast.
- Light/dark switch now fades (about 1.6 s): veils cross-fade, the second layer fades out to swap its blend mode, page colours transition; instant with reduced motion. Measured: brightness moves smoothly with no jump.
- Verified: audit 4 light + 4 dark loads, 124 pairs, 0 below target (slider included); 14 unit tests; walk light/dark no errors; hit.py 0 covered.

## Content v2 merge (2026-12-12)
- Merged `docs/notion/content-v2.json` into `src/content.json`: nested keys replaced one by one, keys missing from the new file kept (`pal`, newer copy keys), `name` dropped from `auras`, `_` notes dropped. Fixed keys untouched: quiz items and scales, `sources`, `basis`, `counterUrl`, `contactEmail`. Angel numbers unchanged (checked). New `copy.whyHeading` = "Why you got this".
- Wired: `reveal` under the aura name (result); a "Why you got this" panel at the end of the reading with `why`, `colour` and combo lines, followed by the sources under `basisHeading`; `reflect` and `next` as star-bullet lines under the angel message; `share` as the caption on the "Image with a line" share image; all of these also on `#preview`.
- Combos: `comboKey(a)` = mood + outgoing/reserved (e.g. `LN-out`). `comboLines(a)` adds the bridge line if written, `nearTie` only for an exact tie between the top two mood groups (no near-tie threshold exists), and `nearMiddleBoth` when both trait scores are 13 to 17.
- Layout: result and angel cards now scale with screen height so the new lines fit (390x844 fits without scrolling; 375x667 angel screen needs a short scroll).
- Checks: 19 unit tests (5 new for combos and complete aura text), build, `hit.py` 0 covered, `walk.py` light/dark no errors, audit 3+3 loads 0 below target; screenshots of result, reading, angel and share at 375x667 and 390x844, light and dark: no overflow.
- Not checked: `1-notion-brief.md` and `content-v2.template.json` were not in the repo, so the "Never" list and template validation used the prompt's own list, `docs/WRITING.md` and the PR writing rules instead.

## Names, captions and decision lines (2026-12-12)
- Notion round 2 applied selectively: `auraNames` (16 two-word names, accent word in italics), 16 share captions, `resultWords`, share fallback lines. Owner decisions made earlier today were kept (nickname, photo, angel label, headings, About, removed email copy, dynamic colour line).
- 1515 and 2020 meanings rewritten to comfort rather than instruct: "Gentle Company", "Rest and Return".
- `moodLines()`: explains exact ties (and whether the map tap or the fixed order chose), close calls (1 point), mixed moods (all groups within 2 points) and empty ratings. Replaces the generic `nearTie` combo.
- Map line no longer names the old group ("Radiant"); it says "your words point to pleasant and energised feelings".
- Display names come from `auraNames` with a fallback to group + style name; canvas, reading and preview use `first` / `accent`.
- Only `src/content.json` remains as content: `aura-content.md`, the export script, the archive and the merged Notion JSON were removed.
- Checks: 22 unit tests, build, `hit.py` 0, `walk.py` light/dark no errors, audit 2+2 loads 0 below target, preview 16 cards at 1280 and 390 with no overflow.

## Content v5 (2026-12-13)
- Owner content v5 applied as written (`src/content.json`): new screen copy, reworded personality statements and answer scale (axis and reverse scoring unchanged), richer mood, style, colour and decision lines, three new sources (Jung, Iamblichus, Virtue) and new angel numbers for five auras.
- "Burn out" softened in three places to energy and motivation wording (666 why, 1919 reveal, red colour meaning).
- Tab icon: a fixed amber to magenta to violet gradient star, visible on light and dark browser tab bars (it no longer follows the app's light/dark mode).
- Slider hint line spacing tightened for the longer two-line hint.
- Tests: the mood-line test now compares against the text in content.json instead of fixed phrases.
- Checks: 22 unit tests, build, hit.py 0, walk.py light/dark no errors; quiz and result fit at 375x667.

## Accuracy audit and fixes (2026-12-13)
- New `src/lib/reading.ts`: every line of a reading is built in one function used by the screen and the tests. New `src/lib/reading.test.ts`: all 28,561 mood totals x every map tap, all 441 trait-score pairs, and 20,000 simulated people, checked line by line. 35 tests pass.
- Bug fixed: the undertone line showed even when the second group scored 0.
- Reading rules: neutral text (`copy.nowNone`) and no aura "why" or reveal when no feeling was rated; softer mood text (`quads.*.nowSoft`) unless the lead is clear and high; no intensity line for ties; "close" needs the second group to have scored; "mixed" needs at least two groups to have scored.
- Writing (only lines flagged as inaccurate): style and "why" lines now follow the scores ("Your answers lean..."); colour line names what each layer comes from (mood, outgoing, imagination) and colour meanings are symbolism, not mood claims; 222 next step; 333 reworded for a practical style ("Growth in Action"); predictions and promises softened (1111, 555, 222, 777 captions, 1234 and 2020 messages, Uneasy care line); 666 caption no longer near-duplicates 1414; grammar in 1212 and 1919.
- Citations checked: Virtue & Brown (2005) full title and co-author; Jung 1960 English edition (original 1952); Theology of Arithmetic attributed to Iamblichus.
- Counter label fades only while content scrolls under it (it overlapped the angel screen's button in dark mode).
- Checks: build, hit.py 0, walk.py light/dark no errors, audit 3+3 loads 0 below target.

## Layout, glass panels and counter wiring (2026-12-13)
- Screens: the scroll area spans the whole window (the dial glow is no longer clipped at the content edge); the 520 px content column is centred and scaled up on large windows with `--ui-scale` (1 to 1.75, by width and height). The quiz is vertically centred. Slider taps checked at 2576x1366 and 390x844: every stop lands correctly under the scale.
- Panels are liquid glass: rounded 28 px, blurred and colour-boosted backdrop, bright top edge, inner glow, soft shadow; a darker variant in dark mode. Contrast audit 3+3 loads: 0 below target.
- Counter: `counterUrl` set to the deployed API; `ALLOWED_ORIGINS` = https://aura-fy-you.vercel.app (the old aura-fy-phi address is removed). Needs `wrangler deploy` in backend/ to take effect.

## Tester feedback round (2026-12-13)
- Counter on refresh: `GET /v1/counter` (new) reads the count without adding to it; the app shows it on load ("Aura no. 0002"), then the person's own number once they finish. Cards and share images still print only the person's own number. Smoke test covers it. Needs `wrangler deploy` in backend/.
- Reading hierarchy (emil-design-eng review): section subheadings are serif 24 px in full ink (were 12 px muted caps, smaller than the 17 px body); star bullets use a hanging indent.
- "Aha" comparison: "What this entails" opens with a small mood map showing the gut tap (star) and where the 12 words landed overall (dot in the main aura colour), with the tap-vs-words line under it. The map screen now says it is a gut check that will be compared at the end.
- Less repetition: the two score sentences became scales (Reserved to Outgoing, Practical to Imaginative) with the sentence kept for screen readers; "near the middle" shows once; the aura "why" shows only its number meaning (`numberLine`); the colour line is one sentence tying the main colour to where the words landed.
- Tests stub the counter instead of calling the live API. Checks: 35 tests, build, hit.py 0, walk light/dark no errors, audit 3+3 loads 0 below target.

## Share images: framing and QR code (2026-12-13)
- Email stays disabled (no step, no copy); sharing is the phone share sheet with story-sized images.
- Story pages re-laid on one grid (96 px side margin, spacing 48/80/112, content between the platforms' top 250 px and bottom 340 px overlays): one top row (nickname, number, date), title 112 px below it, card, balanced caption, and one bottom band. The top-right planet and the separate bottom-left star and aura-name labels were removed (the name is already on the card).
- Bottom band on all pages: brand mark on the left, "Scan to find yours" with the site address and a QR code on the right (`siteUrl` in content.json, library `qrcode-generator`, MIT). The QR tile keeps a 4-module quiet zone and draws dark-on-light in both themes.
- Description page: panel height fits its content; the star sits inside the panel, level with the name label; the two short descriptions are punctuated as sentences.
- Angel page: smaller card; the message fits 3 to 4 balanced lines above the band (it used to run into the bottom overlay).
- Checks: QR decoded with OpenCV on all 8 exported pages at full size and at 390x693 (20 of 24 including the 540 px size, where OpenCV misses light pages); 35 tests; hit.py 0; walk light/dark no errors.

## Share image rhythm (2026-12-13)
- "Photo with detailing" page: one 64 px gap between title, card, caption and bottom band (card 560 to 520 px); full aura name as the title ("Solar *Prism*"); the side hairlines and sideways text now follow the card's top, bottom and centre; lighter shadow on the QR tile.
- Checks: QR decodes on all 8 exported pages at full and phone size (16/16); 35 tests; hit.py 0; walk light/dark no errors.

## QR code without a tile, in the middle (2026-12-13)
- The QR code sits in the middle of the bottom band, straight on the story with no tile: dark in light mode, white in dark mode. "Scan to find yours" and the address are on the right. Size 200 px with a 4-module clear margin.
- Options compared before choosing (frosted tiles in mode-matched or shared tints, a larger 232 px tile, no tile): a shared light glass with a white dark-mode code measured 2.4:1 and failed in one run, so tinted-glass variants were dropped.
- No tile, checked over two random readings (16 pages): light mode 8/8 scan at full size, about 15:1 contrast; dark mode 8/8 scan at full size as an inverted (white on dark) code, about 3.6:1 contrast. None decode at thumbnail size with OpenCV. Needs a real-phone check, especially dark mode.
- Checks: 35 tests, hit.py 0, walk light/dark no errors. Screenshots of every screen at 390x844 and 1440x900, light and dark, plus share images, regenerated in shots/ (git-ignored).
