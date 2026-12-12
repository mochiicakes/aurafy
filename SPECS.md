# SPECS.md: Aura-fy specification

Status of each item is in `PLAN.md`. Rules marked **Owner** come directly from the product owner.

## 1. Purpose

A short, entertaining self-reflection experience. Not a diagnostic tool. The app must say so (About sheet and explainer note).

## 2. User flow

| # | Screen | Behaviour |
| --- | --- | --- |
| 1 | Loading | Shows only the 8-point star and the app name, about 1.7 s |
| 2 | Welcome | Title with one italic word, one line of text, **Begin** |
| 3 | Nickname | "What should we call you?". Max 18 characters. **Continue** is disabled while empty. **Skip** continues without a name. The nickname is kept in memory only |
| 4 | Explainer | "Hello, [name]. Here's what we'll do:" ("Hello." if no nickname), three steps with star bullets, "Find a quiet minute. There are no wrong answers.", note that this is for fun and not a test, then **Start**. (The separate Ready screen was merged in here.) |
| 6 | The Now intro | Separate page: 12 mood words, answer for this moment |
| 7 | Mood map | One tap on a 2-axis map (pleasant/unpleasant by energised/calm). Used as a tie-breaker and shown in the reading |
| 8 | Mood words | 12 questions, 5-stop glow dial each |
| 9 | Who I am intro | Separate page: 10 statements, answer for most days |
| 10 | Personality | 10 questions, same dial |
| 11 | Photo | Camera or upload, or **Continue without a photo** (the card then uses a soft base in the person's colours). The photo does not change the reading. Stays on the device |
| 12 | Aura result | Framed portrait with the aura drawn over it, name of the aura, "Name's aura" |
| 13 | Reading | Two frosted panels: **The Now** and **Who I am**, with "what can help" and "what to watch" |
| 14 | Angel number | Card with number, meaning and a message |
| 16 | Share | Three formats (image, image with a few words, 3-page story) and a **Light / Dark** background choice. Share sheet or download |
| 17 | Closing | A "come back" quote, **Again** restarts, Sources list |

Rules: linear flow, minimal buttons, **Back** only inside the quiz. The nickname appears in: ready text, both intro pages, photo title, result line, reading heading, angel label, closing text, and is **printed on the portrait caption and on share pages**. With no nickname, wording falls back to "your".

## 3. Instruments and scoring

All question text is in `src/content.json`.

**Mood (The Now).** 12 words, 3 per quadrant of the valence-arousal circumplex (Russell, 1980). Quadrants: HP (high energy, pleasant) "Radiant", HN "Blazing", LP "Serene", LN "Veiled". Word set adapted from the Hedonic and Arousal Affect Scale (Roca, Vázquez & Ondé, 2023). Each word is rated 0 to 4 (Not at all, Slightly, Moderately, Very, Extremely). Quadrant score = sum of its 3 words (0 to 12).

**Personality (Who I am).** 10 items from the International Personality Item Pool (Goldberg et al., 2006): 5 Extraversion (E) and 5 Intellect/Imagination (O), 4 reverse-scored. Each item 1 to 5 after reversing. Sum per axis 5 to 25. `> 15` is "out" (E) or "img" (O); otherwise "in" or "gnd".

**Aura selection.** Primary quadrant = highest quadrant score; ties are broken by the mood-map quadrant, then by the order HP, LP, HN, LN. Secondary quadrant = second highest (the "undertone"). Flavour = E and O result: Spark (out + img), Hearth (out + gnd), Moon (in + img), Root (in + gnd). 4 quadrants x 4 flavours = **16 auras**, each with its own angel number and message.
Intensity label: primary score 9 or more = high, 5 to 8 = mid, below 5 = low. Image intensity = 0.5 + 0.5 x (primary score / 12).

**Honesty requirement.** No validated instrument exists for auras or angel numbers. Those texts are our own writing and the app says so. The "Where this comes from" lines in the reading must describe this accurately. Forer (1949) is cited as the reason readings are written to be specific to the answers.

## 4. Visual design

**Typography:** Instrument Serif (headlines, large numerals, italic accent word), DM Sans (body), DM Mono (small details). Body text 17 px base. Minimum 12 px, including header/footer labels and section labels. Background: random base hue per visit, then a golden-angle (137.5 degrees) hue step per screen, four colours per screen (`stepPalette`). Aura image, angel card and share pages: colours come from the person's results (`auraColours`): the mood circle angle sets the main hue (amber for energised and pleasant, rose for energised and unpleasant, indigo for calm and unpleasant, teal for calm and pleasant, blending continuously in between); extraversion shifts the second set; openness shifts the accent. Light mode ink `#1b2a22`; dark mode black base, cream ink `#eceadf`. Tokens: `--bg`, `--ink`, `--muted`, `--line`.

**Background (Owner):**
- Aura-like: blurred, blended, patchy; no bands or visible shapes; fine film grain.
- Constantly, slowly moving.
- Colours change after every stage and every question.
- The layout is random per visit (two layers with random angle, scale, seed and colour order).
- A soft veil behind the reading area keeps text readable (see section 8).
- Dark mode keeps black in the base.

**Header and footer labels:** star and app name top-left, date top-right, reading counter bottom-left (hidden if no number), light/dark toggle bottom-right. Labels fade while content scrolls under or over them.

**Back:** an arrow icon button (44 px, `aria-label` "Back") fixed in the bottom-left corner during the quiz, mirroring the light/dark button on the right; hidden on the first question.

**Icons:** Phosphor Icons, light weight, through `src/parts/Icons.tsx`. The footer strip never intercepts clicks; only its buttons do.

**Checkbox:** hollow square, tick drawn in the text colour.

**Reading counter:** bottom-left on every screen except the quiz (where Back takes that corner). "Aura no. 0042" ("No. 0042" under 480 px wide); dashes until the counter service answers.

**Footer icons (About, Sources, Contact):** centred at the bottom on every screen except loading, welcome, nickname and how-it-works; hidden only while more content sits below the screen edge. About and Sources open a dialog (focus moves in, Tab stays inside, Escape closes, focus returns to the icon). Contact is a `mailto:` link, shown only when `contactEmail` is a real address.

**Focus:** each new screen moves focus to its heading; each new question moves focus to its slider, whose label includes the question.

**Answer slider:** 5 stops; orb handle 52 px; line, ticks, handle outline and handle fill are one colour, **the text colour** (dark ink in light mode, cream in dark mode), with no outline and a soft low shadow; the 8-point star is a real hole (background shows through); the track stops at the handle's edges; a coloured glow behind it grows with the answer. Drag or tap; keyboard arrows and Enter. The focus ring shows only for keyboard users.

**Quiz header:** the part name (The Now / Who I am) in the display font with generous space above it, a thin progress line, no counter text on screen (a screen-reader-only "Question N of 22").

**Panels:** square corners, 1.5 px white outline, 48% background-colour fill, no blur.

**Bullets:** 8-point star everywhere.

**Aura image:** natural, dispersed, heavy and light areas, a random colour placement per reading, vivid, no visible oval frame. Dust sparkle kept light (about 340 particles).

**Share images:** 1080 x 1920 pages. Light or dark background chosen by the user. Nickname, counter number (if any), aura name, date, app name. No hex colour codes.

**No colour values** (hex codes or swatches) are shown in the reading or on share images.

## 5. Behaviour and platform

- Mobile first, fully flexible from small phones to wide desktop windows. No fixed-size layouts.
- No visible scrollbars.
- Light or dark follows the system until the toggle is used; the choice is saved in `localStorage` (try/catch).
- The tab icon is the 8-point star in ink colour of the current mode.
- Reduced motion: shader speed 0, colour changes instant, 1 ms transitions.

## 6. Privacy and security

- Photo, answers and nickname are processed in the browser and are not sent anywhere.
- The only optional network call is the counter: one anonymous POST, no body, response is a number.
- Email step: validation and consent are in the client; sending must be done by a server function. No provider key in the client.
- The counter stores only a running number. The visitor's IP is used in memory as the rate-limit key and is never stored. Details in `backend/README.md`.

## 7. Content rules

- Plain, short sentences. No generic AI phrasing.
- No small uppercase eyebrow headers above headlines.
- Every claim about where the content comes from must match the Sources list.

## 8. Quality bars

- Text contrast at least 4.5:1 on any background the app can produce (measured with the method in `PLAN.md`).
- Touch targets at least 44 x 44 px.
- `npm run typecheck`, `npm run build` and both `walk.py` runs pass.
- Bundle: one HTML file, currently about 720 kB (330 kB gzip).

## 9. Out of scope (for now)

Accounts, a server database, analytics, payments, real subject cut-out for the aura, native apps.
