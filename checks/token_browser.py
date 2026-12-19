"""Build first with npm run build. Run with Python Playwright, jsonschema and Chromium."""
import json
import os
import platform
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from jsonschema import Draft202012Validator
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L02'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L02.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
report = {
    'build': next((root / 'build/assets').glob('*.js')).name,
    'platform': platform.platform(), 'font': 'JetBrains Mono', 'fixture': 'L02 token-strips v1',
    'route': '#/learn/L02/predict', 'themes': ['light', 'dark'], 'viewports': [],
}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_bounds(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    collisions = page.locator('.drawing').evaluate("""s => {
      const area = s.getBoundingClientRect()
      const boxes = [...s.querySelectorAll('[data-label],#input,.tokenTile,.rangeStatus,#tokenizer,.join')]
        .map(t => t.getBoundingClientRect())
      return boxes.filter((a,i) => a.left < area.left-1 || a.right > area.right+1 ||
        a.top < area.top-1 || a.bottom > area.bottom+1 ||
        boxes.slice(i+1).some(b=> a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top))
    }""")
    assert not collisions, (page.url, page.viewport_size, collisions)
    assert page.locator('.tokenButton,.join').evaluate_all("""els => els.every(b =>
      b.scrollWidth <= b.clientWidth+1 && b.getBoundingClientRect().height >= 24)""")


def measure_playback(page):
    # Local lab sample of a single replay, separate from field Web Vitals.
    remote = page.context.new_cdp_session(page)
    remote.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    try:
        sample = page.evaluate("""async () => {
          const longFrames = []
          const observer = new PerformanceObserver(list =>
              longFrames.push(...list.getEntries().map(e => Math.round(e.duration))))
          observer.observe({type:'long-animation-frame'})
          const intervals = []
          let start, previous
          document.querySelector('[aria-label="Replay"]').click()
          await new Promise(resolve => {
            function frame(t) {
              if (previous != null) intervals.push(t - previous)
              else start = t
              previous = t
              if (t-start < 2200) requestAnimationFrame(frame)
              else resolve()
            }
            requestAnimationFrame(frame)
          })
          observer.disconnect()
          return {cpuSlowdown: 4, durationMs: Math.round(previous - start),
                  frames: intervals.length + 1, longestIntervalMs: Math.round(Math.max(...intervals)),
                  longAnimationFramesMs: longFrames}
        }""")
        expect(page.locator('#ids text')).to_have_text(['ID 4','ID 7','ID 9'])
        return sample
    finally:
        remote.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        remote.detach()


def exercise(browser, url):
    errors = []
    p = browser.new_page(viewport=dict(width=1363, height=936))
    p.set_default_timeout(4000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    loc = p.locator
    keys = p.keyboard.press

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2'))")

    def capture(name):
        p.mouse.move(1, 1)
        p.screenshot(path=output / (name + '.png'), full_page=True)

    def visit(step, variant='a'):
        p.goto(url + '#/learn/L02/' + step + ('?tokenizer=b' if variant == 'b' else ''))
        expect(loc('.track [aria-current]')).to_have_attribute('aria-label', labels[step])
        p.evaluate('document.fonts.ready')

    labels = dict(predict='Predict', split='Split', ids='Map IDs', decode='Decode',
                  compare='Compare', check='Check')
    p.goto(url)
    expect(loc('h1')).to_have_text('What does a model learn?')
    button('Check').click()
    button('Review lesson').click()
    button('L02 · Words, tokens and IDs').click()
    expect(loc('h1')).to_have_text(fixture['title'])
    expect(loc('.branches [aria-current]')).to_have_text(fixture['title'])
    assert p.url.endswith(report['route'])
    p.evaluate('document.fonts.ready')
    report['geometry'] = {s: loc(s).bounding_box() for s in
                          ['.sheet', '.stage', '.timeline', '.guide', '.objectives']}
    assert abs(report['geometry']['.stage']['height'] - 668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x'] - 243) <= 24
    assert abs(report['geometry']['.guide']['x'] - 1068) <= 24
    expect(loc('.tokenButton, .guide [role=status]')).to_have_count(0)
    p.wait_for_timeout(750)
    capture('predict')
    loc('.option').first.click()
    expect(loc('.guide [role=status]')).to_contain_text('space')
    loc('.stage').focus()
    keys('ArrowRight')
    expect(loc('.tokenButton')).to_have_count(3)
    keys('r')
    p.wait_for_timeout(215)
    keys('Space')
    expect(button('Resume')).to_be_visible()

    def frame():
        return loc('.drawing > svg').evaluate("""s => [s.getCurrentTime(),
          s.querySelector('animateMotion').parentElement.getCTM().f]""")

    start = frame()
    p.wait_for_timeout(1050)
    assert frame() == start and 0 < start[0] < .65, start
    keys('Space')
    p.wait_for_timeout(120)
    assert frame()[1] > start[1]
    report['pause'] = 'SVG time and position unchanged for 1050 ms, resumed travel'
    for i, (start, end) in enumerate([(0,4),(4,7),(7,15)]):
        chip = loc('.tokenButton').nth(i)
        chip.focus()
        keys('Space')
        expect(chip).to_have_attribute('aria-pressed', 'true')
        assert loc('#input [data-active]').evaluate_all(
            "els=>els.flatMap((e,i)=>e.dataset.active==='true'?[i]:[])") == list(range(start,end))
    before = state()
    for _ in range(2):
        button('Replay').click()
        assert state() == before
        expect(loc('#input [data-active=true]')).to_have_count(8)
    button('Map IDs').click()
    expect(loc('#ids text')).to_have_text(['ID 4', 'ID 7', 'ID 9'])
    loc('.tokenButton').last.click()
    p.wait_for_timeout(2150)
    capture('ids')
    report['idsReplayDesktop'] = measure_playback(p)
    normal = loc('.drawing').text_content()
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animateMotion')).to_have_count(0)
    button('Replay').click()
    assert loc('.drawing').text_content() == normal
    expect(loc('.staticReplay')).to_contain_text('[4, 7, 9]')
    button('Transcript').click()
    expect(loc('dialog')).to_contain_text('Characters 8–15 = space + reading')
    keys('Escape')
    expect(button('Transcript')).to_be_focused()
    button('Join all three').press('Enter')
    expect(loc('#output text')).to_have_text('reading reading')
    expect(loc('.stage')).to_be_focused()
    capture('decode')
    keys('ArrowRight')
    expect(button('Tokenizer A')).to_have_attribute('aria-pressed','true')
    p.emulate_media(reduced_motion='no-preference')
    p.context.set_offline(True)
    for name in ['B', 'A', 'B']:
        button('Tokenizer '+name).click()
        expect(loc('#ids text')).to_have_text(['ID 12','ID 9'] if name == 'B' else ['ID 4','ID 7','ID 9'])
        expect(loc('animateMotion')).to_have_count(2 if name == 'B' else 3)
    assert p.url.endswith('/compare?tokenizer=b')
    p.context.set_offline(False)
    p.reload()
    expect(button('Tokenizer B')).to_have_attribute('aria-pressed','true')
    p.go_back()
    expect(button('Tokenizer A')).to_have_attribute('aria-pressed','true')
    p.go_forward()
    expect(button('Tokenizer B')).to_have_attribute('aria-pressed','true')
    p.wait_for_timeout(1500)
    capture('compare')
    button('Check').click()
    expect(loc('.metric')).to_have_count(2)
    expect(loc('.tokenButton, .guide [role=status]')).to_have_count(0)
    expect(loc('.guide')).not_to_contain_text('ID 9')
    button('Reveal reasoning').click()
    assert state()['records']['L02']['attempts'] == 0
    for i in [0,2,1]:
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(fixture['check']['answers'][i]['feedback'])
    button('Interview follow-up').click()
    expect(loc('dialog details p')).to_be_hidden()
    loc('dialog summary').click()
    expect(loc('dialog details p')).to_contain_text('language and content type')
    loc('dialog input').last.check()
    keys('Escape')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L02 · Complete')
    finished = state()['records']
    assert finished['L02']['attempts'] == 3 and not finished['L02']['correct'] and finished['L02']['assisted'] == 3 and finished['L02']['selfScore'] == 3
    assert finished['L01']['attempts'] == 0 and finished['L01']['selfScore'] is None
    keys('Escape')
    button('Replay').click()
    assert state()['records'] == finished
    expect(loc('.progress')).to_contain_text('1 / 46')
    button('Practice').click()
    button('L01 · Quick check').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    button('Practice').click()
    button('L02 · Quick check').click()
    expect(loc('.guide h2')).to_have_text('Back to tokenizer A')
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(2)
    button('Review prerequisite · L01').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    keys('Control+k')
    loc('input[type=search]').fill('tokenizer')
    loc('dialog .item').filter(has_text='L02').click()
    expect(loc('.guide h2')).to_have_text('Back to tokenizer A')
    button('Review lesson').click()
    button('Reset progress').click()
    button('Cancel').click()
    assert state()['records']['L02']['attempts'] == 3
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    assert state()['records']['L02']['viewed'] == []
    button(fixture['title']).click()
    expect(loc('.guide h2')).to_have_text('One word, twice')
    print('Navigation, clock, selection, comparison, check, interview and reset passed')

    p.emulate_media(reduced_motion='reduce')
    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w, height=h))
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for variant in fixture['variants']:
                for step in variant['steps']:
                    visit(step['key'], variant['id'])
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_have_text(step['transcript'])
                    expect(loc('.metric strong')).to_have_text([str(m['value']) for m in step['metrics']])
                    if step['key'] == 'ids':
                        loc('.tokenButton').last.click()
                        if variant['id'] == 'a' and dark and w == 1363:
                            capture('dark')
                        if variant['id'] == 'a' and not dark and w == 390:
                            capture('phone')
                    if step['key'] == 'check' and w == 1363 and not dark and variant['id'] == 'a':
                        capture('check')
                    check_bounds(p)
        if w < 800:
            loc('.jumpGuide').click()
            expect(loc('#guide')).to_be_focused()
            expect(loc('.option').first).to_be_in_viewport()
            if w == 390:
                capture('phone-check')
            button('Transcript').click()
            expect(loc('dialog')).to_be_visible()
            keys('Escape')
        report['viewports'].append([w,h])
        print(w,h,'passed')

    visit('ids')
    button('Preferences').click()
    p.get_by_label('Larger reading text').check()
    keys('Escape')
    p.emulate_media(forced_colors='active')
    check_bounds(p)
    loc('.tokenButton').last.click()
    expect(loc('#input [data-active=true]')).to_have_count(8)
    p.close()

    disk = browser.new_page()
    disk.context.set_offline(True)
    disk.goto((root/'build/L02.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    disk.set_viewport_size(dict(width=390, height=844))
    disk.locator('.track button').nth(2).click()
    expect(disk.locator('#ids text')).to_have_count(3)
    report['idsReplayPhone'] = measure_playback(disk)
    disk.get_by_role('button',name='Join all three').click()
    expect(disk.locator('#output text')).to_have_text('reading reading')
    disk.close()

    upgrade = browser.new_page()
    upgrade.add_init_script("""localStorage.setItem('ai-systems.v1', JSON.stringify({
        last:'#/learn/L01/check', viewed:['predict','check'], attempts:2, correct:true
    }))""")
    upgrade.goto(url)
    expect(upgrade.locator('.guide h2')).to_have_text('Why did Jo reappear?')
    upgrade.get_by_role('button', name=fixture['title']).click()
    expect(upgrade.locator('.guide h2')).to_have_text('One word, twice')
    assert upgrade.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2')).records.L01.attempts") == 2
    upgrade.get_by_role('button', name='Progress').click()
    upgrade.get_by_role('button', name='Reset progress').click()
    upgrade.get_by_role('button', name='Clear progress').click()
    assert upgrade.evaluate("localStorage.getItem('ai-systems.v1')") is None
    upgrade.close()
    assert not errors, errors


with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler, directory=root/'build')) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as runtime:
        chromium = runtime.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        report['browser'] = 'Chromium ' + chromium.version
        exercise(chromium, f'http://127.0.0.1:{server.server_port}/')
        chromium.close()
    server.shutdown()
report['result'] = 'Passed browser assertions in checks/token_browser.py'
(output / 'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
