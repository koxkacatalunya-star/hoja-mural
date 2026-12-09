/* ---- Núcleo: tipos de hoja, intérprete de voz y exportación a Word ---- */
/* TYPES viene de types.json (inyectado antes de este script) */
const TMAP = Object.fromEntries(TYPES.map(t => [t.id, t]));
const isGrid = T => T.kind === 'grid';
const deacc = s => [...String(s)].map(c => c.normalize('NFD')[0]).join('').toLowerCase();
function hoy(){ const d=new Date(); return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear(); }
const fmtN = x => String(x).replace('.',',');

/* ---------- estado ---------- */
function emptyVisit(T){ return isGrid(T) ? {fecha:'', g:{}} : {fecha:'', est:T.rows.map(()=>''), par:T.fields.map(()=>'')}; }
function newUnit(T, u){
  u = u || {};
  return {nombre:u.nombre||(T.t.toUpperCase()+' NUEVO'), modelo:u.modelo||'', serie:u.serie||'',
    def:(u.def||T.fields&&T.fields.map(()=>'')||[]).slice(), cfg:Object.assign({}, u.cfg||{}),
    v:[emptyVisit(T), emptyVisit(T)], obs:'', ref:Object.assign({}, u.ref||{})};
}
function newState(T, centro, units){ return {tipo:T.id, centro, vis:0, cur:0, units:(units||[]).map(u=>newUnit(T,u))}; }
function unitCfg(T, m){ const r=Object.assign({},m.ref||{}); return isGrid(T) ? {nombre:m.nombre, cfg:Object.assign({},m.cfg), ref:r} : {nombre:m.nombre, modelo:m.modelo, serie:m.serie, def:m.def.slice(), ref:r}; }
function touch(T, m, vi){
  const v=m.v[vi];
  if(!v.fecha) v.fecha=hoy();
  const d=new Date(), hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); if(!v.t0) v.t0=hm; v.t1=hm;
  if(isGrid(T)){ for(const [k,x] of Object.entries(m.cfg||{})) if(v.g[k]==null||v.g[k]==='') v.g[k]=x; }
  else v.par=v.par.map((p,i)=>p===''?(m.def[i]||''):p);
}
function gridCells(T){ const out=[]; T.rows.forEach((r,ri)=>r.cols.forEach(c=>out.push({ri, r, c, key:'G'+r.r+'_'+c.c}))); return out; }
const isStateCol = c => !c.u && !c.cfg && !c.x && !c.grp;

/* ---------- números en palabras ---------- */
const NUMW = {cero:0,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100,uno:1,primero:1,primera:1,segundo:2,segunda:2,tercero:3,tercera:3,cuarto:4,cuarta:4};
const ISNUM = t => /^-?\d+(\.\d+)?$/.test(t||'');
function numify(tokens){
  const out=[];
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i];
    if(t in NUMW){ let n=NUMW[t];
      if(n>=30&&n<100&&tokens[i+1]==='y'&&tokens[i+2] in NUMW&&NUMW[tokens[i+2]]<10){ n+=NUMW[tokens[i+2]]; i+=2; }
      out.push(String(n)); } else out.push(t);
  }
  const o2=[];
  for(let i=0;i<out.length;i++){
    if(/^\d+$/.test(out[i])&&(out[i+1]==='coma'||out[i+1]==='punto')&&/^\d+$/.test(out[i+2]||'')){ o2.push(out[i]+'.'+out[i+2]); i+=2; continue; }
    o2.push(out[i]);
  }
  const o3=[];
  for(let i=0;i<o2.length;i++){
    if((o2[i]==='menos'||o2[i]==='negativo')&&ISNUM(o2[i+1])){ o3.push('-'+o2[i+1]); i++; continue; }
    o3.push(o2[i]);
  }
  return o3;
}

