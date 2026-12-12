# Launch review: UI/UX

Reviewed 2026-12-12 against the source in this repository and a local build (`dist/index.html`). Browser runs used headless Chromium (viewport emulation, software WebGL), synthetic answers, a drawn test image and a dummy email address. No real devices, screen readers or live deployment were tested.

Evidence labels: **[browser]** observed in browser, **[source]** confirmed in source, **[judgement]** design judgement, **[verify]** needs verification.

## Status after fixes (2026-12-12)

Fixed and checked in the browser (`scripts/audit.py`, `walk.py`, `hit.py`): P0-1 email step removed; P0-2 real contact address set and Contact shown; P0-3 focus moves to each new screen's heading and each question's slider; P1-1 "Continue without a photo"; P1-2 no placeholder counter; P1-3 description and Open Graph text (image waits for hosting); P1-4 Ready merged into Explain; P1-5 dialog keeps Tab inside and returns focus; P1-6 mood map announces its position; P1-7 12 px minimum; P1-8 slider edge above 3:1. P2: share fallback copy fixed, Again clears the nickname. Text contrast measured on every screen: one miss left (angel-screen date in dark mode, 4.29).

Still open: P0-4 HAAS permission and P0-5 real devices (owner and device access). With those closed, the decision moves to **Ready with follow-ups**.

## Decision at review time: Not ready

The core journey works end to end in light and dark mode, on mobile and desktop widths, with no console errors and no network requests. But two public features don't do what they say: the email step accepts an address and sends nothing, and the Contact link goes to a placeholder address. Keyboard and screen-reader users also lose their place on every screen change. All three are small fixes. With them done, plus the HAAS permission and a real-device pass, the app moves to "Ready with follow-ups".

## 1. How it works today

| # | Stage | User action | Purpose (inferred) | Friction or risk |
| --- | --- | --- | --- | --- |
| 1 | Loading | Waits 1.7 s | Brand moment | Fixed delay, nothing loading [source] |
| 2 | Welcome | Begin | States payoff, effort ("22 short questions") and that a photo is needed | Good. The photo is stated up front |
| 3 | Nickname | Type, or Skip | Personalise the reading and images | Clear that it's printed on the image and not sent |
| 4 | Explain | Continue | Three steps; "for fun, not a test" | Overlaps with Welcome and Ready [judgement] |
| 5 | Ready | Start | Pause before the quiz | Repeats the job of Explain; a 4th tap before any question [judgement] |
| 6 | The Now intro | Continue | Frame the mood part ("right now") | Useful: the time frame changes the answers |
| 7 | Mood map | Tap, Next | Tie-breaker, shown in the reading | Arrow keys move the point, but its position is never announced [source] |
| 8 | 12 mood words | Tap or drag the dial | Mood quadrant | One tap commits and advances [browser]. Back keeps the answer [browser] |
| 9 | Who I am intro | Continue | Switch the time frame to "most days" | Useful |
| 10 | 10 statements | Same dial | Personality flavour | 22 answers took about 15 s of scripted input; real pace not measured |
| 11 | Photo | Camera or upload | Background for the portrait | **Required; there is no way past it without a photo** [source]. The photo does not affect the reading [source] |
| 12 | Reveal | Waits 3.3 s, then "Read my aura" | Dramatic reveal | **First value is here.** Button is disabled during the fade (0.8 s with reduced motion) [browser] |
| 13 | Reading | Scroll, Next | Two panels tied to the answers | Strong: names the words the person rated highest |
| 14 | Angel number | Next | A memorable takeaway | Number is fixed per aura type (16), not explained on screen [source] |
| 15 | Email | Send, or Skip | Promise to email the reading | **Sends nothing.** The submit makes 0 requests and goes to Share [browser]; "Prototype: nothing is sent yet" is visible |
| 16 | Share | Pick a format and background, Share or Download | Spread the app | Preview shown. Fallback downloads all pages [browser] |
| 17 | Closing | Again | Return later | Again keeps the last nickname filled in [browser] |

The person first gets something of value at step 12, after about 30 taps.

## 2. What to keep

