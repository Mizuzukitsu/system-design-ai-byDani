"""C01 browser evidence. Build first and run with Python Playwright, jsonschema and Chromium."""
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
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence/C01'))
output.mkdir(exist_ok=True, parents=True)
fixture = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e',
    "import {lesson} from './fixtures/C01.ts'; console.log(JSON.stringify(lesson))"
], cwd=root))
Draft202012Validator(json.loads((root / 'fixtures/lesson.schema.json').read_text())).validate(fixture)
steps = fixture['variants'][0]['steps']
report = {
    'build': next((root / 'build/assets').glob('*.js')).name, 'platform': platform.platform(),
    'font': 'JetBrains Mono', 'fixture': 'C01 request-assembly v3', 'route': '#/learn/C01/overview',
    'themes': ['light', 'dark'], 'inputs': ['pointer', 'keyboard'],
    'motion': ['normal', 'reduced'], 'layouts': 0, 'viewports': [], 'disclosures': 0,
}


def exercise(browser, url):
    base = url + '#/learn/C01/'
    p = browser.new_page(viewport=dict(width=1363, height=936), reduced_motion='no-preference')
    p.set_default_timeout(5000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    loc = p.locator
    svg = loc('.drawing > svg')
    press = p.keyboard.press

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def visit(step, variant='all'):
        p.goto(base + step + ('' if variant == 'all' else '?fields=' + variant))
        expect(loc('.guide h2')).to_have_text(next(s['heading'] for v in fixture['variants']
            if v['id'] == variant for s in v['steps'] if s['key'] == step))
        p.evaluate("document.fonts.ready")

    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2')).records.C01")

    def capture(name, full=False):
        p.mouse.move(1, 1)
        p.screenshot(path=output / (name + '.png'), full_page=full)

    def content():
        return loc('.metrics, #description, .drawing text, .guide h2, .guide p, .idea').all_text_contents()

    def fits():
        bounds(p)
        overlaps = loc('.drawing text, .track span').evaluate_all("""ts=>{
            const boxes=ts.map(t=>t.getBoundingClientRect())
            return ts.filter((t,i)=>{
                const a=boxes[i]
                return a.width && boxes.slice(i+1).some(b=>b.width && a.left<b.right &&
                    a.right>b.left && a.top<b.bottom && a.bottom>b.top)
            }).map(t=>t.textContent)
        }""")
        assert not overlaps, (p.url,p.viewport_size,overlaps)
        assert not loc('.stage, .guide, .requestControls, dialog').evaluate_all(
            'els=>els.some(e=>e.scrollWidth>e.clientWidth+1)')
        assert not loc('.drawing text').evaluate_all("""els=>els.some(t=>{
            const b=t.getBoundingClientRect(), a=t.closest('svg').getBoundingClientRect()
            return b.x<a.x || b.right>a.right || b.y<a.y || b.bottom>a.bottom+1
        })"""), p.url

    p.goto(url + '#/learn/L07/check')
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('depends on context')
    button('C01 · ' + fixture['title']).click()
    expect(loc('h1')).to_have_text(fixture['title'])
    expect(p).to_have_url(base+'overview')
    p.evaluate('document.fonts.ready')
    report['geometry'] = {key: loc(key).bounding_box() for key in ['.sheet','.stage','.timeline','.guide']}
    assert abs(report['geometry']['.stage']['height']-668) <= 668*.08
    assert abs(report['geometry']['.sheet']['x']-243) <= 24
    assert abs(report['geometry']['.guide']['x']-1068) <= 24
    expect(loc('.intro')).to_contain_text('Context is')
    expect(loc('.drawing [data-part]')).to_have_count(8)
    assert loc('[data-part]').evaluate_all('rows => rows.map(row=>row.dataset.actor)') == [
        'app','app','app','user','model','app','model','user']
    expect(loc('.drawing')).to_contain_text('Outside context')
    p.wait_for_function("document.querySelector('.drawing svg').getCurrentTime()>.85")
    capture('overview')
    for key in ['overview','roles','tools','turns']:
        expect(p).to_have_url(base+key)
        expect(loc('.guide .option, .stage .metric')).to_have_count(0)
        assert not any(word in loc('main').text_content().lower()
                       for word in ('lunch','13:00','calendar','invite'))
        if key=='tools':
            expect(loc('[data-access=allow]')).to_contain_text('Fact returned')
            expect(loc('[data-access=deny]')).to_contain_text('No read runs')
        if key=='turns':
            expect(loc('.drawing')).to_contain_text('Selected history')
        press('ArrowRight')
    expect(p).to_have_url(base+'sources')
    expect(loc('.drawing')).to_contain_text('Superseded')
    expect(loc('.drawing')).to_contain_text('12:00 UTC')
    expect(loc('.drawing')).to_contain_text('13:00 UTC')
    press('ArrowRight')
    expect(p).to_have_url(base+'predict')
    assert all(t not in loc('.stage').text_content() for t in ('14:00','15:00'))
    expect(loc('.guide [role=status]')).to_have_count(0)
    loc('.option').first.press('Enter')
    expect(loc('.guide [role=status]')).to_contain_text('original 12:00 UTC')
    assert not state()['attempts']
    press('ArrowRight')
    expect(loc('[data-example="Old chat"]')).to_contain_text('14:00')
    expect(loc('[data-example="Latest invite"]')).to_contain_text('15:00')
    press('ArrowRight')
    expect(loc('#vault')).to_be_visible()
    button('Time zone').press('Enter')
    expect(button('Time zone')).to_be_focused()
    expect(loc('.metric strong')).to_have_text(['4','22'])
    expect(loc('[data-row=zone]')).to_contain_text('Left out')
    button('Open inspector').press('Enter')
    expect(loc('[data-row=zone]')).to_contain_text('Omitted')
    expect(loc('.drawing')).to_contain_text('6 + 6 + 5 + 5 = 22 tokens')
    p.reload()
    expect(loc('.metric strong')).to_have_text(['4','22'])
    button('Transcript').click()
    expect(loc('dialog')).to_contain_text('22 tokens')
    loc('dialog').get_by_role('button', name='Time zone').press('Space')
    expect(loc('dialog')).to_contain_text('6 + 6 + 5 + 2 + 5 = 24 tokens')
    expect(loc('.guide .idea')).to_contain_text('24 tokens')
    expect(loc('dialog').get_by_role('button', name='Time zone')).to_be_focused()
    press('Escape')
    expect(button('Transcript')).to_be_focused()
    p.go_back()
    expect(loc('.metric strong')).to_have_text(['4','22'])
    p.go_forward()
    expect(loc('.metric strong')).to_have_text(['5','24'])
    button('Reply').click()
    expect(loc('[data-result=time]')).to_have_count(1)
    expect(loc('[data-draft] text')).to_have_text(['Local time or ask', 'Question · lunch',
        'Start · 13:00 UTC', 'Offset · UTC+2', 'Tool · find event'])
    loc('.stage').focus()
    press('r')
    p.wait_for_function("document.querySelector('.drawing svg').getCurrentTime()>.24")
    press('Space')
    expect(button('Resume')).to_be_visible()
    packet = loc('.drawing circle[r="7"]').last
    frozen = packet.bounding_box()
    t = svg.evaluate('s=>s.getCurrentTime()')
    assert .20 < t < .85, t
    p.wait_for_timeout(1050)
    assert frozen == packet.bounding_box()
    assert abs(svg.evaluate('s=>s.getCurrentTime()')-t)<.01
    press('Space')
    p.wait_for_function("getComputedStyle(document.querySelector('[data-result]')).opacity==='1'")
    normal = content()
    record = state()
    for _ in range(2):
        button('Replay').click()
        p.wait_for_function("document.querySelector('.drawing svg').getCurrentTime()>1.1")
        assert content()==normal and state()==record
    button('Replay').click()
    button('Question').click()
    expect(loc('[data-result=held]')).to_be_visible()
    expect(loc('animateMotion')).to_have_count(0)
    expect(loc('.metric strong')).to_have_text(['0','0'])
    button('Question').click()
    button('Back').click()
    press('ArrowRight')
    expect(p).to_have_url(base+'reply')
    expect(loc('animateMotion')).to_have_count(1)
    p.emulate_media(reduced_motion='reduce')
    expect(loc('animateMotion, animate, animateTransform')).to_have_count(0)
    assert content()==normal and state()==record
    button('Replay').click()
    expect(loc('.staticReplay')).to_contain_text('15:00')
    button('Trace').click()
    expect(loc('#trace')).to_contain_text('lunch-v3')
    assert '13:00' not in loc('#trace').text_content()
    assert state()['attempts']==0
    for w,h in [(1363,936),(1440,900),(1024,768),(768,1024),(390,844),(320,680)]:
        p.set_viewport_size(dict(width=w,height=h))
        report['viewports'].append([w,h])
        for dark in [False, True]:
            if dark:
                button('Use dark theme').click()
            for step in steps:
                key=step['key']
                visit(key)
                expect(loc('#description')).to_have_text(step['transcript'])
                fits()
                report['layouts']+=1
                if w==1363 and not dark and key!='overview':
                    if key in ('overview','turns','tools'):
                        p.wait_for_function("document.querySelector('.drawing svg').getCurrentTime()>.85")
                    capture(key)
                if dark and w==1363 and key=='build':
                    capture('dark')
                if dark and w==390 and key in ('overview','tools','turns','predict','context','roles','build','reply','check'):
                    capture('phone-'+key)
                if w==320 and not dark and key=='inspect':
                    capture('narrow')
                if w in (1363,390):
                    summary=loc('.guide summary')
                    summary.press('Enter')
                    expect(loc('.guide details p').first).to_be_visible()
                    fits()
                    report['disclosures']+=1
                    if w==1363 and key=='inspect' and not dark:
                        capture('expanded',True)
                    if w==390 and key=='trace' and dark:
                        summary.evaluate("s=>s.scrollIntoView()")
                        capture('phone-detail')
                    button('Transcript').press('Enter')
                    expect(loc('dialog section')).to_contain_text(step['transcript'])
                    loc('dialog summary').press('Enter')
                    assert loc('dialog details p').all_inner_texts()==loc('.guide details p').all_inner_texts()
                    fits()
                    press('Escape')
                    expect(button('Transcript')).to_be_focused()
                    summary.press('Enter')
                assert state()['attempts']==0
            if dark:
                button('Use light theme').click()
        print('Layouts',w,'passed', flush=True)
    for w,h in [(320,680),(1363,936)]:
        p.set_viewport_size(dict(width=w,height=h))
        for variant in fixture['variants']:
            for step in variant['steps']:
                if step['key'] not in ('build','inspect','reply','trace','check'):
                    continue
                visit(step['key'],variant['id'])
                expect(loc('#description')).to_have_text(step['transcript'])
                if step['metrics']:
                    expect(loc('.metric strong')).to_have_text([str(m['value']) for m in step['metrics']])
                else:
                    expect(loc('.metric')).to_have_count(0)
                fits()
                if step['key']=='check':
                    assert not any(t in loc('.stage').text_content() for t in ['12:00','17:00','15:00'])
                    expect(loc('.requestControls')).to_have_count(0)
                if step['key']=='reply' and w==1363 and variant['id']=='question_invite_tool':
                    capture('missing-zone')
                report['layouts']+=1
        print('Selections',w,'passed', flush=True)
    visit('check')
    button('Reveal reasoning').press('Enter')
    expect(loc('.guide [role=status]')).to_contain_text('17:00')
    assert state()['attempts']==0
    for i,answer in enumerate(fixture['check']['answers']):
        loc('.guide .option').nth(i).press('Enter')
        expect(loc('.guide [role=status]')).to_contain_text(answer['feedback'])
    assert state()['attempts']==state()['assisted']==3 and not state()['correct']
    button('Interview follow-up').press('Enter')
    expect(loc('dialog')).to_contain_text('handbook')
    expect(loc('dialog .rehearsal details p').first).to_be_hidden()
    expect(loc('dialog input[type=radio]').first).to_be_hidden()
    assert loc('dialog').evaluate("d=>getComputedStyle(d,'::backdrop').backgroundColor").startswith('rgb(')
    capture('interview')
    loc('dialog summary').press('Enter')
    expect(loc('dialog details')).to_contain_text('synthetic chat')
    expect(loc('dialog input[type=radio]').first).to_be_visible()
    loc('dialog input').last.check()
    press('Escape')
    assert state()['selfScore']==3 and not state()['correct']
    button('Review lesson').click()
    expect(loc('dialog')).to_contain_text('C01 · Complete')
    expect(loc('dialog')).to_contain_text('the arithmetic was right')
    expect(loc('dialog')).to_contain_text('Both sentences are in context')
    button('C02 · System prompts and messages (preview)').click()
    expect(loc('dialog')).to_contain_text('Both are part of its context')
    press('Escape')
    button('Lesson notes & sources').click()
    expect(loc('dialog a')).to_have_count(len(fixture['sources']))
    press('Escape')
    press('Control+k')
    loc('input[type=search]').fill('request inspector')
    loc('dialog .item').filter(has_text='C01').press('Enter')
    expect(loc('dialog')).to_have_count(0)
    button('Preferences').click()
    loc('dialog input').first.check()
    press('Escape')
    p.emulate_media(forced_colors='active')
    for w,h in [(1363,936),(320,680)]:
        p.set_viewport_size(dict(width=w,height=h))
        for step in steps:
            visit(step['key'])
            fits()
    p.close()
    disk=browser.new_page(viewport=dict(width=390,height=844),reduced_motion='no-preference')
    disk.context.set_offline(True)
    disk.goto((root/'build/C01.html').as_uri())
    expect(disk.locator('h1')).to_have_text(fixture['title'])
    expect(disk.locator('[data-part]')).to_have_count(8)
    expect(disk.locator('.jumpGuide')).to_be_in_viewport()
    # Capture the opening before any step has been visited beyond the first one.
    disk.wait_for_function("document.querySelector('.drawing svg').getCurrentTime()>.85")
    disk.screenshot(path=output / 'first-phone.png')
    disk.locator('.track [aria-label=Build]').click()
    disk.get_by_role('button',name='Invite',exact=True).click()
    disk.locator('.track [aria-label=Reply]').click()
    expect(disk.locator('[data-result=lookup]')).to_have_count(1)
    report['phone']=sample(disk)
    disk.close()
    blocked=browser.new_page(viewport=dict(width=320,height=680))
    blocked.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error()}})")
    blocked.goto(base+'inspect?fields=question_invite')
    expect(blocked.locator('.notice')).to_contain_text('session')
    blocked.get_by_role('button',name='Time zone',exact=True).press('Enter')
    expect(blocked.locator('.metric strong')).to_have_text(['4','19'])
    blocked.locator('.track [aria-label=Check]').press('Enter')
    blocked.get_by_role('button',name='Reveal reasoning').press('Enter')
    blocked.locator('.guide .option').nth(1).press('Enter')
    expect(blocked.locator('.guide [role=status]')).to_contain_text('Correct with help')
    blocked.close()
    assert not errors,errors


with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler, directory=root/'build')) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as runtime:
        chromium=runtime.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        report['browser']='Chromium '+chromium.version
        exercise(chromium, f'http://127.0.0.1:{server.server_port}/')
        chromium.close()
    server.shutdown()
report['result']='Passed browser assertions in checks/request_browser.py'
(output/'results.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS')