/* ---------- diccionario de frases por tipo ---------- */
const COMMON = [];
const addC = (list, ev) => list.forEach(p => COMMON.push({w:p.split(' '), ev}));
addC(['ok','okey','okay','o k','correcto','correcta','correctos','correctas','bien','perfecto','conforme','vale'],{t:'st',s:'ok'});
addC(['incidencia','incidencias','mal','averia','averiado','averiada','roto','rota','fallo','falla','problema'],{t:'st',s:'i'});
addC(['corregida','corregido','corregidas','corregidos','reparado','reparada','reparados','solucionado','solucionada','arreglado','arreglada'],{t:'st',s:'ic'});
addC(['no aplica','no procede','guion','no hay','no tiene'],{t:'st',s:'na'});
addC(['borrar','quitar','vacio'],{t:'st',s:''});
addC(['si'],{t:'st',s:'si'}); addC(['no'],{t:'st',s:'no'});
addC(['todo','todos','todas'],{t:'all'});
addC(['siguiente','siguiente equipo','proximo'],{t:'nav',d:1});
addC(['anterior','equipo anterior'],{t:'nav',d:-1});
addC(['visita 1','primera visita'],{t:'vis',v:0}); addC(['visita 2','segunda visita'],{t:'vis',v:1});
addC(['fecha hoy','fecha de hoy'],{t:'date'});
addC(['equipo','unidad','numero'],{t:'pre'});
const DICT = {};
function dictFor(T){
  if(DICT[T.id]) return DICT[T.id];
  const L = COMMON.slice(); const add=(list,ev)=>list.forEach(p=>L.push({w:p.split(' '),ev}));
  add(T.pre,{t:'pre'});
  if(isGrid(T)){
    T.rows.forEach((r,i)=>add(r.s,{t:'grow',i}));
    const seen={};
    T.rows.forEach(r=>r.cols.forEach(c=>{ if(c.s && !seen[c.id]){ seen[c.id]=1; add(c.s,{t:'gcol',id:c.id}); } }));
    add(['consumo','consumos','amperios','intensidad'],{t:'gcol',id:'consumo'});
    add(['cambio de correas','cambio de correa','cambio correas','cambio correa'],{t:'gcol',id:'cambio'});
    T.head.forEach(h=>{ if(h.s) add(h.s,{t:'head',k:h.k}); });
  } else {
    T.rows.forEach((r,i)=>add(r.s,{t:'item',i}));
    T.fields.forEach((f,i)=>add(f.s,{t:'par',i}));
    if(T.fields.some(f=>f.f==='setmod')) add(['modo'],{t:'modo'});
  }
  L.sort((a,b)=>b.w.length-a.w.length);
  return DICT[T.id]=L;
}
function matchAt(L, tokens, i, pred){ for(const p of L){ if(pred&&!pred(p.ev)) continue; if(p.w.every((w,k)=>tokens[i+k]===w)) return p; } return null; }

/* ---------- elegir equipo por nombre ---------- */
function unitKeys(T, units){
  const pre=new Set(T.pre.join(' ').split(' ').concat(['mural','semimural','camara','obrador','autonomas','clima','maquina','de','del','la','el','y']));
  return units.map(u=>{ const toks=deacc(u.nombre).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
    const nums=toks.filter(t=>/^\d+$/.test(t)).concat(toks.map(t=>({i:'1',ii:'2',iii:'3',iv:'4'}[t])).filter(Boolean));
    return {base:toks.filter(t=>!pre.has(t)&&t.length>=4&&!/^\d+$/.test(t)), nums}; });
}
function matchUnit(tokens, i, keys){
  const t=tokens[i]; if(!t||t.length<4) return null;
  const c=[]; keys.forEach((k,mi)=>{ if(k.base.some(b=>b.slice(0,4)===t.slice(0,4))) c.push(mi); });
  if(!c.length) return null;
  const nx=tokens[i+1]; const n=nx&&({i:'1',ii:'2',iii:'3'}[nx]||(/^\d+$/.test(nx)?nx:null));
  if(n){ const f=c.find(mi=>keys[mi].nums.includes(n)); if(f!=null) return {m:f,len:2}; }
  return {m:c[0],len:1};
}
function unitByNumber(keys, units, n){
  const f=keys.findIndex(k=>k.nums.includes(String(n))); if(f>=0) return f;
  return units[n-1]?n-1:-1;
}

