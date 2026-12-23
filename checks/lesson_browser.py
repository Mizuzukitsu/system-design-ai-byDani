"""Run after npm run build. Uses Playwright and a loopback-only server."""
import json
import os
import platform
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from jsonschema import Draft202012Validator
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L01'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L01.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root/'fixtures/lesson.schema.json').read_text())).validate(fixture)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root/'build'))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
errors = []
report = {'build': next((root/'build/assets').glob('*.js')).name, 'platform':platform.platform(),
          'fixture':'L01 frozen-weights v1', 'font':'JetBrains Mono', 'viewports':[]}


def check_size(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), page.viewport_size
    overlaps = page.locator('.drawing').evaluate("""s=>{
      const labels = [...s.querySelectorAll('text')].map(t=>t.parentElement.getBoundingClientRect())
      const box = s.getBoundingClientRect()
      return labels.filter((a,i)=>a.left<box.left-1 || a.right>box.right+1 || a.top<box.top-1 || a.bottom>box.bottom+1 ||
        labels.slice(i+1).some(b=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top))
    }""")
    assert not overlaps, (page.url, page.viewport_size, overlaps)


def visit(page, route):
    page.goto(url+'#/learn/L01/'+route)
    page.wait_for_selector('.stage')
    page.evaluate('document.fonts.ready')


