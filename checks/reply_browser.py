"""Run after npm run build with Python Playwright, Chromium and jsonschema."""
import json
import os
import platform
import subprocess
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from jsonschema import Draft202012Validator
from playwright.sync_api import expect, sync_playwright

from diagram import Handler, bounds, sample

root = Path(__file__).resolve().parents[1]
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'L05'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/L05.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
report = {
    'build': next((root / 'build/assets').glob('*.js')).name, 'platform': platform.platform(),
    'font': 'JetBrains Mono', 'fixture': 'L05 reply-stream v3', 'route': '#/learn/L05/predict',
    'themes': ['light', 'dark'], 'viewports': [], 'layouts': 0,
}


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

    def read_rows():
        return loc('[data-input]').evaluate_all('rows => rows.map(row => row.dataset.input)')

    def content():
        return loc('.metrics, #description, .drawing text, .guide h2, .guide p, .idea').all_text_contents()

    def ending(name):
        label, reply, status, counts = {
            'end': ('End token', 'At noon.', 'Complete', ['3', '2']),
            'limit': ('Limit to 2', 'At noon', 'Token limit', ['2', '1']),
            'drop': ('Disconnect', 'At noon.', 'Unknown', ['3', '2']),
        }[name]
        expect(loc('.stage .replyControls [aria-pressed=true]')).to_have_text(label)
        expect(loc('[data-reply] text')).to_have_text(reply)
        expect(loc('[data-outcome] text')).to_have_text(status)
        expect(loc('.metric strong')).to_have_text(counts)
        expect(loc('[data-choice="END"]')).to_have_count(int(name == 'end'))
        expect(loc('[data-message]')).to_have_count(int(counts[1]))
        assert read_rows() == ['What time?', 'What time? At', 'What time? At noon',
                               'What time? At noon.'][:{'end': 4, 'drop': 3, 'limit': 2}[name]]

    p.goto(url)
    expect(loc('h1')).to_have_text('What does a model learn?')
    button('Predicting the next token').click()
    button('Check').click()
    button('Review lesson').click()
    button('L05 · ' + fixture['title']).click()
    expect(loc('h1')).to_have_text(fixture['title'])
    expect(loc('.branches [aria-current]')).to_have_text(fixture['title'])
    p.evaluate('document.fonts.ready')
    assert p.url.endswith(report['route'])
    report['geometry'] = {s: loc(s).bounding_box() for s in
                          ['.sheet', '.stage', '.timeline', '.guide', '.objectives']}
    assert abs(report['geometry']['.stage']['height'] - 668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x'] - 243) <= 24
    assert abs(report['geometry']['.guide']['x'] - 1068) <= 24
    expect(loc('.guide [role=status], [data-input]')).to_have_count(0)
    expect(loc('.metrics')).not_to_contain_text('Text events')
    expect(loc('#prompt')).to_contain_text('Your prompt')
    expect(loc('#prompt')).to_contain_text('First reply token')
    expect(loc('#prompt')).to_contain_text('one space')
    expect(loc('#description')).to_contain_text('space followed by “At”')
    loc('.option').last.press('Enter')
    expect(loc('.guide [role=status]')).to_contain_text('typing effect')
    loc('.option').first.click()
    expect(loc('.guide [role=status]')).to_contain_text('second prediction')
    loc('.stage').focus()
    press('ArrowRight')
    expect(loc('[data-choice] text')).to_have_text(['At', '?'])
    assert read_rows() == ['What time?', 'What time? At']
    expect(loc('#model')).to_contain_text('One token = space + At')
    expect(loc('[data-payload]')).to_have_attribute('data-payload', ' At')
    press('ArrowRight')
    expect(loc('[data-choice] text')).to_have_text(['At', 'noon', '?'])
    expect(loc('[data-message]')).to_have_count(0)
    assert read_rows()[-1] == 'What time? At noon'
    press('ArrowRight')
    expect(loc('[data-message]')).to_have_attribute('data-message', ' At noon')
    expect(loc('[data-payload]')).to_have_attribute('data-payload', ' At noon')
    expect(loc('[data-reply]')).to_have_attribute('data-reply', 'At noon')
    expect(loc('.drawing')).to_contain_text('The app hides the first space')
    expect(loc('.metric strong')).to_have_text(['2', '1'])
    press('r')
    p.wait_for_timeout(240)
    press('Space')
    expect(button('Resume')).to_be_visible()

    def frame():
        return loc('.drawing > svg').evaluate("""s => [s.getCurrentTime(),
             s.querySelector('animateMotion').parentNode.getCTM().e]""")

    start = frame()
    expect(loc('[data-reply]')).to_have_css('opacity', '0')
    p.wait_for_timeout(1050)
    assert frame() == start and 0 < start[0] < .85, start
    press('Space')
    expect(loc('[data-reply]')).to_have_css('opacity', '1')
    assert frame()[1] > start[1]
    report['pause'] = {'timeSeconds': start[0], 'unchangedForMs': 1050}
    capture('stream')
    before = state()
    for _ in range(2):
        button('Replay').click()
    assert state() == before
    report['desktop'] = sample(p)
    normal = content()
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animate, animateMotion, animateTransform')).to_have_count(0)
    expect(button('Pause')).to_have_count(0)
    assert content() == normal
    button('Replay').click()
    expect(loc('.staticReplay')).to_contain_text('text event 1')
    assert state() == before
    p.emulate_media(reduced_motion='no-preference')
    button('Next · Token 3').click()
    expect(loc('[data-choice] text')).to_have_text(['At', 'noon', '.'])
    expect(loc('[data-outcome] text')).to_have_text('In progress')
    # Freeze the SVG clock on either side of the prediction and delivery.
    def seek(seconds):
        loc('.drawing > svg').evaluate('(s,t) => {s.pauseAnimations(); s.setCurrentTime(t)}', seconds)

    seek(.4)
    expect(loc('[data-choice]').last).to_have_css('opacity', '0')
    expect(loc('[data-message]').last).to_have_css('opacity', '0')
    seek(1.3)
    expect(loc('[data-choice]').last).to_have_css('opacity', '1')
    expect(loc('[data-message]').last).to_have_css('opacity', '1')
    expect(loc('[data-previous-reply]')).to_have_css('opacity', '1')
    expect(loc('[data-reply]')).to_have_css('opacity', '0')
    seek(2)
    expect(loc('[data-previous-reply]')).to_have_css('opacity', '0')
    expect(loc('[data-reply]')).to_have_css('opacity', '1')
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animateMotion, [data-previous-reply]')).to_have_count(0)
    button('Next · Finish').click()
    ending('end')
    button('Limit to 2').press('Enter')
    expect(button('Limit to 2')).to_be_focused()
    ending('limit')
    assert p.url.endswith('finish?ending=limit')
    p.reload()
    ending('limit')
    button('Back').click()
    expect(loc('[data-choice] text')).to_have_text(['At', 'noon'])
    expect(loc('.drawing')).to_contain_text('2-token limit reached')
    button('Finish').click()
    ending('limit')
    button('Disconnect').press('Space')
    ending('drop')
    p.go_back()
    ending('limit')
    p.go_forward()
    ending('drop')
    button('Transcript').click()
    expect(loc('dialog section')).to_have_count(6)
    expect(loc('dialog section').last).to_contain_text('Completion is unknown')
    loc('dialog .replyControls button').first.click()
    expect(loc('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    ending('end')
    p.emulate_media(reduced_motion='no-preference')
    button('Disconnect').click()
    ending('drop')
    before_drop = state()

    def plug_distance():
        return loc('[data-plug]').evaluate_all('''plugs => {
            const [r, l] = plugs.map(p => p.getBoundingClientRect())
            // The reduced-motion transcript resizes the stage. Compare in SVG units.
            return (r.left - l.right) / plugs[0].ownerSVGElement.getScreenCTM().a
        }''')

    seek(.5)
    expect(loc('[data-waiting]')).to_have_css('opacity', '1')
    expect(loc('[data-lost]')).to_have_css('opacity', '0')
    expect(loc('[data-break]')).to_have_css('opacity', '0')
    expect(loc('[data-reply]')).to_have_css('opacity', '1')
    assert plug_distance() <= 0
    capture('waiting')
    seek(1.2)
    midway = plug_distance()
    assert midway > 0
    p.wait_for_timeout(1050)
    assert plug_distance() == midway
    seek(1.7)
    expect(loc('[data-waiting]')).to_have_css('opacity', '0')
    expect(loc('[data-break]')).to_have_css('opacity', '1')
    expect(loc('[data-lost]')).to_have_css('opacity', '1')
    expect(loc('[data-lost]')).to_contain_text('No final status')
    expect(loc('[data-reply] text')).to_have_text('At noon.')
    assert plug_distance() > midway
    report['disconnect'] = {'pausedGapSvgUnits': midway, 'settledGapSvgUnits': plug_distance(), 'unchangedForMs': 1050}
    # Resume the underlying clock after manual seeking and try the same ending again.
    loc('.drawing > svg').evaluate('s => s.unpauseAnimations()')
    button('Disconnect').click()
    expect(loc('[data-waiting]')).to_have_css('opacity', '1')
    expect(loc('[data-lost]')).to_have_css('opacity', '1')
    assert state() == before_drop
    p.emulate_media(reduced_motion='reduce')
    expect(loc('[data-waiting], animate, animateMotion, animateTransform, set')).to_have_count(0)
    ending('drop')
    expect(loc('[data-lost]')).to_be_visible()
    reduced_gap = plug_distance()
    assert abs(reduced_gap - report['disconnect']['settledGapSvgUnits']) < .01, (reduced_gap, report['disconnect'])
    p.emulate_media(reduced_motion='no-preference')
    for name in ['Replay', 'Disconnect', 'End token', 'Limit to 2', 'Replay', 'Disconnect']:
        button(name).click()
    p.wait_for_timeout(1100)
    ending('drop')
    expect(loc('animateMotion')).to_have_count(0)
    button('End token').click()
    ending('end')
    expect(loc('#disconnect')).to_have_count(0)
    normal = content()
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animateMotion')).to_have_count(0)
    assert content() == normal
    button('Disconnect').click()
    button('Next · Recover').click()
    expect(loc('.guide h2')).to_have_text('After Disconnect')

    def recovery(server, app, reply, counts, action):
        expect(loc('[data-server] [data-status]').last).to_have_attribute('data-status', server)
        expect(loc('[data-app] [data-status]').last).to_have_attribute('data-status', app)
        expect(loc('[data-app] [data-status]').last.locator(':scope > text')).to_have_text(reply)
        expect(loc('.metric strong')).to_have_text(counts)
        expect(loc('.recoveryAction')).to_have_text(action)

    for name in ['Finished', 'Generating', 'Cancelled']:
        button(name).press('Enter')
        recovery(name, 'Unknown', ['At noon.'], ['0','0'], 'Look up R7')
        expect(loc('[data-missing]')).to_contain_text('No final status')
        expect(loc('[data-lookup], animate, animateMotion, animateTransform, set')).to_have_count(0)
    button('Transcript').click()
    expect(loc('dialog section')).to_have_count(1)
    expect(loc('dialog section')).to_contain_text('cancels generation')
    loc('dialog .recoveryAction').click()
    expect(loc('dialog')).to_be_visible()
    p.keyboard.press('Escape')
    recovery('Cancelled', 'Cancelled', ['At noon.'], ['1','0'], 'Retry as R8')
    p.emulate_media(reduced_motion='no-preference')
    button('Retry as R8').click()
    recovery('Finished', 'Complete', ['At 12:00.'], ['1','1'], 'Reset')

    def active_label(actor, value):
        text = loc(actor + ' text').filter(has_text=value)
        expect(text.locator('..')).to_have_css('opacity','1')

    seek(.4)
    active_label('#server','Server · R7')
    active_label('#app','App · R7')
    seek(1.2)
    active_label('#server','Server · R8')
    active_label('#app','App · R7')
    seek(2)
    active_label('#app','App · R8')
    button('Finished').click()
    seek(1.1)
    expect(loc('[data-missed-confirmation]')).to_have_css('opacity','1')
    recovery('Finished', 'Unknown', ['At noon.'], ['0','0'], 'Look up R7')
    button('Look up R7').press('Enter')
    recovery('Finished', 'Complete', ['At noon.'], ['1','0'], 'Reset')
    expect(button('Reset')).to_be_focused()
    expect(loc('.idea')).to_contain_text('interrupted')
    seek(.45)
    expect(loc('[data-app] [data-before]')).to_have_css('opacity','1')
    expect(loc('[data-lookup] > g').last).to_have_css('opacity','0')
    seek(1.3)
    expect(loc('[data-lookup] > g').last).to_have_css('opacity','1')
    expect(loc('[data-app] [data-before]')).to_have_css('opacity','1')
    capture('returning')
    seek(2)
    expect(loc('[data-app] [data-before]')).to_have_css('opacity','0')
    expect(loc('[data-app] > g').last).to_have_css('opacity','1')
    button('Generating').click()
    seek(.3)
    expect(loc('[data-server] tspan').first).to_have_css('opacity','0')
    seek(1.6)
    expect(loc('[data-server] tspan').last).to_have_css('opacity','1')
    button('Look up R7').click()
    recovery('Generating', 'In progress', ['At noon.'], ['1','0'], 'Check again')
    button('Check again').click()
    recovery('Finished', 'Complete', ['At noon.', 'Bring ID.'], ['2','0'], 'Reset')
    seek(1.3)
    expect(loc('[data-app] [data-before]')).to_contain_text('In progress')
    expect(loc('[data-app] > g').last).to_have_css('opacity','0')
    seek(2)
    expect(loc('[data-app] > g').last).to_have_css('opacity','1')
    before = state()
    assert before['L05']['attempts'] == 0
    expect(loc('.drawing > svg')).to_have_count(1)
    loc('.drawing > svg').evaluate('s => s.unpauseAnimations()')
    report['recovery'] = sample(p)
    assert state() == before
    p.reload()
    recovery('Finished', 'Complete', ['At noon.', 'Bring ID.'], ['2','0'], 'Reset')
    p.emulate_media(reduced_motion='reduce')
    expect(loc('[data-before], animate, animateMotion, animateTransform, set')).to_have_count(0)
    recovery('Finished', 'Complete', ['At noon.', 'Bring ID.'], ['2','0'], 'Reset')
    button('Reset').click()
    recovery('Generating', 'Unknown', ['At noon.'], ['0','0'], 'Look up R7')
    button('Back').click()
    ending('drop')
    button('Check').click()
    expect(loc('[data-envelope]')).to_have_count(2)
    expect(loc('[data-choice], [data-outcome], .guide [role=status]')).to_have_count(0)
    button('Transcript').click()
    expect(loc('dialog section')).to_have_count(1)
    expect(loc('dialog')).not_to_contain_text('noon')
    press('Escape')
    expect(button('Transcript')).to_be_focused()
    button('Reveal reasoning').click()
    expect(loc('.guide [role=status]')).to_contain_text('tokenizer')
    assert state()['L05']['attempts'] == 0
    for i, answer in enumerate(fixture['check']['answers']):
        loc('.option').nth(i).click()
        expect(loc('.guide [role=status]')).to_contain_text(answer['feedback'])
        if i == 0:
            button('Replay the first message').click()
            expect(loc('[data-message]')).to_have_count(1)
            button('Check').click()
            expect(loc('.guide [role=status]')).to_have_count(0)
    button('Interview follow-up').click()
    expect(loc('dialog details p')).to_be_hidden()
    loc('dialog summary').press('Enter')
    expect(loc('dialog details p')).to_contain_text('request ID')
    loc('dialog input').last.check()
    press('Escape')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('L05 · Complete')
    expect(button('L06 · Where the time goes')).to_be_visible()
    finished = state()
    assert finished['L05']['attempts'] == 3 and not finished['L05']['correct'] and finished['L05']['assisted'] == 3
    assert finished['L05']['selfScore'] == 3 and finished['L04']['attempts'] == 0
    press('Escape')
    button('Replay').click()
    assert state() == finished
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(2)
    button('Review prerequisite · L04').click()
    expect(loc('h1')).to_have_text('Predicting the next token')
    press('Control+k')
    loc('input[type=search]').fill('EOS')
    loc('dialog .item').filter(has_text='L05').click()
    expect(loc('.guide h2')).to_have_text('Count the tokens')
    button('Predict').click()
    button('Practice').click()
    button('L05 · Quick check').click()
    expect(loc('.guide [role=status]')).to_have_count(0)
    loc('.progress').click()
    button('Reset progress').click()
    button('Cancel').click()
    assert state()['L05']['attempts'] == 3
    button('Reset progress').click()
    button('Clear progress').click()
    expect(loc('h1')).to_have_text('What does a model learn?')
    assert state()['L05']['viewed'] == []
    print('Navigation, diagram, playback, progress and assessment passed')

    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w, height=h))
        for dark in [True,False]:
            button('Use dark theme' if dark else 'Use light theme').click()
            for variant in fixture['variants']:
                run = variant['id']
                for step in variant['steps']:
                    key = step['key']
                    # The eight recovery states are independent of Finish. Test each layout once.
                    if key == 'recover':
                        if run.split('_')[0] != 'drop':
                            continue
                        case = step['frame']['recovery']
                    elif '_' in run:
                        continue
                    p.goto(url+'#/learn/L05/'+key+('' if run == 'end' else '?ending='+run))
                    expect(loc('.guide h2')).to_have_text(step['heading'])
                    expect(loc('#description')).to_have_text(step['transcript'])
                    expect(loc('.metric strong')).to_have_text([str(m['value']) for m in step['metrics']])
                    if key == 'finish':
                        ending(run)
                        if w <= 390:
                            expect(loc('.replyControls button').last).to_be_in_viewport(ratio=1)
                    if key == 'recover':
                        expect(loc('.recoveryControls button')).to_have_count(4)
                        if w <= 390:
                            action = loc('.recoveryAction').bounding_box()
                            assert action['y']+action['height'] <= loc('.mobileControls').bounding_box()['y']
                        if w == 1363 and not dark:
                            capture('recover-' + case)
                        if w == 320 and not dark and case == 'running':
                            capture('phone-recover')
                        if w == 390 and dark and case == 'longer':
                            capture('dark-recovered')
                    bounds(p)
                    report['layouts'] += 1
                    if w == 1363 and not dark:
                        if key == 'finish':
                            capture(run)
                        elif run == 'end' and key != 'stream':
                            capture(key)
                    if w == 1363 and dark and key == 'finish' and run == 'drop':
                        capture('dark')
                    if w == 390 and not dark and run == 'end' and key == 'finish':
                        capture('phone')
                    if w == 320 and not dark and run == 'drop' and key == 'finish':
                        capture('phone-drop')
                    if w == 390 and not dark and run == 'end' and key == 'first':
                        capture('phone-first')
                    if w == 320 and not dark and run == 'limit' and key == 'finish':
                        capture('narrow')
        if w < 800:
            p.goto(url+'#/learn/L05/check')
            loc('.jumpGuide').click()
            expect(loc('#guide')).to_be_focused()
            expect(loc('.option').first).to_be_in_viewport()
            if w == 390:
                capture('phone-check')
        report['viewports'].append([w,h])
        print(w,h,'passed')

    p.goto(url+'#/learn/L05/finish')
    button('Preferences').click()
    p.get_by_label('Larger reading text').check()
    press('Escape')
    p.emulate_media(forced_colors='active')
    button('Limit to 2').click()
    ending('limit')
    bounds(p)
    p.context.set_offline(True)
    button('Disconnect').click()
    ending('drop')
    p.close()

    disk = browser.new_page(viewport=dict(width=390, height=844))
    disk.context.set_offline(True)
    disk.goto((root/'build/L05.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    disk.locator('.track button').nth(3).click()
    expect(disk.locator('[data-message]')).to_have_attribute('data-message', ' At noon')
    report['phone'] = sample(disk)
    disk.close()

    limited = browser.new_page()
    limited.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error()}})")
    limited.goto(url+'#/learn/L05/finish?ending=drop')
    expect(limited.locator('.notice')).to_contain_text('session')
    limited.locator('.replyControls button').first.click()
    expect(limited.locator('[data-outcome] text')).to_have_text('Complete')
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
report['result'] = 'Passed browser assertions in checks/reply_browser.py'
(output / 'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
