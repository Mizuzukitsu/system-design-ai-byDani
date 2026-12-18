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
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L04'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L04.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
report = {
    'build': next((root / 'build/assets').glob('*.js')).name, 'platform': platform.platform(),
    'font': 'JetBrains Mono', 'fixture': 'L04 token-distribution v2', 'route': '#/learn/L04/predict',
    'themes': ['light', 'dark'], 'viewports': [], 'layouts': 0,
}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def bounds(page):
    problems = page.locator('.drawing').evaluate("""s => {
      const area = s.getBoundingClientRect()
      const items = [...s.querySelectorAll('[data-label], [data-art], [data-tile], [data-share], [data-tick], [data-ticket]')]
      const boxes = items.map(t => t.getBoundingClientRect())
      const issues = []
      if (document.documentElement.scrollWidth > innerWidth || document.querySelector('main').scrollWidth > innerWidth)
        issues.push('page overflow')
      for (const [i,a] of boxes.entries()) {
        if (a.left < area.left-1 || a.right > area.right+1 || a.top < area.top-1 ||
            a.bottom > area.bottom+1) issues.push(['clipped', i, a, area])
        for (const b of boxes.slice(i+1)) {
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            issues.push(['overlap', items[i].textContent, a, b])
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
          await new Promise(resolve => setTimeout(resolve, 1200))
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

    def chances(t=1):
        values = {1: ['60%', '30%', '10%'], .5: ['78.3%', '19.6%', '2.2%'],
                  2: ['47.3%', '33.4%', '19.3%']}
        expect(loc('[data-share] text')).to_have_text(values[t])

    def comparison(t):
        chances(t)
        expect(loc('[data-tick]')).to_have_text({
            1: ['0.60', '0.90'], .5: ['0.783', '0.978'], 2: ['0.473', '0.807']
        }[t])
        expect(loc('[data-rule] text')).to_have_text(
            ['Sample → ' + ('park' if t == .5 else 'café'), 'Greedy → park'])
        expect(loc('.stage .distributionControls [aria-pressed=true]')).to_have_text(str(t))
        # Measure actual geometry, independently of labels or rounded percentages.
        ranges = loc('[data-range] rect').evaluate_all('els => els.map(e=>e.getBoundingClientRect())')
        pin = loc('[data-draw] circle').bounding_box()
        x = pin['x'] + pin['width']/2
        width = ranges[-1]['right'] - ranges[0]['left']
        assert abs((x - ranges[0]['left'])/width - .72) < .00001
        weights = [n ** (1/t) for n in (6, 3, 1)]
        for segment, weight in zip(ranges, weights):
            assert abs(segment['width']/width - weight/sum(weights)) < .00001

    p.goto(url)
    expect(loc('h1')).to_have_text('What does a model learn?')
    button('How context changes meaning').click()
    button('Check').click()
    button('Review lesson').click()
    button('L04 · ' + fixture['title']).click()
    expect(loc('h1')).to_have_text(fixture['title'])
    expect(loc('.branches [aria-current]')).to_have_text(fixture['title'])
    p.evaluate('document.fonts.ready')
    assert p.url.endswith(report['route'])
    report['geometry'] = {s: loc(s).bounding_box() for s in
                          ['.sheet', '.stage', '.timeline', '.guide', '.objectives']}
    assert abs(report['geometry']['.stage']['height'] - 668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x'] - 243) <= 24
    assert abs(report['geometry']['.guide']['x'] - 1068) <= 24
    expect(loc('.guide [role=status], [data-share], #results')).to_have_count(0)
    p.wait_for_timeout(300)
    capture('predict')
    loc('.option').first.press('Enter')
    expect(loc('.guide [role=status]')).to_contain_text('other places')
    loc('.option').last.click()
    expect(loc('.guide [role=status]')).to_contain_text('different choices')
    loc('.stage').focus()
    press('ArrowRight')
    expect(loc('[data-score] [data-label] text')).to_have_text(['≈ 1.79', '≈ 1.10', '0'])
    expect(loc('.guide .idea')).to_contain_text('Softmax compares')
    expect(loc('.drawing')).not_to_contain_text('ln(')
    press('ArrowRight')
    chances()
    expect(loc('.intro')).to_contain_text('Softmax turns scores into probabilities')
    expect(loc('.metrics')).not_to_contain_text('Temperature')
    assert loc('[data-ticket]').evaluate_all('els => els.map(e=>e.dataset.ticket)') == [
        'park'] * 6 + ['cafe'] * 3 + ['pier']
    expect(loc('.calculation p').first).to_be_hidden()
    loc('.calculation summary').press('Enter')
    expect(loc('.calculation p').first).to_be_visible()
    expect(loc('.calculation')).to_contain_text('exp(ln(6)) = 6')
    loc('.calculation summary').press('Space')
    expect(loc('.calculation p').first).to_be_hidden()
    loc('.stage').focus()
    press('ArrowRight')
    expect(loc('[data-output] text')).to_have_text('Sample → At the café')
    expect(loc('.guide .idea')).to_contain_text('Temperature controls')
    expect(loc('.metrics')).not_to_contain_text('Temperature')
    press('r')
    p.wait_for_timeout(220)
    press('Space')
    expect(button('Resume')).to_be_visible()

    def frame():
        return loc('.drawing > svg').evaluate("""s => [s.getCurrentTime(),
          s.querySelector('[data-draw] circle').getCTM().f]""")

    start = frame()
    expect(loc('#results')).to_have_css('opacity', '0')
    p.wait_for_timeout(1050)
    assert frame() == start and 0 < start[0] < .7, start
    press('Space')
    p.wait_for_timeout(850)
    assert frame()[1] > start[1]
    expect(loc('#results')).to_have_css('opacity', '1')
    report['pause'] = {'timeSeconds': start[0], 'unchangedForMs': 1050}
    capture('sample')
    before = state()
    for _ in range(2):
        button('Replay').click()
    assert state() == before
    report['desktop'] = sample(p)
    def content():
        return loc('.metrics, #description, .drawing text, .guide h2, .guide p, .idea').all_text_contents()

    normal = content()
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animate, animateMotion, animateTransform')).to_have_count(0)
    expect(button('Pause')).to_have_count(0)
    assert content() == normal
    button('Replay').click()
    expect(loc('.staticReplay')).to_contain_text('second range')
    assert state() == before
    button('Greedy').press('Enter')
    expect(button('Greedy')).to_be_focused()
    expect(loc('[data-output] text')).to_have_text('Greedy → At the park')
    expect(loc('[data-draw] text')).to_have_text('0.72 unused')
    chances()
    button('Next · Tune').click()
    comparison(1)
    expect(loc('.intro')).to_contain_text('Temperature controls')
    expect(loc('.calculation p').first).to_be_hidden()
    loc('.calculation summary').click()
    expect(loc('.calculation p').first).to_contain_text('Divide each score')
    loc('.calculation summary').click()
    button('0.5').press('Space')
    comparison(.5)
    assert p.url.endswith('temperature?run=greedy_low')
    p.reload()
    comparison(.5)
    button('2').click()
    comparison(2)
    p.go_back()
    comparison(.5)
    p.go_forward()
    comparison(2)
    button('Transcript').click()
    expect(loc('dialog')).to_contain_text('0.807')
    loc('dialog .distributionControls button').first.click()
    comparison(.5)
    button('Back').click()
    expect(button('Greedy')).to_have_attribute('aria-pressed','true')
    button('Sampling').click()
    button('Tune').click()
    comparison(.5)
    button('1').click()
    comparison(1)
    p.emulate_media(reduced_motion='no-preference')
    button('Decode').click()
    for name in ['Replay', 'Greedy', 'Sampling', 'Greedy', 'Tune', '2', '0.5', 'Check']:
        button(name).click()
    p.wait_for_timeout(900)
    chances()
    expect(loc('animateMotion, [data-output], [data-draw], .guide [role=status]')).to_have_count(0)
    expect(loc('[data-rule] text')).to_have_text(['Sample → ?', 'Greedy → ?'])
    button('Transcript').click()
    expect(loc('dialog section')).to_have_count(1)
    expect(loc('dialog')).not_to_contain_text('0.90')
    press('Escape')
    expect(button('Transcript')).to_be_focused()
    capture('check')
    button('Reveal reasoning').click()
    expect(loc('.guide [role=status]')).to_contain_text('0.90')
    assert state()['L04']['attempts'] == 0
    for i in [0, 2, 1]:
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(fixture['check']['answers'][i]['feedback'])
        if i == 0:
            button('Try the draw again').click()
            expect(loc('[data-output] text')).to_have_text('Sample → At the café')
            button('Check').click()
            expect(loc('.guide [role=status]')).to_have_count(0)
    button('Interview follow-up').click()
    expect(loc('dialog details p')).to_be_hidden()
    loc('dialog summary').click()
    expect(loc('dialog details p')).to_contain_text('Repeat each prompt')
    loc('dialog input').last.check()
    press('Escape')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L04 · Complete')
    expect(loc('dialog')).to_contain_text('L05 · From tokens to a reply (preview)')
    finished = state()
    assert finished['L04']['attempts'] == 3 and finished['L04']['correct'] and finished['L04']['selfScore'] == 3
    assert finished['L03']['attempts'] == 0 and finished['L03']['selfScore'] is None
    press('Escape')
    for _ in range(2):
        button('Replay').click()
    assert state() == finished
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(2)
    button('Review prerequisite · L03').click()
    expect(loc('h1')).to_have_text('How context changes meaning')
    press('Control+k')
    loc('input[type=search]').fill('cumulative draw')
    loc('dialog .item').filter(has_text='L04').click()
    expect(loc('.guide h2')).to_have_text('Which places win?')
    button('Predict').click()
    button('Practice').click()
    button('L04 · Quick check').click()
    expect(loc('.guide [role=status]')).to_have_count(0)
    loc('.progress').click()
    button('Reset progress').click()
    button('Cancel').click()
    assert state()['L04']['attempts'] == 3
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    assert state()['L04']['viewed'] == []
    print('Navigation, controls, playback, progress and assessment passed')

    p.emulate_media(reduced_motion='reduce')
    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w, height=h))
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for variant in fixture['variants']:
                run = variant['id']
                for step in variant['steps']:
                    key = step['key']
                    p.goto(url+'#/learn/L04/'+key+('' if run == 'sample' else '?run='+run))
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_have_text(step['transcript'])
                    expect(loc('.metric strong')).to_have_text([
                        str(m['value'])+('%' if m['unit']=='percent' else '') for m in step['metrics']])
                    if key == 'temperature':
                        comparison(variant['settings']['temperature'])
                    if key in ['decode','temperature'] and w <= 390:
                        expect(loc('.distributionControls button').last).to_be_in_viewport(ratio=1)
                    bounds(p)
                    report['layouts'] += 1
                    if w == 1363 and not dark and run == 'sample' and key in ['scores','softmax']:
                        capture(key)
                    if w == 1363 and not dark and run == 'greedy' and key == 'decode':
                        capture('greedy')
                    if w == 1363 and run == 'sample_low' and key == 'temperature':
                        capture('dark' if dark else 'cool')
                    if w == 390 and not dark and run == 'sample' and key == 'decode':
                        capture('phone')
                    if w == 390 and not dark and run == 'sample' and key == 'softmax':
                        capture('phone-softmax')
                    if w == 1363 and not dark and run == 'sample' and key == 'temperature':
                        capture('temperature')
                    if w == 320 and not dark and run == 'sample_high' and key == 'temperature':
                        capture('narrow')
        if w < 800:
            loc('.jumpGuide').click()
            expect(loc('#guide')).to_be_focused()
            expect(loc('.option').first).to_be_in_viewport()
            if w == 390:
                capture('phone-check')
        report['viewports'].append([w,h])
        print(w,h,'passed')

    p.goto(url+'#/learn/L04/temperature')
    button('Preferences').click()
    p.get_by_label('Larger reading text').check()
    press('Escape')
    p.emulate_media(forced_colors='active')
    button('0.5').click()
    comparison(.5)
    bounds(p)
    p.context.set_offline(True)
    button('2').click()
    comparison(2)
    p.close()

    disk = browser.new_page(viewport=dict(width=390, height=844))
    disk.context.set_offline(True)
    disk.goto((root/'build/L04.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    disk.locator('.track button').nth(3).click()
    expect(disk.locator('[data-output] text')).to_contain_text('At the café')
    report['phone'] = sample(disk)
    disk.close()

    limited = browser.new_page()
    limited.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error()}})")
    limited.goto(url+'#/learn/L04/temperature?run=sample_low')
    expect(limited.locator('.notice')).to_contain_text('session')
    limited.locator('.distributionControls button').last.click()
    expect(limited.locator('[data-rule=sample] text')).to_contain_text('café')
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
report['result'] = 'Passed browser assertions in checks/distribution_browser.py'
(output / 'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