def capture(page, name):
    page.screenshot(path=output/(name+'.png'), full_page=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
    report['browser'] = 'Chromium '+browser.version
    print(report)
    p = browser.new_page(viewport=dict(width=1363, height=936))
    p.set_default_timeout(3500)
    p.on('pageerror', lambda e: errors.append(str(e)))
    button = lambda name: p.get_by_role('button', name=name, exact=True)
    loc = p.locator
    storage = lambda: p.evaluate("localStorage.getItem('ai-systems.v2')")
    p.goto(url)
    expect(loc('h1')).to_have_text(fixture['title'])
    p.evaluate('document.fonts.ready')
    p.wait_for_timeout(350)
    assert p.url.endswith('/predict')
    assert loc('.branches button').count()==48
    report['geometry'] = {s:loc(s).bounding_box() for s in ['.sheet','.stage','.timeline','.guide','.objectives']}
    capture(p, 'predict')
    loc('.option').first.click()
    expect(loc('.guide [role=status]')).to_be_visible()
    loc('.stage').focus()
    p.keyboard.press('ArrowRight')
    expect(loc('h2').first).to_have_text('One message goes in')
    svg = loc('.drawing svg')
    p.keyboard.press('r')
    p.wait_for_timeout(270)
    p.keyboard.press('Space')
    expect(button('Resume')).to_be_visible()
    frame = lambda: svg.evaluate('s=>[s.getCurrentTime(),s.querySelector("animateMotion").parentElement.getCTM().e]')
    start = frame()
    p.wait_for_timeout(1050)
    assert frame()==start and 0 < start[0] < .85, start
    p.keyboard.press('Space')
    p.wait_for_timeout(120)
    assert frame()[0] > start[0]
    print('Pause and resume passed')
    for i in range(2,4):
        p.keyboard.press('ArrowRight')
        expect(loc('.track [aria-current]')).to_have_attribute('aria-label',['Request B','Add profile'][i-2])
    switch = p.get_by_role('switch')
    for state in ['false','true','false','true']:
        switch.click()
        expect(switch).to_have_attribute('aria-checked',state)
        assert loc('animateMotion').count()==(3 if state=='true' else 2)
    p.wait_for_timeout(2800)
    capture(p,'profile')
    before=storage()
    for _ in range(2):
        button('Replay').click()
        assert storage()==before
    switch.click()
    p.reload()
    expect(switch).to_have_attribute('aria-checked','false')
    p.go_back()
    expect(switch).to_have_attribute('aria-checked','true')
    p.go_forward()
    expect(switch).to_have_attribute('aria-checked','false')
    button('Compare').click()
    expect(loc('.current td').first).to_have_text('off')
    button('Check').click()
    assert not loc('.guide [role=status]').count()
    button('Reveal reasoning').click()
    assert json.loads(storage())['records']['L01']['attempts']==0
    for i in (0,2,1):
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(fixture['check']['answers'][i]['feedback'])
    assert not json.loads(storage())['records']['L01']['correct'] and json.loads(storage())['records']['L01']['assisted'] == 3
    button('Interview follow-up').click()
    loc('dialog summary').click()
    loc('dialog input').last.check()
    p.keyboard.press('Escape')
    assert json.loads(storage())['records']['L01']['selfScore']==3
    before=storage()
    button('Replay').click()
    assert storage()==before
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L01 · Complete')
    button('Reset progress').click()
    button('Cancel').click()
    assert before==storage()
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('.guide h2')).to_have_text('Will it remember you?')
    assert json.loads(storage())['records']['L01']['viewed']==['predict']
    print('Quiz, navigation, replay and reset passed')
    button('Search').focus()
    p.keyboard.press('Control+k')
    for term in ['MCP','context window','time to first token','RAG','idempotency']:
        loc('input').fill(term)
        expect(loc('dialog .item').first).to_be_visible()
    loc('input').fill('zz_no_match')
    expect(loc('dialog')).to_contain_text('No matches')
    p.keyboard.press('Escape')
    expect(button('Search')).to_be_focused()
    button('Practice').click()
    button('L01 · Quick check').click()
    expect(loc('.guide h2')).to_have_text('Why did Jo reappear?')
    visit(p,'profile')
    p.context.set_offline(True)
    switch.click()
    expect(svg).to_contain_text('I don’t know.')
    p.context.set_offline(False)
    switch.click()
    expect(switch).to_have_attribute('aria-checked','true')
    expect(svg).to_contain_text('It’s Jo.')
    normal=svg.text_content()
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animateMotion')).to_have_count(0)
    button('Replay').click()
    assert svg.text_content()==normal,(normal,svg.text_content())
    expect(loc('.staticReplay')).to_contain_text('Nickname = Jo')
    button('Transcript').click()
    expect(loc('dialog')).to_contain_text('Nickname = Jo')
    p.keyboard.press('Escape')
    print('Search, offline and reduced motion passed')
    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w,height=h))
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for v in fixture['variants']:
                for step in v['steps']:
                    visit(p,step['key']+('?profile=off' if v['id']=='off' else ''))
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_contain_text(step['transcript'])
                    assert [int(t.split()[0]) for t in loc('.metric strong').all_text_contents()]==[m['value'] for m in step['metrics']][:loc('.metric').count()]
                    check_size(p)
                    if step['key']=='profile' and v['id']=='on':
                        if dark and w==1363: capture(p,'dark')
                        if not dark and w==390:
                            capture(p,'phone')
                            loc('.guide').scroll_into_view_if_needed()
                            capture(p,'phone-guide')
                    if step['key']=='check' and w==1363 and not dark and v['id']=='off':capture(p,'check')
        if w<800:
            button('Transcript').scroll_into_view_if_needed()
            assert button('Transcript').evaluate('''b=>{
              const box=b.getBoundingClientRect()
              return box.bottom<=document.querySelector('.mobileControls').getBoundingClientRect().top &&
                     b.contains(document.elementFromPoint(box.x+10,box.y+10))
            }''')
            button('Transcript').click()
            expect(loc('dialog')).to_be_visible()
            p.keyboard.press('Escape')
        report['viewports'].append([w,h])
        print(w,h,'passed')
    button('Course').click()
    p.keyboard.press('Escape')
    expect(button('Course')).to_be_focused()
    button('Preferences').click()
    p.get_by_label('Larger reading text').check()
    p.keyboard.press('Escape')
    check_size(p)
    p.emulate_media(forced_colors='active')
    check_size(p)
    p.close()
    for script in ["localStorage.setItem('ai-systems.v2','{')",
                   "Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})"]:
        page=browser.new_page()
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.add_init_script(script)
        page.goto(url+'#/learn/L01/bad')
        expect(page.locator('.notice').last).to_contain_text('Unknown lesson')
        page.get_by_text('Return to L01').click()
        page.keyboard.press('ArrowRight')
        expect(page.locator('.guide h2')).to_have_text('One message goes in')
        if 'blocked' in script:
            expect(page.locator('[role=alert]')).to_contain_text('session')
        page.close()
    disk = browser.new_page()
    disk.on('pageerror',lambda e: errors.append(str(e)))
    disk.context.set_offline(True)
    disk.goto((root/'build/L01.html').as_uri())
    expect(disk.locator('.guide h2')).to_have_text('Will it remember you?')
    disk.locator('.track button').nth(3).click()
    expect(disk.locator('.drawing svg')).to_contain_text('It’s Jo.')
    disk.get_by_role('switch').click()
    expect(disk.locator('.drawing svg')).to_contain_text('I don’t know.')
    disk.close()
    assert not errors, errors
    browser.close()
    report['result']='Passed browser assertions in checks/lesson_browser.py'
    (output/'results.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PASS')
server.shutdown()
