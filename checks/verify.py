"""Run with Python 3, PyYAML and jsonschema. Local read-only documentation checks."""
from pathlib import Path
from collections import Counter
import json, math, re
import yaml
from jsonschema import Draft202012Validator
R=Path(__file__).resolve().parents[1]
def read(p):return (R/p).read_text(encoding="utf-8")
def verify(value,message):
    if not value: raise ValueError(message)
def headings(target):
    return {re.sub(r'[^a-z0-9 -]','',x.lower()).replace(' ','-') for x in re.findall(r'^#{1,6} (.+)$',target.read_text(),re.M)}
def checklinks():
    n=0
    for f in R.rglob('*.md'):
        if any(part in {'.git', '.venv', 'node_modules', 'dist', 'public'} for part in f.relative_to(R).parts):
            continue
        for path in re.findall(r'\[[^\]\n]+\]\(([^)\n]+)\)',f.read_text()):
            if path.startswith('https://'):continue
            base,_,anchor=path.partition('#')
            t=(f.parent/base).resolve() if base else f.resolve()
            verify(R in t.parents and t.is_file(),f'{f} -> {t}')
            if anchor:verify(anchor in headings(t),f'{f} -> {path}')
            n+=1
    print('Local links and anchors checked',n)
def content():
    rows=re.findall(r'^\| \[([A-Z]\d\d) · (.*?)\]\(([^)]+)\) \| (.*?) \| (.*?) \|$',read('CURRICULUM.md'),re.M)
    expect=[c+str(i).zfill(2) for c,k in zip('LCAREP',[7,10,13,8,8,2]) for i in range(1,k+1)]
    verify([r[0] for r in rows]==expect,'Catalogue IDs or order')
    verify(len(list(R.glob('lessons/*/*.md')))==46,'Lesson count')
    seen=set()
    for code,title,p,prereqs,objective in rows:
        unit=read(p)
        verify(unit.startswith('# '+code+' · '+title),code+' heading')
        verify(prereqs=='Entry' or set(prereqs.split())<=seen,code+' missing or forward prerequisite')
        if not code.startswith('P'):
            for item in [objective,'## Start with the problem','## Explain the mechanism','## Build the interactive example','## Check understanding','<summary>Answer and reasoning</summary>','## Interview follow-up','## Continue','**Technical references**']:
                verify(item in unit,code+' missing '+item)
            verify(unit.count('SOURCES.md#')>=2,code+' references')
        else:
            for item in ['mermaid','<details>','Senior extension','Transfer exercise','Rubric.md']:
                verify(item in unit,code+' missing '+item)
        seen.add(code)
    print('Units by section in dependency order',dict(Counter(v[0] for v in expect)))
    refs=re.findall(r'^### ([A-Z0-9]+)\n\n\[.*?\]\((https://[^)]+)\)',read('SOURCES.md'),re.M)
    verify(len(refs)==len(dict(refs))==88,'Source register')
    print('Source IDs with HTTPS destinations',len(refs))
    skills=list(R.glob('skills/*/SKILL.md'))
    verify(len(skills)==5,'Skills count')
    for f in skills:
        meta=yaml.safe_load(f.read_text().split('---',2)[1])
        verify(meta['name']==f.parent.name and re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*',meta['name']) and len(meta['name'])<=64,f.name)
        verify(10<len(meta['description'])<=1024,meta['name'])
    print('Local skill names and YAML descriptions',len(skills))
def fixture():
    sc=json.loads(read('fixtures/lesson.schema.json'))
    f=json.loads(read('fixtures/C04.json'))
    Draft202012Validator.check_schema(sc)
    Draft202012Validator(sc).validate(f)
    verify(sum(a['correct'] for a in f['check']['answers'])==1,'Answer key')
    verify([v['id'] for v in f['variants']]==['allow','deny'],'Branches')
    for v in f['variants']:
        steps=v['steps']
        ok=v['id']=='allow'
        verify([s['key'] for s in steps]=='ask propose check execute return answer'.split(),'Steps')
        verify([s['metrics'][0]['value'] for s in steps]==[0,1,1,1,1,2],'Turns')
        verify([s['metrics'][1]['value'] for s in steps]==[0]*3+[int(ok)]*3,'Reads')
        verify(sum(e['target']=='calendar' for s in steps for e in s['events'])==int(ok),'Calendar calls')
        verify(all('call_7' in steps[i]['transcript'] for i in (1,4)),'Paired call')
    print('Fixture schema, answer key and 12 semantic states checked')
    l01=json.loads(read('fixtures/L01.json'))
    Draft202012Validator(sc).validate(l01)
    verify(sum(a['correct'] for a in l01['check']['answers'])==1,'L01 answer key')
    isolated,saved=l01['variants']
    verify(isolated['steps'][:3]==saved['steps'][:3],'Profile must not affect earlier requests')
    for variant in l01['variants']:
        steps=variant['steps']
        verify(len({s['key'] for s in steps})==len(steps),'L01 unique route keys')
        for i,step in enumerate(steps[:-1]):
            metrics={m['name']:m['value'] for m in step['metrics']}
            verify(metrics['Weight updates']==0,'Inference must preserve weights')
            verify(metrics['Model requests']==min(i,2),'Profile comparison must not add requests')
            expected=int(variant['id']=='saved' and i>=3)
            verify(metrics['Profile facts supplied to B']==expected,'B must include exactly the selected profile facts')
    print('L01 schema, assessment and profile-isolation invariants checked')
def examples():
    # Independently calculated expected values for the authored fixtures.
    exps=[math.exp(math.log(x)) for x in (6,3,1)]
    probs=[v/sum(exps) for v in exps]
    scores=Counter()
    for rank in ['ABC','BCD']:
        for i,k in enumerate(rank,1): scores[k]+=1/(10+i)
    cases=[(probs[0],.6),(probs[1],.3),(probs[2],.1),(.8+20/20,1.8),
           (4/96,.041666667),(6000-300,5700),(1500+500+3000+2500+900-8000,400),
           (max(300,500)+200,700),(300+500+200,1000),(100*4,400),(100*3*1000,300000),
           (len(set('AB')&set('BC'))/2,.5),(scores['B'],.17424242),(scores['C'],.16025641),
           (2/4,.5),(2/3,.666666667),(1-(1-.8)**3,.992),(.8**3,.512),(83+5,88),(83+9,92),
           (60000*12/86400*12,100),(720000*2*(1200+4*150)/1e6,2592),(36000/86400*10*72,300),
           (300/.75,400),(36000*4*(8000+4*500)/1e6,1440),(24/30,.8),(24/40,.6)]
    for actual,expected in cases:verify(math.isclose(actual,expected,abs_tol=1e-7),str((actual,expected)))
    verify(list(k for k,v in scores.most_common())==list('BCAD'),'Fused ranking')
    print('Reference calculations',len(cases),'plus ranking')
if __name__=='__main__':
    checklinks();content();fixture();examples()
    print('PASS for documentation structure and listed calculations only.')

