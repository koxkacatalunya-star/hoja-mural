import base64, json, os, sys
here=os.path.dirname(os.path.abspath(__file__))
types=json.load(open(os.path.join(here,'types.json')))
tpls={t['id']:base64.b64encode(open(os.path.join(here,'plantillas',t['src']+'.docx'),'rb').read()).decode() for t in types}
defstore=open(os.path.join(here,'defstore.json')).read() if os.path.exists(os.path.join(here,'defstore.json')) else json.dumps({'id':'tienda-de-ejemplo','centro':'Tienda de ejemplo','hojas':{}})
p=open(os.path.join(here,'web2.html')).read()
jz=open('/tmp/nodetest/node_modules/jszip/dist/jszip.min.js').read().replace('</script','<\\/script')
safe=lambda s: s.replace('<','\\u003c')
out=p.replace('%%TYPES%%',safe(json.dumps(types,ensure_ascii=False))).replace('%%TPLS%%',json.dumps(tpls)).replace('%%DEFSTORE%%',safe(defstore)).replace('%%JSZIP%%',jz).replace('%%JSPDF%%',open('/tmp/nodetest/node_modules/jspdf/dist/jspdf.umd.min.js').read().replace('</script','<\\/script')).replace('%%PDF%%',open(os.path.join(here,'pdf.js')).read()).replace('%%CORE%%',open(os.path.join(here,'core2.js')).read())
open(os.path.join(here,'..','index.html'),'w').write(out); print(len(out))
