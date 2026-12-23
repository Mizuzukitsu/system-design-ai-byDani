"""L06 browser checks. Run after npm run build with Python Playwright and jsonschema."""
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
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L06'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L06.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
report = {
    'build': next((root / 'build/assets').glob('*.js')).name, 'platform': platform.platform(),
    'font': 'JetBrains Mono', 'fixture': 'L06 request-timing v3', 'route': '#/learn/L06/predict',
    'themes': ['light', 'dark'], 'viewports': [], 'layouts': 0,
}
lesson_reference = re.compile(r'\b(?:L0[1-5]|lesson\s+0?[1-5]|(?:previous|earlier|last) lesson)\b', re.I)


def exercise(browser, url):
    p = browser.new_page(viewport=dict(width=1363, height=936), reduced_motion='no-preference')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    loc = p.locator
    press = p.keyboard.press
    svg = loc('.drawing > svg')

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2')).records")

    def capture(name):
        p.mouse.move(1, 1)
        p.screenshot(path=output / (name + '.png'), full_page=True)

    def content():
        return loc('.metrics, #description, .drawing text, .guide h2, .guide p, .idea').all_text_contents()

    def seek(seconds):
        svg.evaluate('(s,t) => {s.pauseAnimations(); s.setCurrentTime(t)}', seconds)

    def fills():
        return loc('[data-gap]').evaluate_all('cells => cells.map(c => getComputedStyle(c).fill)')

    def compare(run):
        expected = {
            'original': (['400', '0.8 s'], [200], [600]),
            'double': (['800', '1.2 s'], [200, 200], [600, 1000]),
            'queue': (['400', '1.2 s'], [200, 600], [600, 600]),
        }
        metrics, queues, prefills = expected[run]
        expect(loc('.metric strong')).to_have_text(metrics)
        expect(loc('[data-gap]')).to_have_count(20 * len(queues))
        assert loc('[data-queue]').evaluate_all('a=>a.map(e=>+e.dataset.queue)') == queues
        assert loc('[data-prefill]').evaluate_all('a=>a.map(e=>+e.dataset.prefill)') == prefills
        widths = loc('[data-gap="1"]').evaluate_all('a=>a.map(e=>e.getBBox().width)')
        assert min(widths) == max(widths)

    p.goto(url)
    expect(loc('h1')).to_have_text('What does a model learn?')
    button('From tokens to a reply').click()
    button('Check').click()
    button('Review lesson').click()
    button('L06 · ' + fixture['title']).click()
    expect(loc('h1')).to_have_text(fixture['title'])
    assert p.url.endswith(report['route'])
    p.evaluate('document.fonts.ready')
    expect(loc('.guide [role=status]')).to_have_count(0)
    expect(loc('#description')).not_to_contain_text('prefill')
    expect(loc('.intro')).to_contain_text(fixture['objective'])
    expect(loc('#description')).to_contain_text(fixture['objective'])
    report['geometry'] = {s: loc(s).bounding_box() for s in
                          ['.sheet', '.stage', '.timeline', '.guide', '.objectives']}
    assert abs(report['geometry']['.stage']['height'] - 668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x'] - 243) <= 24
    assert abs(report['geometry']['.guide']['x'] - 1068) <= 24
    seek(1)
    capture('predict')
    loc('.option').first.press('Enter')
    expect(loc('.guide [role=status]')).to_contain_text('Fewer tokens')
    loc('.option').last.press('Space')
    expect(loc('.guide [role=status]')).to_contain_text('same chat')
    press('ArrowRight')
    expect(loc('.track [aria-current]')).to_have_attribute('aria-label', 'Queue')
    expect(loc('.metric strong')).to_have_text(['0.2 s','0'])
    expect(loc('[data-first], [data-prefill]')).to_have_count(0)
    seek(1)
    capture('wait')
    press('ArrowRight')
    expect(loc('.track [aria-current]')).to_have_attribute('aria-label', 'Prefill')
    expect(loc('.metric strong')).to_have_text(['0.8 s','1'])
    seek(.4)
    expect(loc('[data-first]')).to_have_css('opacity','0')
    expect(loc('[data-result]')).to_have_css('opacity','0')
    seek(.91)
    expect(loc('[data-first]')).to_have_css('opacity','1')
    expect(loc('[data-result]')).to_have_text('At')
    capture('prefill')
    button('Next · KV cache').click()
    expect(loc('.track [aria-current]')).to_have_attribute('aria-label', 'KV cache')
    expect(loc('.metric strong')).to_have_text(['0.8 s','1'])
    expect(loc('[data-gap]')).to_have_count(0)
    expect(loc('[data-result]')).to_have_text('400 positions')
    for t in (0, .45, 1):
        seek(t)
        expect(loc('[data-result]')).to_have_css('opacity','1')
        expect(loc('[data-first]')).to_have_css('opacity','1')
    capture('cache')
    loc('.stage').focus()
    press('ArrowRight')
    expect(loc('.metric strong')).to_have_text(['0.85 s','2'])
    expect(loc('[data-gap]')).to_have_count(1)
    seek(.45)
    bounds(p)
    expect(loc('[data-result]')).to_have_css('opacity','1')
    expect(loc('[data-next]')).to_have_css('opacity','0')
    at_x = loc('[data-result] text').evaluate('t => t.getStartPositionOfChar(0).x')
    seek(.95)
    bounds(p)
    expect(loc('[data-next]')).to_have_css('opacity','1')
    assert loc('[data-result] text').evaluate('t => t.getStartPositionOfChar(0).x') == at_x
    expect(loc('[data-result]')).to_have_text('At noon')
    capture('decode')
    button('Reply').click()
    expect(loc('[data-gap]')).to_have_count(20)
    expect(loc('[data-token]')).to_have_count(21)
    # From “At” onward each additional visible token must have exactly one elapsed gap.
    for i in range(21):
        seek(i*.18 + .09)
        shown = loc('[data-token]').evaluate_all('ts=>ts.filter(t=>getComputedStyle(t).opacity==="1").length')
        assert shown == i+1, (i, shown)
        assert fills().count('rgb(255, 251, 243)') == 20-i
        if i == 10:
            capture('halfway')
    capture('reply')
    button('Short reply').click()
    expect(loc('.metric strong')).to_have_text(['0.8 s','3'])
    expect(loc('[data-gap]')).to_have_count(2)
    expect(loc('[data-reply]')).to_have_attribute('data-reply','At noon.')
    seek(1)
    capture('short')
    p.reload()
    expect(loc('[data-gap]')).to_have_count(2)
    button('Compare').click()
    expect(loc('.stage .timingControls')).to_be_visible()
    compare('original')
    loc('.option').first.click()
    expect(loc('.guide [role=status]')).to_contain_text('wait stays fixed')
    loc('.option').last.click()
    expect(loc('.guide [role=status]')).to_contain_text('more input')
    button('Double input').click()
    compare('double')
    button('Back').click()
    expect(loc('[data-gap]')).to_have_count(2)
    button('Transcript').click()
    loc('dialog .timingControls button').first.click()
    expect(loc('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    expect(loc('[data-gap]')).to_have_count(20)
    button('Compare').click()
    compare('double')
    button('Original').click()
    compare('original')
    button('Double input').press('Enter')
    compare('double')
    seek(.8)
    expect(loc('#run-1 [data-first]')).to_have_css('opacity','0')
    seek(1.21)
    expect(loc('#run-1 [data-first]')).to_have_css('opacity','1')
    svg.evaluate('s=>s.unpauseAnimations()')
    loc('.stage').focus()
    before = state()
    press('r')
    p.wait_for_timeout(350)
    press('Space')
    expect(button('Resume')).to_be_visible()
    clock = 's=>[s.getCurrentTime(), s.querySelector("[data-clock]").cx.animVal.value]'
    frozen = svg.evaluate(clock)
    assert 0 < frozen[0] < 2.2 and frozen[1] > 0
    p.wait_for_timeout(1050)
    assert svg.evaluate(clock) == frozen
    report['paused'] = dict(waitMs=1050, timeSeconds=frozen[0], position=frozen[1])
    press('Space')
    p.wait_for_timeout(100)
    assert svg.evaluate(clock)[1] > frozen[1]
    press('r')
    assert state() == before and before['L06']['attempts'] == 0
    seek(2.3)
    settled = content()
    capture('double')
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animate, animateMotion, animateTransform, set')).to_have_count(0)
    assert content() == settled
    button('Replay').click()
    expect(loc('.staticReplay')).to_contain_text('0.4 s later')
    assert state() == before
    button('Transcript').click()
    expect(loc('dialog')).to_contain_text('800 input tokens')
    loc('dialog .timingControls button').last.press('Enter')
    expect(loc('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    compare('queue')
    expect(loc('dialog')).to_have_count(0)
    capture('queue')
    p.go_back()
    compare('double')
    p.go_forward()
    compare('queue')
    p.reload()
    compare('queue')
    press('ArrowLeft')
    expect(loc('[data-token]')).to_have_count(21)
    press('ArrowRight')
    compare('queue')
    button('Original').click()
    compare('original')
    p.emulate_media(reduced_motion='no-preference')
    for change in ['Double input', 'Longer queue', 'Original','Double input']:
        button(change).click()
        button('Replay').click()
    button('Batch').click()
    expect(loc('[data-gap]')).to_have_count(0)
    expect(loc('.metric strong')).to_have_text(['10 s','1 s'])
    expect(loc('.guide [role=status]')).to_have_count(0)
    seek(1.3)
    capture('batch')
    loc('.option').last.click()
    expect(loc('.guide [role=status]')).to_contain_text('3 replies/s')
    loc('.option').first.click()
    expect(loc('.guide [role=status]')).to_contain_text('within budget')
    button('Back').click()
    compare('double')
    report['desktop'] = sample(p)
    button('Check').click()
    expect(loc('.metric strong')).to_have_text(['0.8 s','11'])
    expect(loc('.drawing')).to_contain_text('20 tokens/s')
    expect(loc('.guide [role=status], [data-gap]')).to_have_count(0)
    expect(loc('.stage')).not_to_contain_text('1.3 s')
    seek(1)
    capture('check')
    button('Transcript').click()
    expect(loc('dialog section')).to_have_count(1)
    expect(loc('dialog')).not_to_contain_text('20 gaps')
    expect(loc('dialog')).not_to_contain_text('1.3 s')
    press('Escape')
    expect(button('Transcript')).to_be_focused()
    button('Reveal reasoning').click()
    expect(loc('.guide [role=status]')).to_contain_text('0.8 s + 0.5 s = 1.3 s')
    assert state()['L06']['attempts'] == 0
    for i, answer in enumerate(fixture['check']['answers']):
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(answer['feedback'])
        if i == 0:
            button('Count the gaps again').click()
            expect(loc('[data-gap]')).to_have_count(20)
            button('Check').click()
            expect(loc('.guide [role=status]')).to_have_count(0)
    button('Interview follow-up').click()
    expect(loc('dialog details p')).to_be_hidden()
    loc('dialog summary').press('Enter')
    expect(loc('dialog details p')).to_contain_text('KV memory')
    loc('dialog input').last.check()
    press('Escape')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L06 · Complete')
    expect(button('L07 · Choosing a model')).to_be_visible()
    finished = state()
    assert finished['L06']['attempts'] == 3 and not finished['L06']['correct'] and finished['L06']['assisted'] == 3
    assert finished['L06']['selfScore'] == 3 and finished['L05']['attempts'] == 0
    press('Escape')
    button('Replay').click()
    assert state() == finished
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(3)
    expect(loc('dialog')).not_to_contain_text(lesson_reference)
    button('How tokens form a reply').click()
    expect(loc('h1')).to_have_text('From tokens to a reply')
    press('Control+k')
    loc('input[type=search]').fill('time to first token')
    loc('dialog .item').filter(has_text='L06').click()
    expect(loc('.guide h2')).to_have_text('When does the reply finish?')
    button('Predict').click()
    button('Practice').click()
    button('L06 · Quick check').click()
    expect(loc('.guide [role=status]')).to_have_count(0)
    loc('.progress').click()
    button('Reset progress').click()
    button('Cancel').click()
    assert state()['L06']['attempts'] == 3
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    assert state()['L06']['viewed'] == []
    print('Playback, experiments, history, progress and check passed', flush=True)

    p.emulate_media(reduced_motion='reduce')
    report['firstMarkerX'] = {}
    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w,height=h))
        report['viewports'].append([w,h])
        markers = {}
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for variant in fixture['variants']:
                run = variant['id']
                for step in variant['steps']:
                    key = step['key']
                    suffix = '' if run == 'original' else '?run=' + run
                    p.goto(url+'#/learn/L06/'+key+suffix)
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_have_text(step['transcript'])
                    copy = loc('.intro, .drawing, .guide').all_text_contents()
                    assert not lesson_reference.search(' '.join(copy)), (key, run, copy)
                    if key == 'compare':
                        compare(run.split('_')[0])
                    if key == 'reply':
                        expect(loc('[data-token]')).to_have_count(3 if run.endswith('_short') else 21)
                    if key in ['prefill','cache','decode','reply','compare']:
                        markers[key+'-'+run] = round(loc('[data-first]').first.bounding_box()['x'])
                    expect(loc('animate, animateMotion, animateTransform, set')).to_have_count(0)
                    bounds(p)
                    report['layouts'] += 1
                    if w == 1363 and dark and key == 'compare' and run == 'queue':
                        capture('dark')
                    if w == 390 and not dark and run == 'original' and key in ['predict', 'cache','decode','reply','check']:
                        capture('phone-'+key)
                    if w == 320 and not dark and key == 'compare' and run == 'double':
                        capture('narrow')
                    if w == 320 and dark and key == 'batch' and run == 'original':
                        capture('dark-batch')
        report['firstMarkerX'][w] = [min(markers.values()), max(markers.values())]
        assert max(markers.values()) - min(markers.values()) <= 1, markers
        print(w,h,'passed', flush=True)

    button('Preferences').click()
    loc('dialog input').first.check()
    press('Escape')
    p.goto(url+'#/learn/L06/compare')
    button('Double input').click()
    compare('double')
    bounds(p)
    button('Guide').click()
    expect(loc('.guide')).to_be_focused()
    p.emulate_media(forced_colors='active')
    button('Longer queue').click()
    compare('queue')
    bounds(p)
    p.context.set_offline(True)
    button('Original').click()
    compare('original')
    p.close()

    disk = browser.new_page(viewport=dict(width=390, height=844))
    disk.context.set_offline(True)
    disk.goto((root/'build/L06.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    disk.get_by_role('button',name='Compare',exact=True).click()
    disk.get_by_role('button', name='Double input').click()
    expect(disk.locator('[data-gap]')).to_have_count(40)
    report['phone'] = sample(disk)
    disk.close()

    limited = browser.new_page()
    limited.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error()}})")
    limited.goto(url+'#/learn/L06/compare?run=queue')
    expect(limited.locator('.notice')).to_contain_text('session')
    limited.locator('.timingControls button').first.click()
    expect(limited.locator('.metric strong')).to_have_text(['400','0.8 s'])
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
report['result'] = 'Passed browser assertions in checks/timing_browser.py'
(output / 'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