- **Honest framing.** "For fun and self-reflection, not a medical or scientific test" appears on the Explain screen and in About, and the reading has "Where this comes from" lines. The pitch stays playful without claiming science.
- **Readings tied to the answers.** "You rated Anxious and Guilty highest" plus a scored trait line makes the reading feel earned rather than generic.
- **The dial.** Big target, a clear word label ("Very"), drag or tap, keyboard arrows and Enter. It feels like part of the brand rather than a form control.
- **Part intros.** "Answer for right now" and then "answer for most days" change how people answer, which makes the result more accurate.
- **Privacy by design.** No storage, no analytics, and no requests during a full run [browser]. The photo and nickname copy matches what the code does [source].
- **Visual identity.** Instant-film frame, serif with an italic accent, the 8-point star. Distinctive and consistent across the screens and the share images.
- **Graceful fallbacks.** Camera failure points to upload [browser]. An unreadable file gets a clear message [browser]. If sharing isn't supported, the images download instead [browser].

## 3. Launch backlog

### P0: fix or verify before launch

| # | Screen | Evidence | Affected | Impact | Change | Effort | Acceptance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0-1 | Email | [browser] 0 requests on submit; [source] `sendReading` returns `{ok:true}` | Anyone who submits | Promises a delivery that never happens; collects an address for nothing | Remove the Email step from the flow until the backend exists. Angel → Share | Small | No email screen in the journey; no copy anywhere promises an email |
| P0-2 | Dock, Contact | [source] `mailto:support@aura-fy.example` | Anyone needing help | Dead support route | Set a real address, or hide Contact until there is one | Small | Contact opens a mailbox someone reads, or is absent |
| P0-3 | All screens | [browser] after each screen change, focus is on `BODY`; [source] headings have `tabIndex=-1` but nothing focuses them | Keyboard and screen-reader users | Every screen starts from the top of the page; screen readers aren't told the screen changed | On step change (and on each new question), focus the screen's heading | Small | After every transition, `document.activeElement` is the new screen's heading |
| P0-4 | Quiz | [source] HAAS licence CC BY-NC-ND, no permission to reuse the scale | Owner | Legal risk on a public site | Owner emails the authors and keeps the reply | Owner | Written permission on file, or the word set is replaced with a public-domain one |
| P0-5 | Photo, Share | [verify] Headless only; no camera, no Web Share | Phone users | Camera, `navigator.share` with files, and multi-file download on iOS Safari are untested | One run each on iPhone Safari and Android Chrome | Small | The release gates below pass on both |

### P1: improve before launch if feasible

| # | Screen | Evidence | Change | Effort | Acceptance |
| --- | --- | --- | --- | --- | --- |
| P1-1 | Photo | [source] Aura is computed before the photo step; the photo only fills the portrait. No skip | Add **Continue without a photo**, which uses an abstract default artwork. Copy: "Your photo doesn't change your reading. We draw your aura colours around it. It stays on your phone." | Medium (default artwork in `renderCard` and the share pages) | A reading and share images can be reached with no photo |
| P1-2 | Header/footer | [browser] "AURA NO. ––––" is always shown while the counter is off | Hide the label when there is no number | Small | No placeholder dashes on any screen |
| P1-3 | Page head | [browser] no `meta description`, no Open Graph tags | Add a description, `og:title`, `og:description`, `og:image` (a share page render) | Small | A link preview shows a title, a description and an image |
| P1-4 | Explain + Ready | [judgement] both are pre-quiz pauses; Welcome already states the effort | Merge Ready into Explain: keep the three steps and the note, with **Start** as the button | Small | One tap fewer before the first question; the "not a test" note is kept |
| P1-5 | About/Sources dialogs | [source] focus moves in and Escape closes, but Tab can leave the dialog and focus isn't returned | Trap Tab inside; return focus to the icon that opened it | Small | Tab cycles inside; on close, focus is back on the opener |
| P1-6 | Mood map | [source] `role="application"` with no position output | Announce the position with a polite live region ("Pleasant and energised") | Small | A screen reader states the quadrant after each arrow key press |
| P1-7 | Type | [source] header labels 9 px, `.label` and `h3` 11 px. **Done after the review:** all raised to 12 px | Raise to 12 px minimum, then check layout | Small | No text under 12 px; no wrapping regressions at 320 px |
| P1-8 | Slider | [verify] white in light mode, black in dark (owner rule); not measured | Measure against 3:1 for UI parts; if it fails, thicken the track or strengthen its edge, keeping the colours | Small | Measured ratio recorded in `PLAN.md` |

