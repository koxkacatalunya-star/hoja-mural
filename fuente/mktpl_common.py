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
def cellset(tc,text,ref=None):
    ps=tc.findall(qn('w:p'))
    for p in ps[1:]: tc.remove(p)
    settext(ps[0],text,ref)
def finish(d,body,kids,block,out):
    xml=''.join(etree.tostring(e,encoding='unicode') for e in block)
    xml=re.sub(r' xmlns:\w+="[^"]+"','',xml)
    xml=re.sub(r' w14:(paraId|textId)="[^"]*"','',xml); xml=re.sub(r' w:rsid[A-Za-z]*="[^"]*"','',xml)
    sect=kids[-1]; assert sect.tag==qn('w:sectPr')
    for e in kids[:-1]: body.remove(e)
    p=etree.Element(qn('w:p')); r=etree.SubElement(p,qn('w:r')); t=etree.SubElement(r,qn('w:t')); t.text='%%BODY%%'
    body.insert(0,p)
    for sec in d.sections:
      for hdr in [sec.header]:
        for par in hdr._element.iter(qn('w:p')):
            ts=list(par.iter(qn('w:t'))); full=''.join(t.text or '' for t in ts)
            if 'CENTRO' not in full: continue
            i=next(i for i,t in enumerate(ts) if 'CENTRO' in (t.text or ''))
            txt=ts[i].text
            if ':' in txt and txt.strip().rstrip(':').strip()!='CENTRO':
                ts[i].text=txt[:txt.index(':')+1]+' {{CENTRO}}'; rest=ts[i+1:]
            else:
                j=i+1
                while j<len(ts) and (ts[j].text or '').strip() in ('',':'): j+=1
                if j<len(ts): ts[j].text='{{CENTRO}}' if (ts[j-1].text or '').endswith(' ') else ' {{CENTRO}}'; rest=ts[j+1:]
                else: ts[i].text=txt+' {{CENTRO}}'; rest=[]
            for t in rest: t.text=''
    d.save(out)
    z=zipfile.ZipFile(out); files={n:z.read(n) for n in z.namelist()}; z.close()
    doc=files['word/document.xml'].decode()
    doc=re.sub(r'<w:p><w:r><w:t>%%BODY%%</w:t></w:r></w:p>','%%BODY%%',doc); assert '%%BODY%%' in doc
    files['word/document.xml']=doc.encode(); files['tpl/block.xml']=xml.encode()
    hdrs=[n for n in files if re.match(r'word/header\d*\.xml',n)]
    print(out,'centro_ok' if any(b'{{CENTRO}}' in files[n] for n in hdrs) else 'NO_CENTRO',len(xml), sorted(set(re.findall(r'\{\{(\w+)\}\}',xml)))[:80])
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
        for n,b in files.items(): z.writestr(n,b)