/* ---------- intérprete ---------- */
const ST_LBL = {ok:'OK',i:'Incidencia',ic:'Incidencia corregida',c:'Corregida',na:'No aplica','':'Borrado',si:'Sí',no:'No'};
const ST_TXT = {ok:'OK',i:'INCIDENCIA',ic:'CORREGIDO',c:'CORREGIDO',na:'-','':'',si:'SI',no:'NO'};
function interpret(state, raw){
  const T = TMAP[state.tipo]; const L = dictFor(T); const log=[];
  let text = raw.replace(/(\d),(\d)/g,'$1.$2');
  const low = deacc(text);
  const om = low.match(/\b(observaciones|observacion|anotar|anota|apunta|apuntar|nota)\b[\s:,.-]*/);
  let obs=null; if(om){ obs=text.slice(om.index+om[0].length).trim(); text=text.slice(0,om.index); }
  const tokens = numify(deacc(text).replace(/[º°]/g,' grados ').replace(/[^a-z0-9.\- ]/g,' ').replace(/\.(?!\d)/g,' ').replace(/(^|\s)-+(?=\s|$)/g,' ').split(/\s+/).filter(Boolean));
  const keys = unitKeys(T, state.units);
  const M = () => state.units[state.cur];
  const V = () => M().v[isGrid(T)?0:state.vis];
  const sel = n => { if(state.units[n]){ state.cur=n; reset(); log.push('Equipo: '+state.units[n].nombre); } };
  let pending=[], last=[], curPar=null, curVal=null, slot=0, capt=null, curRow=null, curCol=null, curHead=null, modo=false;
  function reset(){ pending=[]; last=[]; curPar=null; curVal=null; slot=0; endCapt(); curRow=null; curCol=null; curHead=null; modo=false; }
  function endCapt(){
    if(!capt) return; const c=capt; capt=null; if(!c.words.length) return;
    const j=c.words.join(' '); const st=matchAt(L, c.words, 0, ev=>ev.t==='st');
    const val = (st && st.w.length===c.words.length) ? ST_TXT[st.ev.s] : j.toUpperCase();
    c.set(val);
  }
  /* -------- hoja de casillas (murales, cámaras, clima…) -------- */
  const setRow=(rows,s)=>{ const m=M(); touch(T,m,state.vis); rows.forEach(r=>{ if(!T.rows[r].k) V().est[r]=s; }); log.push((rows.length>=T.rows.filter(r=>!r.k).length?'Todo':rows.map(r=>T.rows[r].l).join(', '))+' → '+ST_LBL[s]); };
  const setPar=(i,val,sl)=>{ const m=M(); touch(T,m,state.vis); const f=T.fields[i];
    if(f.f==='num3'||f.f==='setmod'){ const a=(V().par[i]||'').split('|'); while(a.length<(f.f==='num3'?3:2)) a.push(''); a[sl]=val; V().par[i]=a.join('|'); }
    else V().par[i]=val;
    log.push(f.l+' = '+fmtN(V().par[i].split('|').filter(Boolean).join(' / '))+(f.u&&f.f==='num'?' '+f.u:'')); };
  /* -------- hoja de tabla (central, condensador) -------- */
  const rowCol=(ri,id)=>T.rows[ri]&&T.rows[ri].cols.find(c=>c.id===id);
  const setCell=(c,ri,val)=>{ const m=M(); touch(T,m,0); V().g['G'+T.rows[ri].r+'_'+c.c]=val; log.push(T.rows[ri].l+(c.l?' · '+c.l:'')+' = '+fmtN(val)+(c.u&&ISNUM(val)?' '+c.u:'')); };
  const gridState=(s)=>{
    if(curRow==null) return false; const row=T.rows[curRow];
    if(s==='si'||s==='no'||curCol==='cambio'){ const si=rowCol(curRow,'si'), no=rowCol(curRow,'no'); if(si&&no&&(s==='si'||s==='no')){ touch(T,M(),0); V().g['G'+row.r+'_'+si.c]=s==='si'?'X':''; V().g['G'+row.r+'_'+no.c]=s==='no'?'X':''; log.push(row.l+' · Cambio correas = '+ST_TXT[s]); return true; } }
    let c = curCol && rowCol(curRow,curCol);
    if(!c && row.cols.length===1) c=row.cols[0];
    if(!c) return false;
    setCell(c,curRow,ST_TXT[s]); return true;
  };
  for(let i=0;i<tokens.length;){
    const t=tokens[i];
    // número
    if(ISNUM(t)){
      if(capt){ capt.words.push(t); i++; continue; }
      if(isGrid(T)){
        if(curHead){ const k=curHead; curHead=null; touch(T,M(),0); V().g[k]=t; log.push(T.head.find(h=>h.k===k).l+' = '+fmtN(t)); }
        else if(curRow!=null&&curCol==='consumo'){ const row=T.rows[curRow]; const g=row.cols.filter(c=>c.grp==='consumo');
          if(g.length===1){ const k='G'+row.r+'_'+g[0].c; const a=(slot?V().g[k]+'  ':'')+fmtN(t)+' A'; touch(T,M(),0); V().g[k]=a; log.push(row.l+' · Consumo = '+a); slot++; }
          else if(g[slot]){ setCell(g[slot],curRow,t); slot++; } }
        else if(curRow!=null){ const row=T.rows[curRow]; const c=(curCol&&rowCol(curRow,curCol))||(row.cols.length===1?row.cols[0]:null); if(c) setCell(c,curRow,t); }
      } else {
        if(curVal!=null){ touch(T,M(),state.vis); V().est[curVal]=t; log.push(T.rows[curVal].l+' = '+fmtN(t)+' '+T.rows[curVal].u); curVal=null; }
        else if(curPar!=null){ const f=T.fields[curPar];
          if(f.f==='num'){ setPar(curPar,t); curPar=null; }
          else if(f.f==='num3'){ setPar(curPar,t,slot); slot++; if(slot>=3){ curPar=null; } }
          else if(f.f==='setmod'){ setPar(curPar,t,0); } }
      }
      i++; continue;
    }
    // frase conocida
    let hit=matchAt(L,tokens,i);
    if(isGrid(T)&&hit){
      // si estamos en un compresor/turbina y la palabra es una de sus columnas, gana la columna
      const col=matchAt(L,tokens,i,ev=>ev.t==='gcol');
      if(col&&curRow!=null&&T.rows[curRow].cols.length>1&&(rowCol(curRow,col.ev.id)||col.ev.id==='consumo'||col.ev.id==='cambio')&&col.w.length>=hit.w.length) hit=col;
    }
    if(capt&&(!hit||hit.ev.t==='st')){ capt.words.push(t); i++; continue; }
    if(capt&&hit) endCapt();
    if(hit){
      const ev=hit.ev; i+=hit.w.length;
      switch(ev.t){
        case 'pre': if(ISNUM(tokens[i])){ const n=unitByNumber(keys,state.units,+tokens[i]); if(n>=0) sel(n); i++; } break;
        case 'item': { const r=T.rows[ev.i]; curPar=null;
          if(r.k==='val'){ curVal=ev.i; } else { if(last.length&&!pending.length) last=[]; pending.push(ev.i); } break; }
        case 'all':
          if(isGrid(T)){ touch(T,M(),0); let n=0; gridCells(T).forEach(x=>{ if(isStateCol(x.c)&&!V().g[x.key]){ V().g[x.key]='OK'; n++; } }); log.push('Todo lo vacío → OK ('+n+')'); }
          else pending=T.rows.map((r,k)=>k).filter(k=>!T.rows[k].k&&V().est[k]!=='na');
          break;
        case 'st':
          if(isGrid(T)){ gridState(ev.s); break; }
          if(curPar!=null&&T.fields[curPar].f==='txt'){ setPar(curPar,ST_TXT[ev.s]); curPar=null; break; }
          if(ev.s==='si'||ev.s==='no') break;
          if(pending.length){ setRow(pending,ev.s); last=pending; pending=[]; } else if(last.length) setRow(last,ev.s);
          break;
        case 'par': { curPar=ev.i; slot=0; pending=[]; const f=T.fields[ev.i];
          if(f.f==='txt'){ const st=matchAt(L,tokens,i,e=>e.t==='st'); if(!st){ const k=ev.i; capt={words:[],set:v=>setPar(k,v)}; } } break; }
        case 'modo': { const k=T.fields.findIndex(f=>f.f==='setmod'); if(k>=0&&tokens[i]){ setPar(k,tokens[i].toUpperCase(),1); i++; } break; }
        case 'grow': curRow=ev.i; curCol=null; slot=0; { const row=T.rows[ev.i]; if(row.cols.every(c=>c.x)){ /* espera cepillo/bufadora… */ } } break;
        case 'gcol': {
          if(curRow==null) break; curCol=ev.id; slot=0; const c=rowCol(curRow,ev.id);
          if(c&&c.x){ touch(T,M(),0); V().g['G'+T.rows[curRow].r+'_'+c.c]='X'; log.push(T.rows[curRow].l+' · '+c.l+' = X'); curCol=null; }
          else if(c&&c.cfg){ const ri=curRow; capt={words:[],set:v=>setCell(c,ri,v)}; }
          break; }
        case 'head': { const h=T.head.find(x=>x.k===ev.k); curHead=null;
          if(ISNUM(tokens[i])&&h.u){ curHead=ev.k; } else { const k=ev.k; capt={words:[],set:v=>{ touch(T,M(),0); V().g[k]=v; log.push(h.l+' = '+v); }}; } break; }
        case 'nav': sel(state.cur+ev.d); break;
        case 'vis': if(!isGrid(T)){ state.vis=ev.v; log.push('Visita '+(ev.v+1)); } break;
        case 'date': touch(T,M(),state.vis); V().fecha=hoy(); if(isGrid(T)) V().g.H1=hoy(); log.push('Fecha: '+hoy()); break;
      }
      continue;
    }
    const mm=matchUnit(tokens,i,keys);
    if(mm){ sel(mm.m); i+=mm.len; continue; }
    i++;
  }
  endCapt();
  if(obs){ const m=M(); touch(T,m,state.vis); const line=(V().fecha||hoy())+': '+obs.charAt(0).toUpperCase()+obs.slice(1); m.obs=m.obs?m.obs+'\n'+line:line; log.push('Observación añadida'); }
  return log;
}