### P2: learn and iterate after launch

- **Tap commits and advances** [browser]. This keeps the 22 questions fast, and Back keeps the answer. Watch for accidental answers in testing before you change it.
- **Refresh loses all progress** and lands on Welcome [browser]. That's acceptable for a 3-minute flow, and it fits the no-storage promise. Only revisit if testers lose progress often.
- **Again keeps the nickname** [browser]. On a shared phone the next person sees the last name. Clear it on Again, or show "Not Testy? Change it".
- **Share fallback copy** says "the image" when three files are saved [browser]. Replace with: "Sharing isn't available here, so we downloaded your images."
- **"What makes YOU" vs "Who I am"**: the result heading doesn't match the quiz part name. Owner to decide.
- **The angel number is fixed per aura type.** Consider one line under the card: "Each aura has its own number. This one is yours."

## 4. Recommended release journey

Welcome → Nickname (optional) → **How it works + Start** (Explain and Ready merged) → The Now intro → Mood map → 12 words → Who I am intro → 10 statements → Photo **(or continue without)** → Reveal → Reading → Angel number → Share → Closing.

- **Combined:** Explain and Ready. You lose the large "Ready?" moment. You gain one less tap before value, and the reassurance is kept.
- **Optional:** the photo. It removes the only hard stop for people without a camera or a photo they like. The trade-off is that the portrait is less personal; this assumes a default artwork can look good enough, which still needs a design pass.
- **Removed:** Email, until `docs/BACKEND.md` is built. It comes back with double opt-in and a privacy page.

## 5. Release gates

| Gate | State | Evidence to close it |
| --- | --- | --- |
| Core journey completes (mobile and desktop, light and dark) | **Passed** (emulated) | Done in headless Chromium at 390×844 and 1280×800; repeat on real phones |
| Camera refused or missing: person can still finish | **Passed** (upload route) [browser] | Repeat with a real permission prompt on iOS and Android |
| No photo at all: person can still get a reading | **Failed** [source] | P1-1 |
| Accessible quiz completion (keyboard) | **Passed with issues** [browser] | All controls are reachable and work; focus is lost on each screen change (P0-3) |
| Accessible quiz completion (screen reader) | **Not verified** | One run with VoiceOver (iOS) and TalkBack or NVDA after P0-3 |
| Truthful data and email claims | **Failed** [browser] | P0-1, P0-2. Photo and nickname claims hold: no storage, no requests [browser] |
| Safe sharing and downloads | **Passed** (fallback) [browser] | Preview is shown before sharing; the nickname is printed, as the name screen says. Native share sheet and iOS multi-download are not verified |
| No horizontal overflow at 320 px | **Passed** [browser] | Welcome and quiz checked; check every screen at 200% zoom |
| Supported devices | **Not verified** | P0-5 |

## 6. What to learn next

Run a moderated test with 5 people on their own phones, about 15 minutes each.

1. "Open this link and find out your aura colour." Watch: do they understand the photo's role before they reach it, and do they hesitate on the nickname?
2. During the quiz: "You meant to pick something else on the last one, fix it." Watch: do they find Back, and do they trust that it kept their answer?
3. On the reading: "Tell me where this came from." Watch: can they tell what came from their answers and what is made up?
4. "Send this to a friend." Watch: do they notice that their nickname and photo are on the image before they share it?
5. Afterwards: "Would you do this again next week? Why?"

Note the steps where people pause, how many answers they correct, any surprise at the photo or the nickname, and whether they describe the result as fun or as accurate.

If you add measurement later, count only anonymous step completions: welcome, quiz start, quiz end, photo, reveal, share. That shows where people drop off, which tells you whether the merge in P1-4 and the photo skip in P1-1 helped. Never record answers, photos, nicknames or email addresses.
