/* ---- PDF de la hoja (para compartir desde el móvil) ---- */
function makePdfDoc(S, T, centroTxt){
  const grid = isGrid(T);
  const doc = new jspdf.jsPDF({orientation: grid?'landscape':'portrait', unit:'mm', format:'a4'});
  const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight(), M = 12;
  let y = M;
  const stamp = () => { doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(10,110,156);
    doc.text('CENTRO: '+centroTxt, M, M); doc.setTextColor(0); y = M+6; };
  function table(cols, rows, o){
    o = o||{}; const fs = o.fs||9; doc.setFontSize(fs);
    const W = cols.reduce((a,b)=>a+b,0), x0 = M;
    rows.forEach((r,ri) => {
      const bold = (o.head && ri===0) || r.bold;
      doc.setFont('helvetica', bold?'bold':'normal');
      const cells = r.cells || r;
      const lines = cells.map((c,ci) => doc.splitTextToSize(String(c==null?'':c), cols[ci]-2));
      const h = Math.max(6, Math.max(...lines.map(l=>l.length))*fs*0.42+2.4);
      if(y+h > PH-M){ doc.addPage(); stamp(); }
      let x = x0;
      cells.forEach((c,ci) => {
        if((!Array.isArray(r)&&r.fill) || (o.head && ri===0)){ doc.setFillColor(232,240,244); doc.rect(x,y,cols[ci],h,'F'); }
        doc.rect(x,y,cols[ci],h,'S');
        const al = (o.center&&o.center.includes(ci)) ? 'center' : 'left';
        doc.text(lines[ci], al==='center'?x+cols[ci]/2:x+1.2, y+fs*0.42+0.9, {align:al});
        x += cols[ci];
      });
      y += h;
    });
    y += 3;
  }
  function title(t, sub){
    doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.text(t, M, y+4); y += 7;
    if(sub){ doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.text(sub, M, y+2); y += 6; }
  }
  function obs(m){
    if(!m.obs) return; doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.text('OBSERVACIONES/INCIDENCIAS:', M, y+3); y += 5;
    doc.setFont('helvetica','normal'); const l = doc.splitTextToSize(m.obs, PW-2*M); if(y+l.length*4 > PH-M){ doc.addPage(); stamp(); } doc.text(l, M, y+3); y += l.length*4+3;
  }
  S.units.forEach((m, ui) => {
    if(ui) doc.addPage(); stamp();
    if(!grid){
      title(m.nombre, 'Marca y modelo: '+(m.modelo||'')+'     Núm. serie: '+(m.serie||'')+(m.v[S.vis].t0?'     Rellenado: '+m.v[S.vis].t0+' – '+m.v[S.vis].t1:''));
      const vv = m.v;
      const mark = (s,k) => k==='ok'?(s==='ok'?'X':s==='na'?'-':''):k==='i'?((s==='i'||s==='ic')?'X':''):((s==='ic'||s==='c')?'X':'');
      const rows = [['', 'Visita 1: '+(vv[0].fecha||''), '', '', 'Visita 2: '+(vv[1].fecha||''), '', ''], {cells:['ESTADO','OK','I','C','OK','I','C'], bold:1, fill:1}];
      T.rows.forEach((r,ri) => {
        if(r.k) rows.push([r.l, vv[0].est[ri]?fmtN(vv[0].est[ri])+' '+r.u:'', '', '', vv[1].est[ri]?fmtN(vv[1].est[ri])+' '+r.u:'', '', '']);
        else rows.push([r.l].concat([0,1].flatMap(vi => ['ok','i','c'].map(k => mark(vv[vi].est[ri],k)))));
      });
      table([62,20,20,20,20,20,20], rows, {head:1, center:[1,2,3,4,5,6]});
      const fr = T.fields.map((f,i) => [f.l, fieldText(f, vv[0].par[i]).replace(/\s+/g,' ').trim(), fieldText(f, vv[1].par[i]).replace(/\s+/g,' ').trim()]);
      table([62,60,60], [{cells:['','Visita 1','Visita 2'],bold:1,fill:1}].concat(fr));
      doc.setFontSize(8); doc.setFont('helvetica','normal'); doc.text('OK= CORRECTO     I=INCIDENCIA     C= Corregida', M, y+1); y += 5;
      obs(m);
    } else {
      const g = Object.assign({}, m.cfg, m.v[0].g);
      title(m.nombre, T.head.filter(h=>!h.name).map(h => h.l+': '+(h.date?(m.v[0].fecha||''):(g[h.k]||''))).join('     ')+(m.v[0].t0?'     Rellenado: '+m.v[0].t0+' – '+m.v[0].t1:''));
      const multi = T.rows.filter(r => r.cols.length>1 && !r.cols.every(c=>c.x));
      if(multi.length){
        const cl = multi[0].cols.filter(c=>!c.x||c.id==='si');
        const lab = c => c.id==='si'?'Cambio correas':(c.l+(c.u?' ('+c.u+')':''));
        const head = [''].concat(cl.map(lab));
        const w = (PW-2*M-30)/cl.length;
        const rows = [head].concat(multi.map(r => [r.l].concat(cl.map(c0 => {
          if(c0.id==='si'){ const si=r.cols.find(c=>c.id==='si'), no=r.cols.find(c=>c.id==='no'); return g['G'+r.r+'_'+si.c]==='X'?'SI':g['G'+r.r+'_'+no.c]==='X'?'NO':''; }
          const c = r.cols.find(x=>x.id===c0.id) || (c0.id==='r' && r.cols.find(x=>x.grp===c0.grp));
          if(!c) return ''; return cellText(c, g['G'+r.r+'_'+c.c]);
        }))));
        table([30].concat(cl.map(()=>w)), rows, {head:1, fs:8});
      }
      const xs = T.rows.filter(r => r.cols.every(c=>c.x));
      xs.forEach(r => { table([60, PW-2*M-60], [[r.l, r.cols.filter(c=>g['G'+r.r+'_'+c.c]==='X').map(c=>c.l).join(', ')]]); });
      const single = T.rows.filter(r => r.cols.length===1 && r.cols[0].id==='v');
      table([70, 60], single.map(r => [r.l, cellText(r.cols[0], g['G'+r.r+'_'+r.cols[0].c])]));
      obs(m);
    }
  });
  doc.setProperties({subject: payload(S), title: T.t+' - '+centroTxt});
  return doc;
}
