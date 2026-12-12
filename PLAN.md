# PLAN.md: Aura-fy plan and status

Last updated: 2026-12-12. Specification is in `SPECS.md`; history is in `DEVLOG.md`.

## Status

| Area | Status | Notes |
| --- | --- | --- |
| Flow (loading to closing) | Done, tested in headless Chromium | Includes nickname step and both part intros |
| Scoring and 16 auras | Done | Logic in `score.ts`; copy in `content.json` |
| Background | Done, needs real-device check | Two Grainient layers, random per visit |
| Light and dark mode | Done | Toggle bottom-right |
| Answer slider | Done | Mode-aware handle, hollow star |
| Aura portrait | Done | No subject cut-out |
| Share images | Done | Light/dark choice, nickname printed |
| Footer icons and dialogs | Done | Phosphor icons; contact address is a placeholder |
| Colour diversity | Done | Results-driven aura colours, random-hue backgrounds; 12 of 12 hue sectors reachable |
| Email sending | **Not built** | `sendReading` is a stub |
| Reading counter | Written, **not deployed**; label shows dashes meanwhile | `counter/` Cloudflare Worker, untested against a real deployment |
| Real-device testing | **Not done** | Camera, share sheet, touch, GPU performance |
| Legal and naming checks | **Not done** | HAAS permission, "Aura-fy" trademark/domain/handles |

## Next steps, in order

1. **Real-device pass** on one iPhone and one mid-range Android: touch dragging, camera, Web Share, background frame rate. If the two shaders stutter, drop the second layer on small screens.
2. **Contrast across all screens.** Extend the measurement script from the welcome screen to every step and the share images.
3. **Raise small text** (9 px and 11 px labels) to 12 px or more, checking the layout.
4. **Move the colour tween off React state** (per-frame `setState` in `Background.tsx`). Also move the dial halo with `transform: translateX` instead of `left`.
5. **Email**: choose a provider, add one server function, keep keys out of the client.
6. **Counter**: deploy (`counter/README.md`), add rate limiting, set `counterUrl`.
7. **Replace** `contactEmail` with a real address.
8. **Ask the HAAS authors** for permission to reuse the word set on a public site; keep the Sources list in step with their answer.
9. **Search** for conflicts with the name "Aura-fy" (trademark, domain, handles).
10. **Split `App.tsx`** into `src/screens/` and type `canvas.ts` (remove `@ts-nocheck`).
11. **Add automated tests** for `computeAura` (unit) alongside `walk.py` (end to end).
12. **Optional:** subject cut-out for the aura (segmentation), offline support.

## How contrast was measured

For each of 10 random loads per mode at 390 x 844:
1. Load the built app, hide all text and borders with CSS (`color: transparent`).
2. Take a screenshot, so only the background remains.
3. For each text element (`h1, p, .label`) take its bounding box and sample the background pixels.
4. Compute WCAG contrast of the real ink colour against those pixels and keep the **10th percentile** (a near-worst case) per element, then the worst element per load.

Result on the welcome screen after the readability veil was added: light mode 5.07 to 11.63, dark mode 5.39 to 13.06, so 20 of 20 loads were at or above 4.5. Before the veil, 5 of 10 light and 1 of 10 dark loads passed. Not yet measured: other screens, button labels, the 9 px header labels, panels, share images.

## Open design question

The slider is white in light mode and black in dark mode (owner request). Against the veiled backgrounds this has low contrast (white line on a pale background, black line on a dark one), below the 3:1 guideline for controls. It has a faint edge to stay visible. Not measured numerically yet. If it proves hard to see on real devices, the alternative is to keep the colours but make the track thicker or give it a stronger edge.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Two WebGL2 shaders on low-end phones | Dropped frames, battery use | Test on devices; render at half resolution (done, `dpr` 0.5); drop one layer on small screens |
| Veil lowers colour vividness behind text | Background looks softer in the middle | Edges stay vivid; tune veil strength |
| HAAS reuse not confirmed | Cannot launch publicly with that word set | Ask authors; fall back to another public-domain mood list |
| Commons Clause on Grainient | Cannot sell the component itself | Fine for an app; re-check if the business model changes |
| Counter can be inflated by scripts | Wrong number shown | Rate limit at the edge |
| Aura text is not scientific | Users may over-trust it | About sheet and explainer say so |
