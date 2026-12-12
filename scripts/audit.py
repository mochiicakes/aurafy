"""Accessibility audit across the whole journey (headless Chromium, synthetic data, no network).

Usage: python3 scripts/audit.py [runs-per-mode]   (default 3; build first with `npm run build`)

1. Text contrast on every screen, measured the way PLAN.md describes: hide all text, screenshot the background,
   then for each text element compare its real colour against the pixels under it (10th percentile = near-worst).
   Pass: 4.5:1, or 3:1 for large text (24 px, or 18.66 px bold).
2. Answer slider (line, ticks, handle) against the background behind it. Pass: 3:1 (WCAG 1.4.11 non-text).
3. Checks of the launch-review fixes: focus after screen changes, no email step, photo can be skipped,
   no placeholder counter or contact, dialog focus trap and return, mood-map announcement.
Writes shots/audit.json and prints a summary.
"""
import asyncio, json, sys
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'index.html').as_uri()
OUT = ROOT / 'shots'; OUT.mkdir(exist_ok=True)
FACE = OUT / 'face.jpg'
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 3
ARGS = ['--use-gl=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

if not FACE.exists():
    from PIL import ImageDraw
    im = Image.new('RGB', (900, 1200), (120, 100, 90)); d = ImageDraw.Draw(im)
    d.ellipse((300, 200, 600, 560), fill=(225, 180, 150)); d.rectangle((220, 560, 680, 1200), fill=(60, 70, 110)); im.save(FACE)

# Text elements, their colour as RGBA (resolved by drawing it on a 1px canvas) and their box.
TEXT_JS = """() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data]; };
  const own = (e) => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const out = [];
  for (const e of document.querySelectorAll('section *, #root > div[aria-hidden] span')) {
    if (!own(e) || e.closest('.btn, [role=img], .sr-only, .row')) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    let o = 1; for (let p = e; p; p = p.parentElement) o *= +getComputedStyle(p).opacity; if (o < 0.5) continue;
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    out.push({ text: e.textContent.trim().slice(0, 40), box: [r.left, r.top, r.right, r.bottom], c: rgba(cs.color), large: size >= 24 || (bold && size >= 18.66) });
  }
  return out;
}"""
HIDE = "section *, section *::before, #root > div[aria-hidden] * { color: transparent !important; -webkit-text-fill-color: transparent !important; } section svg, .dial-part, .dial-handle { visibility: hidden !important; } .field input, .row { border-color: transparent !important; }"

def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2])

def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)

def over(fg, bg):
    a = fg[3] / 255
    return [fg[i] * a + bg[i] * (1 - a) for i in range(3)]

