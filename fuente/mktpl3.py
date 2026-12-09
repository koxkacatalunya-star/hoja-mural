import sys, copy, re, zipfile, json
from docx import Document
from docx.oxml.ns import qn
from lxml import etree
spec_all=json.load(open(sys.argv[1])); tid=sys.argv[2]; src=sys.argv[3]; out=sys.argv[4]
spec=next(t for t in spec_all if t['id']==tid)
exec(open('/tmp/scripts/mktpl_common.py').read())
d=Document(src); body=d.element.body; kids=list(body)
paras=[e for e in kids if e.tag==qn('w:p')][:4]
tbl=next(e for e in kids if e.tag==qn('w:tbl'))
from docx.text.paragraph import Paragraph
for pi,items in enumerate(spec['hp']):
    par=Paragraph(paras[pi],None); runs=par.runs
    for it in items:
        ri,k=it[0],it[1]; mode=it[2] if len(it)>2 else ''
        r=runs[ri]
        if mode=='+': r.text=r.text.rstrip()+' {{%s}}'%k
        elif mode==' ': r.text=' {{%s}}'%k
        else: r.text='{{%s}}'%k
trs=tbl.findall(qn('w:tr'))
def cellref(tr):
    for tc in tr.findall(qn('w:tc'))[1:]:
        e=tc.find('.//'+qn('w:rPr'))
        if e is not None: return e
for row in spec['rows']:
    tr=trs[row['r']]; tcl=tr.findall(qn('w:tc')); ref=cellref(tr)
    for col in row['cols']:
        cellset(tcl[col['c']],'{{G%d_%d}}'%(row['r'],col['c']),ref)
for h in spec['head']:
    if h['k'].startswith('G'):
        r,c=map(int,h['k'][1:].split('_')); tc=trs[r].findall(qn('w:tc'))[c]; cellset(tc,'{{%s}}'%h['k'],cellref(trs[r]))
if spec.get('obs'):
    r,c=spec['obs']; tc=trs[r].findall(qn('w:tc'))[c]; cellset(tc,'{{OBS}}',cellref(trs[r]))
end=kids.index(tbl)
block=[copy.deepcopy(e) for e in kids[kids.index(paras[0]):end+1]]
finish(d,body,kids,block,out)
