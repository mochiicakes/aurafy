"""Checks that every visible button, link and input can actually be clicked (nothing sits on top of it)."""
import asyncio
from pathlib import Path
ROOT = Path(__file__).resolve().parent
from playwright.async_api import async_playwright
JS = """() => [...document.querySelectorAll('button,a[href],input,[role=slider]')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&+cs.opacity>0.05&&cs.pointerEvents!=='none'}).map(e=>{const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;if(y<0||y>innerHeight||x<0||x>innerWidth)return null;const t=document.elementFromPoint(x,y);return (t===e||e.contains(t)||(t&&t.contains(e)))?null:(e.getAttribute('aria-label')||e.textContent.trim().slice(0,20)||e.tagName)+' <- covered by '+(t?t.tagName+'.'+String(t.className).slice(0,30):'nothing')}).filter(Boolean)"""
async def run():
    bad=0
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for w,h in [(374,465),(374,700),(390,844),(390,1000),(768,600),(1280,560),(1280,900)]:
            pg=await (await b.new_context(viewport={'width':w,'height':h})).new_page()
            await pg.goto((ROOT/'dist'/'index.html').as_uri()); await pg.wait_for_timeout(2400)
            steps=[None,('Begin',),('fill',),('Continue',),('Start',),('Continue',)]
            seen=[]
            async def chk(tag):
                nonlocal bad
                r=await pg.evaluate(JS)
                if r: bad+=len(r); print(f'{w}x{h} {tag}:',r)
            await chk('welcome')
            await pg.get_by_role('button',name='Begin').click(); await pg.wait_for_timeout(600); await chk('name')
            await pg.fill('#nick','Mochii'); await pg.wait_for_timeout(200)
            await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(600); await chk('explain')
            await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(600); await chk('ready')
            await pg.get_by_role('button',name='Start').click(); await pg.wait_for_timeout(600); await chk('introNow')
            await pg.get_by_role('button',name='Continue').click(); await pg.wait_for_timeout(700); await chk('map')
            await pg.get_by_role('button',name='Switch to dark mode').or_(pg.get_by_role('button',name='Switch to light mode')).click()
            await pg.close()
        await b.close()
    print('covered controls:',bad)
asyncio.run(run())
