"""Run after npm run build with Python Playwright, Chromium and jsonschema."""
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
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L03'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L03.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
report = {
    'build': next((root / 'build/assets').glob('*.js')).name, 'platform': platform.platform(),
    'font': 'JetBrains Mono', 'fixture': 'L03 causal-attention v2', 'route': '#/learn/L03/predict',
    'themes': ['light', 'dark'], 'viewports': [], 'layouts': 0,
}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def bounds(page):
    problems = page.locator('.drawing').evaluate("""s => {
      const area = s.getBoundingClientRect()
      const boxes = [...s.querySelectorAll('[data-label], [data-art], .tokenTile')]
        .map(t => t.getBoundingClientRect())
      const issues = []
      if (document.documentElement.scrollWidth > innerWidth) issues.push('page overflow')
      for (const [i,a] of boxes.entries()) {
        if (a.left < area.left-1 || a.right > area.right+1 || a.top < area.top-1 ||
            a.bottom > area.bottom+1) issues.push(['clipped', i, a, area])
        for (const b of boxes.slice(i+1)) {
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            issues.push(['overlap', a, b])
        }
      }
      for (const b of document.querySelectorAll('.stage button, .guide button')) {
        if (b.offsetWidth && (b.scrollWidth > b.clientWidth+1 || b.getBoundingClientRect().height < 24))
          issues.push(['button', b.outerHTML.slice(0,100)])
      }
      return issues
    }""")
    assert not problems, (page.url, page.viewport_size, problems)


def sample(page):
    cdp = page.context.new_cdp_session(page)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    try:
        return page.evaluate("""async () => {
          const longFrames = []
          const observer = new PerformanceObserver(list =>
              longFrames.push(...list.getEntries().map(e => Math.round(e.duration))))
          observer.observe({type:'long-animation-frame'})
          const start = performance.now()
          document.querySelector('[aria-label="Replay"]').click()
          await new Promise(resolve => setTimeout(resolve, 2900))
          observer.disconnect()
          return {cpuSlowdown: 4, durationMs: Math.round(performance.now()-start),
            longAnimationFramesMs: longFrames}
        }""")
    finally:
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        cdp.detach()


