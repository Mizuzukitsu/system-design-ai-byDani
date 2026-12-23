"""Cross-lesson audit. Build first, then run with Python Playwright and Chromium."""
import json
import os
import subprocess
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
output = Path(os.environ.get('EVIDENCE_DIR', root / 'evidence' / 'LLM'))
output.mkdir(exist_ok=True, parents=True)
start = (root / 'build/L01.html').as_uri() + '#/learn/'
course = json.loads(subprocess.check_output([
    'node', '--experimental-strip-types', '--input-type=module', '-e', """
    import {lessons} from './src/lessons.ts'
    import {fresh} from './fixtures/recall.ts'
    const solution = problem => problem.answers.findIndex(a=>a.correct)
    const result = {}
    for(const [id,{lesson,readings}] of Object.entries(lessons)) {
      result[id] = {
        steps: lesson.variants[0].steps.map(s=>[s.key,s.heading,readings[s.key].title]),
        check:solution(lesson.check), fresh:solution(fresh[id]),
        answer:lesson.check.answers[solution(lesson.check)].feedback
      }
    }
    console.log(JSON.stringify(result))
    """
], cwd=root))
report = {'build': next((root/'build/assets').glob('*.js')).name, 'passes': []}


def exercise(browser, width, height, dark):
    p = browser.new_page(viewport=dict(width=width, height=height), reduced_motion='reduce')
    p.context.set_offline(True)
    p.set_default_timeout(4000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    loc = p.locator
    press = p.keyboard.press

    def button(name):
        return p.get_by_role('button', name=name, exact=True)

    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('ai-systems.v2'))")

    def fit(selector):
        problems = loc(selector).evaluate_all("""nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1)
            .map(n=>[n.className,n.scrollWidth,n.clientWidth])""")
        assert not problems, (width, p.url, problems)

    def capture(name):
        p.mouse.move(1, 1)
        p.screenshot(path=output / f'{width}-{name}.png')

    def check_backdrop():
        colour = loc('dialog').evaluate("d=>getComputedStyle(d,'::backdrop').backgroundColor")
        assert colour.startswith('rgb('), ('Previous lesson visible through practice', colour)

    def practice():
        if not button('Practice').is_visible():
            button('Course').press('Enter')
        button('Practice').press('Enter')
        expect(loc('#modal-heading')).to_have_text('Practice')
        fit('dialog, .practiceRow')

    p.goto(start+'L01/predict')
    if dark:
        button('Use dark theme').click()
    p.evaluate('document.fonts.ready')
    if width == 390:
        expect(loc('.jumpGuide')).to_be_in_viewport(ratio=1)
        capture('L01-predict')
    count = 0
    for lesson, data in course.items():
        for key, heading, title in data['steps']:
            path = lesson+'/'+key
            p.goto(start+path)
            expect(loc('.guide h2')).to_have_text(heading)
            reading = loc('.guide .diagramReading')
            expect(reading.locator('summary')).to_have_text(title)
            before = state()['records'][lesson]['attempts']
            if width in (1363, 390) and path in ('L03/match','L03/attend','L03/score','L01/check','L02/check','L07/check'):
                capture(path.replace('/', '-'))
            if path == 'L01/compare':
                switch = p.get_by_role('switch')
                switch.press('Enter')
                expect(loc('.guide h2')).to_have_text(heading)
                expect(loc('.current td').first).to_have_text('off')
                switch.press('Enter')
                expect(loc('.current td').first).to_have_text('on')
            if path in ('L03/match','L03/score'):
                # An unresolved colour variable inherits the foreground, losing contrast.
                labels = loc('.drawing [data-label]').filter(has_text='savings bank')
                expect(labels).to_have_count(1)
                assert labels.evaluate("""g=>getComputedStyle(g.querySelector('rect:nth-child(2)')).fill
                    === 'rgb(255, 224, 166)'""")
            if path == 'L04/softmax':
                labels = loc('[data-conversion]')
                expect(labels).to_have_text(['≈ 1.79 → 6','≈ 1.10 → 3','0 → 1'])
                boxes = labels.evaluate_all('els=>els.map(e=>e.getBoundingClientRect())')
                assert all(a['right']+8 < b['left'] for a,b in zip(boxes,boxes[1:]))
                if width == 390:
                    capture('L04-softmax')
            if width < 800:
                loc('.jumpGuide').press('Enter')
                expect(loc('#guide')).to_be_focused()
            reading.locator('summary').press('Enter')
            expect(reading.locator('p').first).to_be_visible()
            expected = reading.locator('p').all_inner_texts()
            assert expected and all(expected)
            fit('main, .guide, .guide .diagramReading, .answers')
            if key == 'check':
                expect(loc('.guide [role=status]')).to_have_count(0)
                assert data['answer'] not in loc('main').text_content()
            button('Transcript').press('Enter')
            detail = loc('dialog .diagramReading')
            expect(detail.locator('summary')).to_have_text(title)
            detail.locator('summary').press('Enter')
            expect(detail.locator('p').first).to_be_visible()
            assert detail.locator('p').all_inner_texts() == expected, path
            fit('dialog, dialog .diagramReading')
            if key == 'check':
                expect(loc('dialog section')).to_have_count(1)
                text = loc('dialog').text_content() + loc('.stage').text_content()
                assert data['answer'] not in text
                for hidden in {
                    'L01':['Weight updates','Names in B','Nickname = Jo','Fixed weights'],
                    'L02':['ID 9', '4 tokens','[4, 7, 9'],
                    'L03':['flooded'], 'L04':['Sample café'], 'L05':['At noon'],
                    'L06':['1.3 s','10 gaps'], 'L07':['Neither qualifies','2.1 s'],
                    'C01':['17:00','12:00','15:00'],
                }[lesson]:
                    assert hidden not in text, (lesson, hidden)
                if width == 1363 and lesson == 'L02':
                    capture('L02-transcript')
            if path == 'L03/mask':
                for position, clue in [(3,'[4, 3]'), (2,'[5, 2]')]:
                    loc('dialog').get_by_role('button',name=f'Position {position}').press('Enter')
                    expect(detail).to_contain_text(clue)
                    expect(reading).to_contain_text(clue)
                    assert detail.locator('p').all_inner_texts() == reading.locator('p').all_inner_texts()
            press('Escape')
            expect(button('Transcript')).to_be_focused()
            expect(loc('animate, animateMotion')).to_have_count(0)
            assert state()['records'][lesson]['attempts'] == before == 0
            count += 1
        print(width, lesson, 'readings passed')
    assert count == sum(len(unit['steps']) for unit in course.values())
    for lesson, data in course.items():
        p.goto(start+lesson+'/check'+('?position=3' if lesson=='L03' else ''))
        expect(loc('.guide .answers')).to_be_visible()
        button('Reveal reasoning').press('Enter')
        expect(loc('.guide [role=status]')).to_contain_text(data['answer'])
        assert state()['records'][lesson]['attempts'] == 0
        p.reload()
        expect(loc('.guide .practiceNote')).to_be_visible()
        loc('.guide .option').nth(data['check']).press('Enter')
        expect(loc('.guide [role=status]')).to_contain_text('Correct with help')
        record = state()['records'][lesson]
        assert record['attempts'] == record['assisted'] == 1 and not record['correct']
        button('Try a fresh problem').press('Enter')
        expect(loc('dialog .answers')).to_be_visible()
        check_backdrop()
        fit('dialog, dialog .answers')
        if lesson == 'L03' and width == 390:
            capture('L03-fresh')
        loc('dialog .option').nth(data['fresh']).press('Enter')
        expect(loc('dialog [role=status]')).to_contain_text('Correct ·')
        record = state()['records'][lesson]
        assert record['correct'] and record['assisted'] == 1 and record['attempts'] == 2
        press('Escape')
        expect(button('Revisit the second problem')).to_be_visible()
    p.goto(start+'L07/check')
    expect(loc('h1')).to_have_text('Choosing a model')
    before = state()['records']
    button('Review lesson').press('Enter')
    expect(loc('dialog')).to_contain_text('1 with help')
    button('LLM recall').press('Enter')
    expect(loc('dialog')).to_contain_text('Why can shorter input improve time to first token')
    for index, name in enumerate(['Ticket history','Buffering']):
        check_backdrop()
        expect(button(name)).to_have_attribute('aria-pressed','true')
        expect(loc('dialog details p').first).to_be_hidden()
        if width == 1363 and not index:
            capture('recall')
        loc('dialog summary').press('Enter')
        expect(loc('dialog details p').first).to_be_visible()
        fit('dialog, dialog .diagramReading')
        button(str(index+2)).press('Enter')
        expect(loc('dialog [role=status]')).to_contain_text(f'{index+2} / 3')
        press('Escape')
        p.reload()
        practice()
        if index == 0:
            button('LLM recall').press('Enter')
    assert state()['recall'] == {'support':2,'buffering':3}
    assert state()['records'] == before
    button('L03 · Fresh problem').press('Enter')
    expect(loc('dialog .practiceNote')).to_be_visible()
    press('Escape')
    button('Preferences').press('Enter')
    button('View progress').press('Enter')
    button('Reset progress').press('Enter')
    button('Clear progress').press('Enter')
    expect(loc('.guide h2')).to_have_text('Will it remember you?')
    assert state()['recall'] == {'support':None,'buffering':None}
    assert all(not any(r['seen'].values()) for r in state()['records'].values())
    assert not errors, errors
    p.close()
    report['passes'].append(dict(width=width,height=height,dark=dark,readings=count,checks=len(course),
                                 fresh=len(course),recall=2,reset=True,reduced_motion=True,offline=True))
    print(width, 'PASS')


with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    report['browser'] = 'Chromium ' + chromium.version
    for viewport in [(1363,936,False),(390,844,True),(320,680,False)]:
        exercise(chromium, *viewport)
    blocked = chromium.new_page()
    blocked.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    blocked.goto(start+'L01/check')
    expect(blocked.locator('.notice')).to_contain_text('Storage unavailable')
    blocked.get_by_role('button',name='Reveal reasoning').click()
    blocked.get_by_role('button',name='Replay').click()
    blocked.locator('.guide .option').nth(course['L01']['check']).click()
    expect(blocked.locator('.guide [role=status]')).to_contain_text('Correct with help')
    report['session_only'] = True
    chromium.close()
    (output/'results.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PASS')
