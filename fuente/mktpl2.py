import sys, copy, re, zipfile
from docx import Document
from docx.oxml.ns import qn
from lxml import etree
src, out = sys.argv[1], sys.argv[2]
d = Document(src)
def settext(par, text, ref_rpr=None):
    rpr=None
    for r in par.findall(qn('w:r')):
        if r.find(qn('w:rPr')) is not None:
            rpr=copy.deepcopy(r.find(qn('w:rPr'))); break
    if rpr is None and ref_rpr is not None: rpr=copy.deepcopy(ref_rpr)
    for r in list(par):
        if r.tag!=qn('w:pPr'): par.remove(r)
    r=etree.SubElement(par,qn('w:r'))
    if rpr is not None: r.append(rpr)
    t=etree.SubElement(r,qn('w:t')); t.text=text
    t.set('{http://www.w3.org/XML/1998/namespace}space','preserve')
tcs=lambda tr: tr.findall(qn('w:tc'))
def cellset(tc,text,ref=None):
    ps=tc.findall(qn('w:p'))
    for p in ps[1:]: tc.remove(p)
    settext(ps[0],text,ref)
body=d.element.body; kids=list(body)
idx_obs=next(i for i,el in enumerate(kids) if el.tag==qn('w:p') and 'OBSERVACIONES' in ''.join(x.text or '' for x in el.iter(qn('w:t'))))
block=[copy.deepcopy(e) for e in kids[0:idx_obs+2]]
t0,t1,t2=[e for e in block if e.tag==qn('w:tbl')][:3]
cellset(tcs(t0.findall(qn('w:tr'))[0])[0],'{{NAME}}')
r1=t1.findall(qn('w:tr'))
cellset(tcs(r1[0])[0],'Marca y modelo: {{MODEL}}')
cellset(tcs(r1[1])[0],'Núm. Serie: {{SERIAL}}')
rows=t2.findall(qn('w:tr'))
# reference rPr: a non-bold run from a data cell if any
refr=None
for ri in range(2,10):
    for tc in tcs(rows[ri])[1:]:
        e=tc.find('.//'+qn('w:rPr'))
        if e is not None and e.find(qn('w:b')) is None: refr=e; break
    if refr is not None: break
if refr is None:
    refr=etree.Element(qn('w:rPr'))
c=tcs(rows[0]); cellset(c[1],'{{F0}}',refr); cellset(c[2],'{{F1}}',refr)
for ri in range(8):
    c=tcs(rows[2+ri]); assert len(c)==7,(ri,len(c))
    for k in range(6): cellset(c[1+k],'{{C%d_%d}}'%(ri,k),refr)
for pi in range(4):
    c=tcs(rows[10+pi]); assert len(c)==3,(pi,len(c))
    for v in range(2): cellset(c[1+v],'{{P%d_%d}}'%(pi,v),refr)
obsp=block[-1]; lrpr=block[-2].find('.//'+qn('w:rPr'))
settext(obsp,'{{OBS}}',lrpr)
xml=''.join(etree.tostring(e,encoding='unicode') for e in block)
xml=re.sub(r' xmlns:\w+="[^"]+"','',xml)
xml=re.sub(r' w14:(paraId|textId)="[^"]*"','',xml); xml=re.sub(r' w:rsid[A-Za-z]*="[^"]*"','',xml)
sect=kids[-1]; assert sect.tag==qn('w:sectPr')
for e in kids[:-1]: body.remove(e)
p=etree.Element(qn('w:p')); r=etree.SubElement(p,qn('w:r')); t=etree.SubElement(r,qn('w:t')); t.text='%%BODY%%'
body.insert(0,p)
# header CENTRO
ok=False
for sec in d.sections:
  for hdr in [sec.header, sec.first_page_header, sec.even_page_header]:
    for par in hdr._element.iter(qn('w:p')):
        ts=list(par.iter(qn('w:t')))
        full=''.join(t.text or '' for t in ts)
        if 'CENTRO' not in full: continue
        i=next(i for i,t in enumerate(ts) if 'CENTRO' in (t.text or ''))
        txt=ts[i].text
        if ':' in txt and txt.strip().rstrip(':').strip()!='CENTRO':
            ts[i].text=txt[:txt.index(':')+1]+' {{CENTRO}}'; rest=ts[i+1:]
        elif i+1<len(ts):
            # keep the colon run(s) until first non-colon text
            j=i+1
            while j<len(ts) and (ts[j].text or '').strip() in ('',':'): j+=1
            if j<len(ts): ts[j].text=' {{CENTRO}}' if not (ts[j-1].text or '').endswith(' ') else '{{CENTRO}}'; rest=ts[j+1:]
            else: ts[i].text=txt+' {{CENTRO}}'; rest=[]
        else:
            ts[i].text=txt+' {{CENTRO}}'; rest=[]
        for t in rest: t.text=''
        ok=True
d.save(out)
z=zipfile.ZipFile(out); files={n:z.read(n) for n in z.namelist()}; z.close()
doc=files['word/document.xml'].decode()
doc=re.sub(r'<w:p><w:r><w:t>%%BODY%%</w:t></w:r></w:p>','%%BODY%%',doc); assert '%%BODY%%' in doc
files['word/document.xml']=doc.encode(); files['tpl/block.xml']=xml.encode()
hdrs=[n for n in files if re.match(r'word/header\d*\.xml',n)]
print(out, 'centro_ok' if any(b'{{CENTRO}}' in files[n] for n in hdrs) else 'NO_CENTRO', len(xml))
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for n,b in files.items(): z.writestr(n,b)