/* ---------- Word ---------- */
const xesc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function fieldText(f, val){
  const a=String(val||'').split('|');
  if(f.f==='num') return val ? '    '+fmtN(val)+'   '+f.u : '          '+f.u;
  if(f.f==='num3') return [0,1,2].map(i=>a[i]?fmtN(a[i])+' '+f.u:f.u).join('     ');
  if(f.f==='setmod') return 'Set '+(a[0]?' '+fmtN(a[0])+' ':'      ')+'ºC          mod. '+(a[1]||'');
  return val||'';
}
function cellText(c, val){ if(val==null||val==='') return ''; return ISNUM(val)&&c.u ? fmtN(val)+' '+c.u : fmtN(val); }
async function buildDocx(JSZip, tplBytes, state, centroTxt){
  const T=TMAP[state.tipo];
  const zip=await JSZip.loadAsync(tplBytes);
  const block=await zip.file('tpl/block.xml').async('string');
  zip.remove('tpl/block.xml'); zip.remove('tpl');
  let doc=await zip.file('word/document.xml').async('string');
  const blocks=state.units.map(m=>{
    const f={};
    if(isGrid(T)){
      const g=Object.assign({},m.cfg,m.v[0].g);
      T.head.forEach(h=>{ f[h.k]=h.name?(g[h.k]||m.nombre.replace(new RegExp('^'+T.t+'\\s*','i'),'')):h.date?(m.v[0].fecha||''):(g[h.k]||''); });
      gridCells(T).forEach(x=>{ f[x.key]=cellText(x.c,g[x.key]); });
    } else {
      Object.assign(f,{NAME:m.nombre,MODEL:m.modelo,SERIAL:m.serie,F0:m.v[0].fecha,F1:m.v[1].fecha});
      T.rows.forEach((r,ri)=>[0,1].forEach(vi=>{ const s=m.v[vi].est[ri];
        if(r.k==='val'){ f['C'+ri+'_'+(vi*3)]=s?'  '+fmtN(s)+' '+r.u:'        '+r.u; f['C'+ri+'_'+(vi*3+1)]=''; f['C'+ri+'_'+(vi*3+2)]=''; return; }
        f['C'+ri+'_'+(vi*3)]=s==='ok'?'X':s==='na'?'-':'';
        f['C'+ri+'_'+(vi*3+1)]=(s==='i'||s==='ic')?'X':'';
        f['C'+ri+'_'+(vi*3+2)]=(s==='ic'||s==='c')?'X':''; }));
      T.fields.forEach((fl,p)=>[0,1].forEach(vi=>{ f['P'+p+'_'+vi]=fieldText(fl,m.v[vi].par[p]); }));
    }
    let b=block.replace(/\{\{([A-Z0-9_]+)\}\}/g,(all,k)=>k==='OBS'?all:xesc(f[k]==null?'':f[k]));
    b=b.replace('{{OBS}}',(m.obs||'').split('\n').map(xesc).join('</w:t><w:br/><w:t xml:space="preserve">'));
    return b;
  });
  doc=doc.replace('%%BODY%%',blocks.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'));
  zip.file('word/document.xml',doc);
  const cf=zip.file('docProps/core.xml'); if(cf){ let cx=await cf.async('string'); cx=cx.replace(/<dc:description>[\s\S]*?<\/dc:description>|<dc:description\/>/,''); cx=cx.replace('</cp:coreProperties>','<dc:description>'+payload(state)+'</dc:description></cp:coreProperties>'); zip.file('docProps/core.xml',cx); }
  for(const n of Object.keys(zip.files).filter(n=>/^word\/header\d*\.xml$/.test(n))){
    const h=await zip.file(n).async('string'); if(h.includes('{{CENTRO}}')) zip.file(n,h.replace('{{CENTRO}}',xesc(centroTxt)));
  }
  return zip;
}

/* ---------- leer un Word para dar de alta equipos ---------- */
function detectType(name, texts){
  const n=deacc(name||'');
  const byName=[['semimural','semimural'],['mural','mural'],['camara','camara'],['obrador','obrador'],['clima exterior','climaext'],['clima_exterior','climaext'],['clima interior','climaint'],['clima_interior','climaint'],['central','central'],['condensador','condensador'],['hielo','hielo'],['autonom','autonomas']];
  for(const [k,id] of byName) if(n.includes(k)) return id;
  const t=deacc(texts.join(' ')).slice(0,400);
  if(/^\s*central:/.test(t)||t.includes('compresor 1')) return 'central';
  if(/^\s*condensador:/.test(t)||t.includes('turbina 1')) return 'condensador';
  for(const [k,id] of byName) if(t.includes(k)) return id;
  return null;
}
async function parseDocx(JSZip, buf, fileName){
  const z=await JSZip.loadAsync(buf); const dp=new DOMParser(); const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const txt=el=>{ let s=''; for(const e of el.getElementsByTagNameNS(W,'*')){ if(e.localName==='t') s+=e.textContent; else if(e.localName==='tab') s+='\t'; } return s; };
  let centro='';
  for(const n of Object.keys(z.files).filter(n=>/^word\/header\d*\.xml$/.test(n))){
    const raw=txt(dp.parseFromString(await z.file(n).async('string'),'application/xml')); const i=deacc(raw).indexOf('centro:');
    if(i>=0){ centro=raw.slice(i+7).replace(/OPERARIO:.*$/i,'').trim(); break; }
  }
  const doc=dp.parseFromString(await z.file('word/document.xml').async('string'),'application/xml');
  const body=doc.getElementsByTagNameNS(W,'body')[0];
  const kids=[...body.children];
  const paraTexts=kids.filter(e=>e.localName==='p').map(txt).filter(s=>s.trim());
  const tables=kids.filter(e=>e.localName==='tbl').map(tb=>[...tb.children].filter(e=>e.localName==='tr').map(tr=>[...tr.children].filter(e=>e.localName==='tc').map(txt)));
  const firstName=(tables.find(r=>r.length===1&&r[0].length===1)||[['']])[0][0];
  const tipo=detectType(fileName, [firstName].concat(paraTexts.slice(0,3)));
  if(!tipo) throw new Error('no reconozco el tipo de hoja');
  const T=TMAP[tipo]; const units=[];
  if(isGrid(T)){
    const all=paraTexts.slice(0,4).join('\n');
    const grab=(re)=>{ const m=all.match(re); return m?m[1].replace(/\s+/g,' ').trim():''; };
    const nombre=grab(new RegExp(T.t.toUpperCase()+':([^\\n]*?)(?:FECHA|$)','i'));
    const cfg={H2:grab(/MARCA:([^\n]*?)(?:MODELO|$)/i),H3:grab(/MODELO:([^\n]*)/i),H4:grab(/NUM\.?\s*SERIE:([^\n]*)/i)};
    if(tipo==='central'){ cfg.H5=grab(/GAS:([^\n]*?)(?:KG|$)/i); cfg.H6=grab(/KG:([^\n]*)/i); }
    const tb=tables[0]||[];
    T.rows.forEach(r=>r.cols.forEach(c=>{ if(c.cfg){ const v=((tb[r.r]||[])[c.c]||'').trim(); if(v) cfg['G'+r.r+'_'+c.c]=v; } }));
    T.head.forEach(h=>{ if(h.k[0]==='G'){ const [r,c]=h.k.slice(1).split('_').map(Number); const v=((tb[r]||[])[c]||'').trim(); if(v) cfg[h.k]=v; } });
    const ref={}; T.rows.forEach(r=>r.cols.forEach(c=>{ if(c.cfg||c.x||c.id==='rst') return; const v=((tb[r.r]||[])[c.c]||'').match(/-?\d+(?:[.,]\d+)?/); if(v) ref['G'+r.r+'_'+c.c]=v[0].replace(',','.'); }));
    units.push({nombre:(T.t.toUpperCase()+' '+(nombre||'')).trim(), cfg, ref});
  } else {
    let cur=null;
    for(const rows of tables){
      const all=rows.flat().join(' '), low=deacc(all);
      if(rows.length===1&&rows[0].length===1&&!/marca|serie|fecha/.test(low)){ let nm=all.trim().replace(/\s+/g,' ')||T.t.toUpperCase(); if(units.some(u=>u.nombre===nm)) nm=nm+' '+(units.filter(u=>u.nombre.startsWith(nm)).length+1); cur={nombre:nm,modelo:'',serie:'',def:T.fields.map(()=>'')}; units.push(cur); }
      else if(cur&&/marca y modelo|serie/.test(low)){ rows.forEach(r=>{ const t=r.join(' '), l=deacc(t); if(l.includes('modelo')) cur.modelo=t.split(':').slice(1).join(':').trim(); if(l.includes('serie')) cur.serie=t.split(':').slice(1).join(':').replace(/\s+/g,' ').trim(); }); }
      else if(cur&&/fecha/.test(low)&&rows.length>=14){ T.fields.forEach((f,k)=>{ if(f.f!=='num') return; const r=rows[10+k]||[]; const v=(r[1]||'').match(/-?\s?\d+(?:[.,]\d+)?/); if(v) cur.def[k]=v[0].replace(/\s/g,'').replace(',','.'); });
        cur.ref={}; T.rows.forEach((r,ri)=>{ if(r.k!=='val') return; const v=((rows[2+ri]||[])[1]||'').match(/-?\d+(?:[.,]\d+)?/); if(v) cur.ref['R'+ri]=v[0].replace(',','.'); });
        T.fields.forEach((f,k)=>{ if(f.f!=='num3') return; const n=((rows[10+k]||[])[1]||'').match(/-?\d+(?:[.,]\d+)?/g)||[]; n.slice(0,3).forEach((x,s)=>cur.ref['P'+k+'_'+s]=x.replace(',','.')); }); }
    }
  }
  return {centro, tipo, units};
}
/* ---------- datos ocultos para la comparativa ---------- */
function b64uEnc(str){ const u8=new TextEncoder().encode(str); let s=''; u8.forEach(b=>s+=String.fromCharCode(b)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function b64uDec(s){ const b=atob(s.replace(/-/g,'+').replace(/_/g,'/')); return new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0))); }
function payload(S){ return 'HMV:'+b64uEnc(JSON.stringify({v:1,t:S.tipo,c:S.centro,o:S.oper||'',vis:S.vis||0,u:S.units.map(m=>({n:m.nombre,v:m.v,obs:m.obs}))})); }
async function readPayload(JSZip, buf){
  const u8=new Uint8Array(buf); let txt;
  if(u8[0]===0x50&&u8[1]===0x4b){ const z=await JSZip.loadAsync(buf); const f=z.file('docProps/core.xml'); txt=f?await f.async('string'):''; }
  else { txt=''; for(let i=0;i<u8.length;i+=65536) txt+=String.fromCharCode.apply(null,u8.subarray(i,i+65536)); }
  const m=txt.match(/HMV:([A-Za-z0-9_-]+)/); if(!m) return null;
  return JSON.parse(b64uDec(m[1]));
}
/* valores medidos comparables de un equipo en una visita: [{key,label,u,val}] */
function measures(T, v){
  const out=[];
  if(isGrid(T)){ gridCells(T).forEach(x=>{ if(x.c.cfg||x.c.x||x.c.id==='rst') return; const u=x.c.u||''; if(!u&&!ISNUM(v.g[x.key])) return; out.push({key:x.key,label:x.r.l+(x.c.l?' · '+x.c.l:''),u,val:v.g[x.key]||''}); }); }
  else {
    T.rows.forEach((r,ri)=>{ if(r.k==='val') out.push({key:'R'+ri,label:r.l,u:r.u,val:v.est[ri]||''}); });
    T.fields.forEach((f,k)=>{ if(f.f==='num') out.push({key:'P'+k,label:f.l,u:f.u,val:v.par[k]||''});
      if(f.f==='num3'){ const a=String(v.par[k]||'').split('|'); [0,1,2].forEach(s=>out.push({key:'P'+k+'_'+s,label:f.l+' '+'RST'[s],u:f.u,val:a[s]||''})); }
      if(f.f==='setmod'){ const a=String(v.par[k]||'').split('|'); out.push({key:'P'+k+'_0',label:'Set',u:'ºC',val:a[0]||''}); } });
  }
  return out;
}
function refOf(T, unit, key){ if(!unit) return ''; if(!isGrid(T)&&/^P\d+$/.test(key)){ const k=+key.slice(1); if(unit.def&&unit.def[k]) return unit.def[k]; } return (unit.ref||{})[key]||''; }
const DEF_TOL={'ºC':{a:1},'horas':{a:0},'min':{a:5},'A':{p:10},'Bar':{p:10},'':{p:10}};
function outOfTol(ref, val, u, tol){ if(!ISNUM(ref)||!ISNUM(val)) return false; const t=(tol||DEF_TOL)[u]||(tol||DEF_TOL)['']||{p:10}; const d=Math.abs(+val-+ref);
  return t.a!=null ? d>+t.a+1e-9 : d>Math.abs(+ref)*(+t.p)/100+1e-9; }
/* puntos sin rellenar (para no dejar enviar) */
function missing(T, S){
  const out=[];
  S.units.forEach(m=>{
    if(isGrid(T)){ const g=Object.assign({},m.cfg,m.v[0].g);
      if(!m.v[0].fecha) out.push(m.nombre+': sin fecha');
      T.rows.forEach(r=>{ const st=r.cols.filter(isStateCol); if(!st.length) return;
        const used=r.cols.length===1||r.cols.some(c=>!c.cfg&&g['G'+r.r+'_'+c.c]);
        if(!used) { if(r.cols.length>1) return; }
        const miss=st.filter(c=>!g['G'+r.r+'_'+c.c]); if(miss.length) out.push(m.nombre+' · '+r.l+(r.cols.length>1?': '+miss.map(c=>c.l).join(', '):'')); });
    } else { const v=m.v[S.vis];
      const miss=T.rows.filter((r,ri)=>!r.k&&!v.est[ri]).map(r=>r.l);
      if(miss.length) out.push(m.nombre+': '+miss.join(', '));
    }
  });
  return out;
}
if(typeof module!=='undefined') module.exports={TYPES,TMAP,newState,newUnit,unitCfg,interpret,buildDocx,hoy,parseDocx,detectType};
