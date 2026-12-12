import asyncio, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
async def run(scheme):
    im=Image.new('RGB',(900,1200),(120,100,90)); d=ImageDraw.Draw(im); d.ellipse((300,200,600,560),fill=(225,180,150)); d.rectangle((220,560,680,1200),fill=(60,70,110)); im.save(ROOT/'shots'/'face.jpg')
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,color_scheme=scheme,accept_downloads=True)
        pg=await ctx.new_page(); errs=[]
        await pg.route('https://counter.test/**', lambda r: r.fulfill(status=200, headers={'access-control-allow-origin':'*','content-type':'application/json'}, body='{"n":42}'))
        pg.on('pageerror',lambda e:errs.append('PAGE '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto((ROOT/'dist'/'index.html').as_uri()); await pg.wait_for_timeout(2600)
        S=str(ROOT/'shots')+f'/{scheme}-'
        await pg.screenshot(path=S+'1-welcome.png')
        await pg.get_by_role('button',name='Begin').click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=S+'0-name.png')
        assert await pg.get_by_role('button',name='Continue').is_disabled()
        await pg.fill('#nick','Moki'); await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button',name='Start').click(); await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'0b-intro-now.png')
        await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(900)
        m=pg.locator('[role=application]'); bb=await m.bounding_box()
        await pg.mouse.click(bb['x']+bb['width']*0.78, bb['y']+bb['height']*0.25); await pg.wait_for_timeout(400)
        await pg.screenshot(path=S+'1b-map.png')
        await pg.get_by_role('button',name='Next').click(); await pg.wait_for_timeout(900)
        for i in range(22):
            if i==12:
                await pg.wait_for_timeout(500); await pg.screenshot(path=S+'2a-intro-you.png'); await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(700)
            await pg.wait_for_function(f"document.body.textContent.includes('Question {i+1} of 22')"); await pg.wait_for_timeout(450)
            tr=pg.locator('[role=slider]').locator('..'); t=await tr.bounding_box()
            if i in (0,12): await pg.screenshot(path=S+f'2-q{i+1}-before.png')
            f=[0.9,0.3,0.97,0.03,0.5][i%5]
            if i in (0,12):
                await pg.mouse.move(t['x']+t['width']*0.5,t['y']+t['height']/2); await pg.mouse.down(); await pg.mouse.move(t['x']+t['width']*f,t['y']+t['height']/2,steps=5); await pg.wait_for_timeout(300); await pg.screenshot(path=S+f'2-q{i+1}-drag.png'); await pg.mouse.up()
            else:
                await pg.mouse.click(t['x']+t['width']*f, t['y']+t['height']/2)
            await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(300); await pg.screenshot(path=S+'2z-last.png')
        await pg.wait_for_timeout(900)
        await pg.set_input_files('input[type=file]',str(ROOT/'shots'/'face.jpg')); await pg.wait_for_timeout(5200)
        await pg.screenshot(path=S+'3-result.png')
        await pg.get_by_role('button',name='Read my aura').click(); await pg.wait_for_timeout(1400)
        await pg.screenshot(path=S+'4-details.png')
        await pg.evaluate("document.querySelector('section').scrollTo(0,99999)"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'4b-details.png')
        await pg.get_by_role('button',name='Next').click(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'5-angel.png')
        await pg.get_by_role('button',name='Next').click(); await pg.wait_for_timeout(700)
        await pg.get_by_role('button',name='Send my reading').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'6-email.png')
        await pg.get_by_role('button',name='Skip').click(); await pg.wait_for_timeout(1200)
        await pg.get_by_role('radio',name='Image with a few words').click(); await pg.get_by_role('radio',name='Dark').click(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'7-share-dark.png')
        await pg.get_by_role('radio',name='Story with 3 pages').click(); await pg.get_by_role('radio',name='Light').click(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'7-share.png')
        await pg.get_by_role('button',name='Done').click(); await pg.wait_for_timeout(900)
        await pg.screenshot(path=S+'8-return.png')
        print(scheme,'errors:',[e for e in errs if 'favicon' not in e][:6])
        await b.close()
import os; os.makedirs(ROOT/'shots',exist_ok=True)
asyncio.run(run(sys.argv[1]))
