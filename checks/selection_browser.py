"""L07 browser checks. Run after npm run build with Python Playwright and jsonschema."""
import json
import os
import platform
import re
import subprocess
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from jsonschema import Draft202012Validator
from playwright.sync_api import expect, sync_playwright

from diagram import Handler, bounds, sample

root = Path(__file__).resolve().parents[1]
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L07'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L07.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
report = {
    'build': next((root / 'build/assets').glob('*.js')).name, 'platform': platform.platform(),
    'font': 'JetBrains Mono', 'fixture': 'L07 model-selection v2', 'route': '#/learn/L07/predict',
    'themes': ['light', 'dark'], 'viewports': [], 'layouts': 0,
    'motion': ['normal', 'reduced'], 'inputs': ['pointer', 'keyboard'], 'expandedGuides': 0,
}


def exercise(browser, url):
    base = url + '#/learn/L07/'
    p = browser.new_page(viewport=dict(width=1363, height=936), reduced_motion='no-preference')
    p.set_default_timeout(4000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    loc = p.locator
    press = p.keyboard.press
    svg = loc('.drawing > svg')
    slider = loc('.stage input[type=range]')

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2')).records")

    def capture(name):
        p.mouse.move(1, 1)
        p.screenshot(path=output / (name + '.png'), full_page=True)

    def seek(seconds):
        svg.evaluate('(s,t) => {s.pauseAnimations(); s.setCurrentTime(t)}', seconds)

    def content():
        return loc('.metrics, #description, .drawing text, .guide h2, .guide p, .idea').all_text_contents()

    def choice(n):
        expect(slider).to_have_value(str(n))
        expect(loc('.metric strong')).to_have_text([str(n)+'%', '2 s'])
        expect(loc('[data-choice]')).to_have_attribute('data-choice', 'A' if n <= 88 else 'B')
        def badge(margin):
            if margin == 0:
                return '✓ At floor'
            return f'✓ {margin} above' if margin > 0 else f'× {-margin} short'
        expect(loc('[data-eligible]')).to_have_text([badge(88-n), badge(96-n)])
        expect(loc('.guide .idea b')).to_have_text('Why choose A?' if n <= 88 else 'Why choose B?')
        expect(loc('#description')).to_contain_text(f'Quality floor {n}%')
        expect(loc('.drawing')).to_contain_text('€0.0227 / success · 0.9 s p95')
        expect(loc('.drawing')).to_contain_text('€0.0417 / success · 1.5 s p95')
        # Both endpoints stay fixed. The line may cross the dots but never any text.
        return svg.evaluate("""(s) => {
          const line = s.querySelector('[data-rule]').getBoundingClientRect()
          for (const t of s.querySelectorAll('text:not([data-floor] text)')) {
            const b = t.getBoundingClientRect()
            if (line.x >= b.left && line.x <= b.right && b.top < line.bottom && b.bottom > line.top)
              throw Error('floor line crosses ' + t.textContent)
          }
          return [...s.querySelectorAll('[data-score]')].map(e=>{
            const {x,y} = e.getBoundingClientRect()
            return [x,y]
          })
        }""")

    p.goto(url)
    button('Where the time goes').click()
    button('Check').click()
    button('Review lesson').click()
    button('L07 · Choosing a model').click()
    expect(loc('h1')).to_have_text(fixture['title'])
    assert p.url == url + report['route']
    p.evaluate('document.fonts.ready')
    expect(loc('.intro')).to_contain_text(fixture['objective'])
    expect(loc('#description')).to_contain_text(fixture['objective'])
    expect(loc('.guide [role=status], [data-reply]')).to_have_count(0)
    report['geometry'] = {s: loc(s).bounding_box() for s in
                          ['.sheet', '.stage', '.timeline', '.guide', '.objectives']}
    assert abs(report['geometry']['.stage']['height'] - 668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x'] - 243) <= 24
    assert abs(report['geometry']['.guide']['x'] - 1068) <= 24
    seek(1)
    capture('predict')
    loc('.option').first.press('Enter')
    expect(loc('.guide [role=status]')).to_contain_text('useful answer')
    loc('.option').last.press('Space')
    expect(loc('.guide [role=status]')).to_contain_text('pay')
    press('ArrowRight')
    expect(loc('[data-reply]')).to_have_text(['noon · × Miss', '1 pm · ✓ Hit'])
    seek(1)
    capture('case')
    button('Next · Trials').click()
    for name, count in [('A', 88), ('B', 96)]:
        expect(loc('#' + name + ' use[href="#hit"]')).to_have_count(count)
        expect(loc('#' + name + ' use[href="#miss"]')).to_have_count(100-count)
    seek(1)
    capture('trials')
    report['desktop'] = sample(p)
    button('Time').click()
    expect(loc('[data-clock]')).to_have_count(2)
    expect(loc('[data-spare]')).to_have_text(['1.1 s left', '0.5 s left'])
    positions = """s=>[s.getCurrentTime(), ...[...s.querySelectorAll('[data-clock]')].map(e=>e.cx.animVal.value)]"""
    seek(.45)
    _, a, b = svg.evaluate(positions)
    assert abs(a-b) < .01 and 0 < a < 252
    seek(1.1)
    _, a, b = svg.evaluate(positions)
    assert a == 252 and 252 < b < 420
    svg.evaluate('s=>s.unpauseAnimations()')
    loc('.stage').focus()
    before = state()
    press('r')
    p.wait_for_timeout(300)
    press('Space')
    expect(button('Resume')).to_be_visible()
    frozen = svg.evaluate(positions)
    assert 0 < frozen[0] < .9
    p.wait_for_timeout(1050)
    assert svg.evaluate(positions) == frozen
    report['paused'] = dict(waitMs=1050, timeSeconds=frozen[0], positions=frozen[1:])
    press('Space')
    p.wait_for_timeout(100)
    assert svg.evaluate(positions)[1] > frozen[1]
    press('r')
    assert state() == before and before['L07']['attempts'] == 0
    seek(1.6)
    assert svg.evaluate(positions)[1:] == [252,420]
    settled = content()
    capture('time')
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animate, animateMotion, animateTransform, set')).to_have_count(0)
    assert content() == settled
    button('Replay').click()
    expect(loc('.staticReplay')).to_contain_text('95th wait')
    button('Cost').click()
    expect(loc('[data-price]')).to_have_text(['€0.0227per success','€0.0417per success'])
    capture('cost')
    reading = loc('.guide .diagramReading')
    reading.locator('summary').press('Enter')
    expect(reading).to_contain_text('€2 ÷ 8 = €0.25')
    capture('extra-cost')
    button('Choose').click()
    expect(reading.locator('p').first).to_be_hidden()
    fixed = choice(85)
    capture('choose')
    reading.locator('summary').press('Space')
    for n in range(86,96):
        slider.press('ArrowRight')
        assert choice(n) == fixed
        expect(reading.locator('p').last).to_be_visible()
        if n == 88:
            expect(loc('.guide .idea')).to_contain_text('exactly on the line')
            capture('boundary')
        if n == 89:
            expect(loc('.guide .idea')).to_contain_text('1 answer short')
    reading.locator('summary').click()
    capture('higher')
    slider.press('Home')
    choice(85)
    box = slider.bounding_box()
    p.mouse.move(box['x']+8, box['y']+12)
    p.mouse.down()
    p.mouse.move(box['x']+box['width']-8, box['y']+12, steps=18)
    p.mouse.up()
    choice(95)
    p.go_back()
    choice(85)
    p.go_forward()
    p.reload()
    choice(95)
    button('Transcript').click()
    expect(loc('dialog')).to_contain_text('Only B qualifies')
    loc('dialog .diagramReading summary').press('Enter')
    expect(loc('dialog .diagramReading p').last).to_be_visible()
    loc('dialog input').press('Home')
    expect(loc('dialog input')).to_be_focused()
    expect(loc('dialog')).to_contain_text('Both models qualify at 85%')
    press('Escape')
    expect(button('Transcript')).to_be_focused()
    choice(85)
    p.emulate_media(reduced_motion='no-preference')
    for n in (95,85,95):
        button(str(n)+'%').click()
        button('Replay').click()
        choice(n)
    button('Back').click()
    expect(slider).to_have_count(0)
    button('Next · Choose').click()
    choice(95)
    button('Check').click()
    expect(loc('.guide [role=status], [data-choice]')).to_have_count(0)
    expect(loc('.stage')).not_to_contain_text('€0.')
    reading.locator('summary').press('Enter')
    expect(reading).not_to_contain_text('Only B')
    expect(reading).not_to_contain_text('€0.')
    expect(loc('.guide [role=status]')).to_have_count(0)
    reading.locator('summary').press('Enter')
    seek(1)
    capture('check')
    button('Transcript').click()
    expect(loc('dialog section')).to_have_count(1)
    expect(loc('dialog')).not_to_contain_text('Only B')
    expect(loc('dialog')).not_to_contain_text('€0.')
    press('Escape')
    button('Reveal reasoning').click()
    expect(loc('.guide [role=status]')).to_contain_text('1.5 s + 0.6 s = 2.1 s')
    assert state()['L07']['attempts'] == 0
    for i, answer in enumerate(fixture['check']['answers']):
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(answer['feedback'])
        if i == 0:
            button('Try the quality floor again').click()
            choice(95)
            button('Check').click()
            expect(loc('.guide [role=status]')).to_have_count(0)
    button('Interview follow-up').click()
    expect(loc('dialog details p')).to_be_hidden()
    loc('dialog summary').press('Enter')
    expect(loc('dialog details p')).to_contain_text('unseen invitations')
    loc('dialog input').last.check()
    press('Escape')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L07 · Complete')
    expect(button('C01 · What the model sees (preview)')).to_be_visible()
    finished = state()
    assert finished['L07']['attempts'] == 4 and not finished['L07']['correct'] and finished['L07']['assisted'] == 4
    assert finished['L07']['selfScore'] == 3 and finished['L06']['attempts'] == 0
    press('Escape')
    button('Replay').click()
    assert state() == finished
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(3)
    button('How to time a full reply').click()
    expect(loc('h1')).to_have_text('Where the time goes')
    press('Control+k')
    loc('input[type=search]').fill('cost per success')
    loc('dialog .item').filter(has_text='L07').click()
    expect(loc('.guide h2')).to_have_text('Who still qualifies after the delay?')
    button('Predict').click()
    button('Practice').click()
    button('L07 · Quick check').click()
    expect(loc('.guide [role=status]')).to_have_count(0)
    loc('.progress').click()
    button('Reset progress').click()
    button('Cancel').click()
    assert state()['L07']['attempts'] == 4
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    assert state()['L07']['viewed'] == []
    print('Playback, experiments, history, progress and check passed', flush=True)

    p.emulate_media(reduced_motion='reduce')
    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w,height=h))
        report['viewports'].append([w,h])
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for variant in fixture['variants']:
                n = variant['floorPercent']
                for step in variant['steps']:
                    key = step['key']
                    # Other steps are identical across floors. Exercise each distinct state.
                    if n != 85 and key != 'choose':
                        continue
                    p.goto(base + key + ('' if n == 85 else '?floor=' + str(n)))
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_have_text(step['transcript'])
                    copy = loc('.intro, .drawing, .guide').all_text_contents()
                    assert not re.search(r'\b(?:L0[1-6]|(?:earlier|previous) lesson)\b',' '.join(copy),re.I)
                    if key == 'choose':
                        xy = choice(n)
                        if n == 85:
                            markers = xy
                        assert xy == markers, (w,h,n,markers,xy)
                    expect(loc('animate, animateMotion, animateTransform, set')).to_have_count(0)
                    bounds(p)
                    report['layouts'] += 1
                    if w == 1363 and dark and key == 'choose' and n == 95:
                        capture('dark')
                    if w == 390 and not dark and key in ['predict', 'trials', 'cost', 'check']:
                        capture('phone-'+key)
                    if w == 320 and not dark and key == 'choose' and n == 95:
                        p.locator('main').evaluate('e=>e.scrollTo(0,0)')
                        capture('narrow')
                    if n == 85:
                        reading.locator('summary').press('Enter')
                        expect(reading.locator('p').last).to_be_visible()
                        assert reading.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                        bounds(p)
                        report['expandedGuides'] += 1
                        if w == 390 and not dark and key == 'time':
                            reading.scroll_into_view_if_needed()
                            capture('phone-explanation')
                        reading.locator('summary').press('Enter')
        print(w,h,'passed', flush=True)

    button('Preferences').click()
    loc('dialog input').first.check()
    press('Escape')
    p.goto(base+'choose')
    choice(85)
    button('Guide').click()
    expect(loc('.guide')).to_be_focused()
    p.emulate_media(forced_colors='active')
    button('95%').click()
    choice(95)
    bounds(p)
    p.context.set_offline(True)
    button('85%').click()
    choice(85)
    p.close()

    disk = browser.new_page(viewport=dict(width=390, height=844))
    disk.context.set_offline(True)
    disk.goto((root/'build/L07.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    disk.get_by_role('button',name='Trials',exact=True).click()
    expect(disk.locator('.drawing use')).to_have_count(200)
    report['phone'] = sample(disk)
    disk.get_by_role('button',name='Choose',exact=True).click()
    disk.get_by_role('button', name='95%',exact=True).click()
    expect(disk.locator('[data-choice]')).to_have_attribute('data-choice','B')
    disk.close()

    limited = browser.new_page()
    limited.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error()}})")
    limited.goto(base+'choose?floor=95')
    expect(limited.locator('.notice')).to_contain_text('session')
    limited.locator('.floorControls button').first.click()
    expect(limited.locator('.metric strong')).to_have_text(['85%', '2 s'])
    limited.close()
    assert not errors, errors


with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler, directory=root/'build')) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as runtime:
        chromium = runtime.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        report['browser'] = 'Chromium ' + chromium.version
        exercise(chromium, f'http://127.0.0.1:{server.server_port}/')
        chromium.close()
    server.shutdown()
report['result'] = 'Passed browser assertions in checks/selection_browser.py'
(output / 'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