def exercise(browser, url):
    p = browser.new_page(viewport=dict(width=1363, height=936))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    loc = p.locator
    press = p.keyboard.press

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2')).records")

    def capture(name):
        p.mouse.move(1, 1)
        p.screenshot(path=output / (name + '.png'), full_page=True)

    def reading(n, quiz=False, vectors=False):
        expect(loc('.metric strong').nth(1)).to_have_text(str(n))
        expect(loc('.tokenButton[aria-pressed=true]')).to_have_count(1 if quiz else 2)
        expect(loc('[data-masked=true]')).to_have_count((3-n)*(1 if quiz else 2))
        words = [['the', 'bank', 'flooded']] if quiz else [
            ['river', 'bank', 'nearby'], ['savings', 'bank', 'nearby']]
        visible = [word for phrase in words for word in phrase[:n]]
        assert loc('.tokenTile').evaluate_all(
            'els=>els.map(e=>e.dataset.word).filter(Boolean)') == visible
        if n < 3:
            last = words[0][2]
            expect(loc('.stage')).not_to_contain_text(last)
            expect(loc('.guide')).not_to_contain_text(last)
            assert all(last not in label for label in loc('.tokenButton').evaluate_all(
                'els=>els.map(e=>e.getAttribute("aria-label"))'))
        if quiz:
            expect(loc('.option')).to_have_count(3 if n == 3 else 0)
            expect(loc('.vectorToggle')).to_have_count(0)
        if not vectors:
            expect(loc('[data-source],[data-stop],[data-output]')).to_have_count(0)
            expect(loc('.stage')).not_to_contain_text('[')
            expect(loc('.stage')).not_to_contain_text('%')
            return
        expect(loc('[data-source]')).to_have_count(2*n)
        expect(loc('[data-stop]')).to_have_count(2*(3-n))
        expected = {1: ['river → [8, 0]', 'savings → [0, 8]'],
                    2: ['bank → [5, 2]', 'bank → [1, 6]'],
                    3: ['nearby → [4, 3]', 'nearby → [2, 5]']}
        expect(loc('[data-output] text')).to_have_text(expected[n])
        for name in ['river', 'savings']:
            assert loc('#'+name+' [data-source]').evaluate_all(
                'els=>els.map(e=>e.dataset.source)') == [name, 'bank', 'nearby'][:n]

    def replay_words():
        # Seek on the same paused clock as the learner. Nothing beyond the selected word plays.
        before = state()
        button('Replay').click()
        button('Pause').click()
        for seconds, expected in [(.4, [1,0,0]), (1.3, [1,1,0]), (2.1, [1,1,1])]:
            frame = loc('.drawing > svg').evaluate("""(svg,t) => {
              svg.setCurrentTime(t)
              return [...svg.querySelectorAll('.tokenTile > g')].map(g => +getComputedStyle(g).opacity)
            }""", seconds)
            assert frame == expected * (len(frame) // 3) and frame, frame
        button('Resume').click()
        assert state() == before

    p.goto(url)
    expect(loc('h1')).to_have_text('What does a model learn?')
    button('Words, tokens and IDs').click()
    button('Check').click()
    button('Review lesson').click()
    button('L03 · ' + fixture['title']).click()
    expect(loc('h1')).to_have_text(fixture['title'])
    expect(loc('.branches [aria-current]')).to_have_text(fixture['title'])
    p.evaluate('document.fonts.ready')
    assert p.url.endswith(report['route'])
    report['geometry'] = {s: loc(s).bounding_box() for s in
                          ['.sheet', '.stage', '.timeline', '.guide', '.objectives']}
    assert abs(report['geometry']['.stage']['height'] - 668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x'] - 243) <= 24
    assert abs(report['geometry']['.guide']['x'] - 1068) <= 24
    expect(loc('.guide [role=status], [data-output]')).to_have_count(0)
    expect(button('Look up “bank” in “river bank”')).to_be_visible()
    p.wait_for_timeout(300)
    capture('predict')
    loc('.option').last.click()
    expect(loc('.guide [role=status]')).to_contain_text('first word')
    loc('.tokenButton').first.press('Enter')
    expect(loc('.stage')).to_be_focused()
    expect(loc('[data-label] text')).to_have_text(['ID 17', '[2, 2]'] * 2)
    press('ArrowRight')
    expect(loc('[data-label] text')).to_have_text(['[2, 2] + [0, 2] = [2, 4]'] * 2)
    press('ArrowRight')
    expect(loc('[data-share]')).to_have_count(4)
    press('ArrowRight')
    expect(loc('[data-output] text')).to_have_text(['bank → [5, 2]', 'bank → [1, 6]'])
    press('r')
    p.wait_for_timeout(225)
    press('Space')
    expect(button('Resume')).to_be_visible()

    def frame():
        return loc('.drawing > svg').evaluate("""s => [s.getCurrentTime(),
          s.querySelector('animateMotion').parentElement.getCTM().f]""")

    start = frame()
    p.wait_for_timeout(1050)
    assert frame() == start and 0 < start[0] < .85, start
    press('Space')
    p.wait_for_timeout(125)
    assert frame()[1] > start[1]
    report['pause'] = 'Unchanged SVG time and position for 1050 ms, resumed travel'
    press('ArrowRight')
    expect(loc('[data-next-score] text')).to_have_text(['eroded · 5','closed · 2','eroded · 1','closed · 6'])
    press('ArrowRight')
    reading(1)
    expect(button('Previous word')).to_be_disabled()
    p.context.set_offline(True)
    button('Reveal next word').press('Enter')
    reading(2)
    button('Previous word').click()
    reading(1)
    button('Reveal next word').click()
    button('Reveal next word').click()
    reading(3)
    button('Start over').click()
    reading(1)
    button('Show vectors').click()
    reading(1, vectors=True)
    for n in [3, 1, 2, 3]:
        tile = loc('#river .tokenButton').nth(n-1)
        tile.press('Space')
        reading(n, vectors=True)
        expect(tile).to_be_focused()
        assert tile.evaluate("b=>b.matches(':focus-visible') && getComputedStyle(b).outlineWidth==='4px'")
        expect(loc('animateMotion')).to_have_count(2*n)
    assert p.url.endswith('/mask?position=3')
    button('Hide vectors').click()
    before = state()
    for _ in range(2):
        button('Replay').click()
        reading(3)
        assert before == state()
    p.context.set_offline(False)
    p.reload()
    reading(3)
    p.go_back()
    reading(2)
    p.go_forward()
    reading(3)
    replay_words()
    report['maskDesktop'] = sample(p)
    normal = loc('.drawing').text_content()
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animate,animateMotion')).to_have_count(0)
    button('Replay').click()
    assert normal == loc('.drawing').text_content()
    expect(loc('.staticReplay')).to_contain_text('river bank nearby')
    button('Transcript').click()
    expect(loc('dialog')).not_to_contain_text('[', use_inner_text=True)
    loc('dialog summary').filter(has_text='Show vector calculations').click()
    expect(loc('dialog')).to_contain_text('nearby [3, 4] at 50%')
    loc('dialog').get_by_role('button', name='Position 1').click()
    expect(loc('dialog')).to_be_visible()
    press('Escape')
    reading(1)
    expect(button('Transcript')).to_be_focused()
    button('Reveal next word').press('Enter')
    reading(2)
    button('Show vectors').click()
    reading(2, vectors=True)
    capture('vectors')
    button('Check').click()
    reading(1, quiz=True)
    button('Reveal next word').click()
    reading(2, quiz=True)
    capture('check-prefix')
    button('Transcript').click()
    expect(loc('dialog')).not_to_contain_text('flooded')
    press('Escape')
    button('Reveal next word').click()
    reading(3, quiz=True)
    expect(loc('.guide [role=status]')).to_have_count(0)
    capture('check')
    p.emulate_media(reduced_motion='no-preference')
    expect(button('Pause')).to_be_visible()
    replay_words()
    p.emulate_media(reduced_motion='reduce')
    assert state()['L03']['attempts'] == 0
    button('Previous word').click()
    reading(2, quiz=True)
    button('Reveal next word').click()
    reading(3, quiz=True)
    button('Reveal reasoning').click()
    expect(loc('.guide [role=status]')).to_contain_text(fixture['check']['answers'][1]['feedback'])
    assert state()['L03']['attempts'] == 0
    button('Start over').click()
    reading(1, quiz=True)
    button('Skip to question').click()
    expect(loc('.guide [role=status]')).to_have_count(0)
    for i in [0, 2, 1]:
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(fixture['check']['answers'][i]['feedback'])
        if i == 0:
            button('Try the mask again').click()
            reading(2)
            button('Check').click()
            reading(1, quiz=True)
            button('Skip to question').click()
            reading(3, quiz=True)
    button('Interview follow-up').click()
    expect(loc('dialog details p')).to_be_hidden()
    loc('dialog summary').click()
    expect(loc('dialog details p')).to_contain_text('Swap only')
    loc('dialog input').last.check()
    press('Escape')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L03 · Complete')
    expect(button('L04 · Predicting the next token')).to_be_visible()
    finished = state()
    assert finished['L03']['attempts'] == 3 and not finished['L03']['correct'] and finished['L03']['assisted'] == 3 and finished['L03']['selfScore'] == 3
    assert finished['L02']['attempts'] == 0 and finished['L01']['selfScore'] is None
    press('Escape')
    button('Replay').click()
    assert state() == finished
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(2)
    button('Review prerequisite · L02').click()
    expect(loc('h1')).to_have_text('Words, tokens and IDs')
    press('Control+k')
    loc('input[type=search]').fill('causal mask')
    loc('dialog .item').filter(has_text='L03').click()
    expect(loc('.guide h2')).to_have_text('A new clue')
    button('Practice').click()
    button('L03 · Quick check').click()
    button('Review lesson').click()
    button('Reset progress').click()
    button('Cancel').click()
    assert state()['L03']['attempts'] == 3
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    assert state()['L03']['viewed'] == []
    print('Navigation, playback, masking, assessment, interview and reset passed')

    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w, height=h))
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for variant in fixture['variants']:
                n = int(variant['id'])
                for step in variant['steps']:
                    key = step['key']
                    p.goto(url+'#/learn/L03/'+key+('' if n == 1 else f'?position={n}'))
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_have_text(step['transcript'])
                    expect(loc('.metric strong')).to_have_text([str(m['value']) for m in step['metrics']])
                    if key in ['mask','check']:
                        reading(n, quiz=key == 'check')
                        if w <= 390:
                            expect(loc('.wordControls button').last).to_be_in_viewport(ratio=1)
                            if key == 'mask':
                                expect(loc('.vectorToggle')).to_be_in_viewport(ratio=1)
                        if key == 'mask':
                            button('Show vectors').click()
                            reading(n, vectors=True)
                            bounds(p)
                            button('Hide vectors').click()
                    bounds(p)
                    report['layouts'] += 1
                    if w == 1363 and not dark and n == 2 and key in ['embed', 'position','match','attend','score','mask']:
                        capture(key)
                    if w == 1363 and key == 'mask' and ((dark and n == 3) or (not dark and n == 1)):
                        capture('dark' if dark else 'first')
                    if w == 390 and not dark and n == 2 and key == 'mask':
                        capture('phone')
        if w < 800:
            loc('.jumpGuide').click()
            expect(loc('#guide')).to_be_focused()
            expect(loc('.option').first).to_be_in_viewport()
            if w == 390:
                capture('phone-check')
        report['viewports'].append([w,h])
        print(w,h,'passed')

    p.goto(url+'#/learn/L03/mask')
    button('Preferences').click()
    p.get_by_label('Larger reading text').check()
    press('Escape')
    p.emulate_media(forced_colors='active')
    loc('#savings .tokenButton').last.click()
    reading(3)
    bounds(p)
    p.close()

    disk = browser.new_page(viewport=dict(width=390, height=844))
    disk.context.set_offline(True)
    disk.goto((root/'build/L03.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    disk.get_by_role('button',name='Mask',exact=True).click()
    disk.locator('#savings .tokenButton').last.click()
    expect(disk.locator('[data-masked=true]')).to_have_count(0)
    report['maskPhone'] = sample(disk)
    disk.close()

    limited = browser.new_page()
    limited.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error()}})")
    limited.goto(url+'#/learn/L03/mask?position=1')
    expect(limited.locator('.notice')).to_contain_text('session')
    limited.locator('#river .tokenButton').last.click()
    expect(limited.locator('[data-masked=true]')).to_have_count(0)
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
report['result'] = 'Passed browser assertions in checks/attention_browser.py'
(output / 'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
