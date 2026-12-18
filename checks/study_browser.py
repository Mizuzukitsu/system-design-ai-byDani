"""Run with Playwright and local Chromium. Set CHROMIUM_PATH for a non-default installation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
base=Path(__file__).resolve().parents[1]
fixture=json.loads((base/'fixtures/C04.json').read_text())
with sync_playwright() as runtime:
    browser=runtime.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
    print('Chromium', browser.version)
    for width,height in [(1363,936),(1150,770),(1024,768),(390,844),(320,680)]:
        page=browser.new_page(viewport=dict(width=width,height=height))
        page.set_default_timeout(4000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto((base/'AI-Systems-Lesson-Study.html').as_uri())
        page.evaluate('document.fonts.ready')
        def element(key):return page.locator('#'+key)
        def click(key):element(key).click()
        def step(i):page.locator('#track button').nth(i).click()
        def width_ok():assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        width_ok()
        assert page.locator('#tree button').count()==48
        if width<1120:click('browse')
        element('filter').fill('sandbox')
        page.locator('#tree button').first.click()
        assert 'sandbox' in element('modaltitle').inner_text().lower()
        assert 'Knowledge check' in element('detail').inner_text()
        page.keyboard.press('Escape')
        element('filter').fill('')
        if width<1120:click('browse')
        for key in ['practice','method','skills']:
            click(key)
            assert element('dialog').is_visible()
            click('close')
        click('learn')
        for branch in fixture['variants']:
            step(2)
            click(branch['id'])
            for i,scene in enumerate(branch['steps']):
                step(i)
                assert [int(element(k).inner_text()) for k in ('turns','runs')]==[m['value'] for m in scene['metrics']]
                assert element('desc').text_content()
                width_ok()
            for i in [1,2,0]:
                page.locator('#quiz button').nth(i).click()
                assert element('feedback').inner_text().startswith('Correct')==(i==0)
            click('replay')
            assert element('runs').inner_text()==str(int(branch['id']=='allow'))
        click('theme')
        assert page.locator('body.dark').count()==1
        click('back')
        assert '5 of 6' in element('count').inner_text()
        click('next')
        click('pause')
        assert element('drawing').evaluate('s=>s.animationsPaused()')
        instant=element('drawing').evaluate('s=>s.getCurrentTime()')
        page.wait_for_timeout(120)
        assert abs(element('drawing').evaluate('s=>s.getCurrentTime()')-instant)<.01
        click('pause')
        page.emulate_media(reduced_motion='reduce')
        click('learn')
        page.keyboard.press('ArrowRight')
        assert '2 of 6' in element('count').inner_text()
        assert page.locator('animateMotion').count()==0
        assert not errors,errors
        print(width,height,'passed')
        page.close()
    browser.close()