def p10(img, box, fg, dpr):
    x0, y0, x1, y1 = [int(v * dpr) for v in box]
    x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(img.width, x1), min(img.height, y1)
    if x1 <= x0 or y1 <= y0: return None
    step = max(1, int(min(x1 - x0, y1 - y0) / 12))
    rs = sorted(ratio(over(fg, img.getpixel((x, y))), img.getpixel((x, y))) for x in range(x0, x1, step) for y in range(y0, y1, step))
    return rs[len(rs) // 10] if rs else None

MODE = ['light']
async def measure(pg, screen, res):
    await pg.wait_for_timeout(500)
    els = await pg.evaluate(TEXT_JS)
    h = await pg.add_style_tag(content=HIDE); await pg.wait_for_timeout(120)
    shot = OUT / 'audit-bg.png'; await pg.screenshot(path=shot)
    await h.evaluate('e => e.remove()')
    img = Image.open(shot).convert('RGB'); dpr = img.width / (await pg.evaluate('innerWidth'))
    for e in els:
        r = p10(img, e['box'], e['c'], dpr)
        if r is None: continue
        need = 3 if e['large'] else 4.5
        key = f"{screen}: {e['text']}"
        cur = res.setdefault(key, {'min': 99, 'need': need})
        if r < cur['min']: cur['min'] = round(r, 2); cur['mode'] = MODE[0]
    # slider: dial colour against the background along the track and behind the handle
    if await pg.locator('[role=slider]').count():
        dial = await pg.evaluate("(() => { const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}); cv.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--dial').trim(); cv.fillRect(0,0,1,1); return [...cv.getImageData(0,0,1,1).data]; })()")
        tb = await pg.locator('[role=slider]').locator('..').bounding_box()
        box = [tb['x'], tb['y'] + tb['height'] / 2 - 26, tb['x'] + tb['width'], tb['y'] + tb['height'] / 2 + 26]
        r = p10(img, box, dial, dpr)
        k = f'{screen}: SLIDER (non-text)'; cur = res.setdefault(k, {'min': 99, 'need': 3})
        if r < cur['min']: cur['min'] = round(r, 2); cur['mode'] = MODE[0]

async def active(pg):
    return await pg.evaluate("(() => { const e = document.activeElement; return e ? e.tagName + (e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : '') : 'none'; })()")

async def journey(b, scheme, res, checks, first):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, color_scheme=scheme, accept_downloads=True)
    pg = await ctx.new_page(); reqs = []
    await pg.route('**/v1/counter', lambda r: r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}, body='{"n":42}'))  # stand-in for the live counter
    pg.on('request', lambda r: reqs.append(r.url) if not r.url.startswith(('file:', 'data:', 'blob:')) and '/v1/counter' not in r.url else None)
    await pg.goto(URL); await pg.wait_for_timeout(2400)
    focus = {}
    async def step(label, click, screen):
        await click(); await pg.wait_for_timeout(700); focus[screen] = await active(pg); await measure(pg, screen, res)
    await measure(pg, 'welcome', res)
    await step('Begin', lambda: pg.get_by_role('button', name='Begin').click(), 'name')
    await pg.fill('#nick', 'Testy')
    await step('Continue', lambda: pg.get_by_role('button', name='Continue', exact=True).click(), 'explain')
    await step('Start', lambda: pg.get_by_role('button', name='Start').click(), 'introNow')
    await step('Continue', lambda: pg.get_by_role('button', name='Continue', exact=True).click(), 'map')
    m = pg.locator('[role=application]'); await m.focus(); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('ArrowUp'); await pg.wait_for_timeout(200)
    if first: checks['map announces position'] = await pg.locator('[aria-live]').filter(has_text='and').first.inner_text()
    await pg.mouse.click(*(lambda bb: (bb['x'] + bb['width'] * 0.7, bb['y'] + bb['height'] * 0.3))(await m.bounding_box()))
    await step('Next', lambda: pg.get_by_role('button', name='Continue', exact=True).click(), 'quiz')
    for i in range(22):
        if i == 12:
            await pg.wait_for_timeout(500); focus['introYou'] = await active(pg); await measure(pg, 'introYou', res)
            await step('Continue', lambda: pg.get_by_role('button', name='Continue', exact=True).click(), 'quiz part 2')
        await pg.wait_for_function(f"document.body.textContent.includes('Question {i+1} of 22')"); await pg.wait_for_timeout(350)
        if i == 1: focus['quiz next question'] = await active(pg)
        t = await pg.locator('[role=slider]').locator('..').bounding_box()
        await pg.mouse.click(t['x'] + t['width'] * [0.9, 0.3, 0.97, 0.03, 0.5][i % 5], t['y'] + t['height'] / 2); await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(700); focus['photo'] = await active(pg); await measure(pg, 'photo', res)
    if first:
        await pg.get_by_role('button', name='Continue without a photo').click()
    else:
        await pg.set_input_files('input[type=file]', str(FACE))
    await pg.wait_for_function("(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Read my aura')); return b && !b.disabled; })()", timeout=15000)
    focus['result'] = await active(pg); await measure(pg, 'result', res)
    if first: await pg.screenshot(path=OUT / f'audit-nophoto-{scheme}.png')
    await step('Read', lambda: pg.get_by_role('button', name='Read my aura').click(), 'details')
    await pg.evaluate("document.querySelector('section').scrollTo(0, 99999)"); await pg.wait_for_timeout(400); await measure(pg, 'details (end)', res)
    await step('Next', lambda: pg.get_by_role('button', name='Continue', exact=True).click(), 'angel')
    await step('Next', lambda: pg.get_by_role('button', name='Continue', exact=True).click(), 'share (no email step before it)')
    if first:
        checks['email step gone'] = await pg.locator('#email').count() == 0
        dl = []; pg.on('download', lambda d: dl.append(d.suggested_filename))
        await pg.get_by_role('button', name='Share', exact=True).click(); await pg.wait_for_timeout(1500)
        checks['share fallback message'] = await pg.locator('section [role=alert]').inner_text()
    await step('Done', lambda: pg.get_by_role('button', name='Done').click(), 'return')
    if first:
        checks['counter shown (outside the quiz)'] = await pg.locator('.counter-label').count() == 1
        checks['contact link shown (real address set)'] = await pg.locator('a[href^="mailto:"]').count() == 1
        await pg.get_by_role('button', name='Start again').click(); await pg.wait_for_timeout(600)
        await pg.get_by_role('button', name='Begin').click(); await pg.wait_for_timeout(600)
        checks['again clears nickname'] = (await pg.input_value('#nick')) == ''
        checks['focus after screen changes'] = focus
        checks['network requests'] = reqs
    await ctx.close()

async def dialog_checks(b, checks):
    ctx = await b.new_context(viewport={'width': 390, 'height': 900}); pg = await ctx.new_page()
    await pg.goto(URL); await pg.wait_for_timeout(2600)
    about = pg.get_by_role('button', name='About'); await about.focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
    inside = []
    for _ in range(4):
        await pg.keyboard.press('Tab'); inside.append(await pg.evaluate("!!document.activeElement.closest('[role=dialog]')"))
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    checks['dialog keeps Tab inside'] = all(inside)
    checks['dialog returns focus to opener'] = await pg.evaluate("document.activeElement.getAttribute('aria-label')")
    await ctx.close()

async def run():
    res, checks = {}, {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        await dialog_checks(b, checks)
        for scheme in ('light', 'dark'):
            MODE[0] = scheme
            for i in range(RUNS):
                await journey(b, scheme, res, checks, first=(i == 0 and scheme == 'light'))
                print(f'{scheme} run {i + 1}/{RUNS} done', flush=True)
        await b.close()
    fails = {k: v for k, v in res.items() if v['min'] < v['need']}
    (OUT / 'audit.json').write_text(json.dumps({'checks': checks, 'contrast': res, 'fails': fails}, indent=1, ensure_ascii=False), encoding='utf-8')
    print('\nCHECKS'); [print(' ', k, '=>', v) for k, v in checks.items()]
    print(f'\nCONTRAST: {len(res)} element/screen pairs over {RUNS} light + {RUNS} dark loads; {len(fails)} below target')
    for k, v in sorted(fails.items(), key=lambda kv: kv[1]['min']): print(f"  {v['min']:>5} (need {v['need']}, {v.get('mode')})  {k}")
    worst = sorted(res.items(), key=lambda kv: kv[1]['min'] / kv[1]['need'])[:5]
    print('  closest to the line:', [(k, v['min']) for k, v in worst])

asyncio.run(run())
