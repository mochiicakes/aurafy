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
| Reading counter | **Deployed** (`https://aura-fy-api.aura-fy.workers.dev`), closed until the site address is set; app not wired | `backend/` Worker + D1, rate limited; steps in `backend/README.md` |
| Real-device testing | **Not done** | Camera, share sheet, touch, GPU performance |
| Legal and naming checks | **Not done** | HAAS permission, "Aura-fy" trademark/domain/handles |

## Next steps, in order

1. **Real-device pass** on one iPhone and one mid-range Android: touch dragging, camera, Web Share, multi-file download on iOS, background frame rate. If the two shaders stutter, drop the second layer on small screens.
2. **Hosting** (owner): choose where the site lives. Then set `ALLOWED_ORIGINS`, redeploy the API, run the smoke test, set `counterUrl`, and add `og:image` and `og:url` in `index.html`.
3. **Owner items from the launch review:** the HAAS permission, the name/domain search.
4. **Background: a shifting aura gradient that never stops moving and changes colour seamlessly** as the person moves through pages and questions (owner request, 2026-12-12).
   - *Today:* two Grainient layers drift constantly. Each screen or question starts a 2.2 s colour blend that begins from whatever colour is showing, so quick answers blend into each other instead of jumping. After the photo, the colours switch to the person's aura colours, through the same blend.
   - *To do:* review it on a real phone and fix any visible jump, pause or stutter: during screen exits and entrances, when answering quickly, at the switch to aura colours, on the light/dark toggle, and on the result and share screens. Consider making the drift more visible if it reads as static. Keep the owner rules: soft blended patches, no bands or visible shapes.
   - *Keep:* with reduced motion turned on, the background stays still and colours change instantly. That is an accessibility setting, not a bug.
   - *Checked 2026-12-12 (headless, software rendering):* sampling the background several times a second showed no colour change during screen changes, fast answering or the theme toggle larger than the background's own idle variation, so no jumps were found. The drift itself is slow; whether it reads as alive needs a real phone.
   - *Done when:* a screen recording of a full run on a phone shows continuous movement and no visible colour jump at any step.
5. **Email**: choose a provider, build `/v1/subscribe` with double opt-in (`docs/BACKEND.md`), then bring the email step back with a privacy page.
6. **Optional:** subject cut-out for the aura (segmentation), offline support.

Done on 2026-12-12 (see `DEVLOG.md`): launch-review P0-1 to P0-3 and P1-1 to P1-8, contrast on every screen, small text, colour tween off React state, dial on `transform`, `App.tsx` split into `src/screens/`, `canvas.ts` typed, unit tests, the `#preview` page.

## How contrast was measured

Now automated in `scripts/audit.py` for every screen (same method, plus the slider edge at 3:1). The original welcome-screen measurement:

For each of 10 random loads per mode at 390 x 844:
1. Load the built app, hide all text and borders with CSS (`color: transparent`).
2. Take a screenshot, so only the background remains.
3. For each text element (`h1, p, .label`) take its bounding box and sample the background pixels.
4. Compute WCAG contrast of the real ink colour against those pixels and keep the **10th percentile** (a near-worst case) per element, then the worst element per load.

Result on the welcome screen after the readability veil was added: light mode 5.07 to 11.63, dark mode 5.39 to 13.06, so 20 of 20 loads were at or above 4.5. Before the veil, 5 of 10 light and 1 of 10 dark loads passed. Not yet measured: other screens, button labels, the 9 px header labels, panels, share images.

## Open design question

Resolved: the slider stays white (light) and black (dark) as the owner asked, with a stronger opposite-colour edge that measures above 3:1 on every screen.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Two WebGL2 shaders on low-end phones | Dropped frames, battery use | Test on devices; render at half resolution (done, `dpr` 0.5); drop one layer on small screens |
| Veil lowers colour vividness behind text | Background looks softer in the middle | Edges stay vivid; tune veil strength |
| HAAS reuse not confirmed | Cannot launch publicly with that word set | Ask authors; fall back to another public-domain mood list |
| Commons Clause on Grainient | Cannot sell the component itself | Fine for an app; re-check if the business model changes |
| Counter can be inflated by scripts | Wrong number shown | Rate limit at the edge |
| Aura text is not scientific | Users may over-trust it | About sheet and explainer say so |
