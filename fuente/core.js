/* ---- Núcleo: modelo, intérprete de voz y exportación a Word ---- */
const ITEMS = ['Limpieza bandeja','Limpieza evaporador','Ventiladores','Iluminación','Colocación género','Ruidos y vibraciones','Repaso fugas','Estado general mueble'];
const PARAMS = [{k:'Set',u:'ºC'},{k:'Intervalo descarches',u:'horas'},{k:'Tª final descarche',u:'ºC'},{k:'Tiempo máx. descarche',u:'min'}];
const DEF_PARAMS = ['2','6','8','45'];
const DEFAULT_CFG = {
  centro: 'Vía Augusta, 59',
  murales: [
    ['MURAL ENSALADA','HE478577'],['MURAL PIZZAS','HE478576'],['MURAL PASTAS','HE478579'],
    ['MURAL EMBUTIDOS','HE478578'],['MURAL LACTICS I','HE478580'],['MURAL LACTICS II','HE478575'],
    ['MURAL FORMATGE','HE478581']
  ].map(([nombre,serie]) => ({nombre, modelo:'EPTA XC0403716A', serie, def: DEF_PARAMS.slice()}))
};
function emptyVisit(){ return {fecha:'', est: ITEMS.map(()=>''), par: ['','','',''] }; }
function newState(cfg){
  cfg = cfg || DEFAULT_CFG;
  return { centro: cfg.centro, vis: 0, cur: 0,
    murales: cfg.murales.map(m => ({nombre:m.nombre, modelo:m.modelo, serie:m.serie, def:(m.def||DEF_PARAMS).slice(), v:[emptyVisit(), emptyVisit()], obs:''})) };
}
function hoy(){ const d=new Date(); return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear(); }
function touch(m, vi){ const v=m.v[vi]; if(!v.fecha) v.fecha=hoy(); v.par=v.par.map((p,i)=>p===''?(m.def[i]||''):p); }

/* estado de una fila: '' | 'ok' | 'i' | 'ic' | 'c' | 'na' */
const deacc = s => [...s].map(c => c.normalize('NFD')[0]).join('').toLowerCase();
const NUMW = {cero:0,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100,uno:1};
function numify(tokens){
  const out=[];
  for(let i=0;i<tokens.length;i++){
    let t=tokens[i];
    if(t in NUMW){
      let n=NUMW[t];
      if(n>=30 && n<100 && tokens[i+1]==='y' && tokens[i+2] in NUMW && NUMW[tokens[i+2]]<10){ n+=NUMW[tokens[i+2]]; i+=2; }
      out.push(String(n));
    } else out.push(t);
  }
  // "2 coma 5" -> 2.5 ; "menos 2" -> -2
  const o2=[];
  for(let i=0;i<out.length;i++){
    const t=out[i];
    if(/^\d+$/.test(t) && (out[i+1]==='coma'||out[i+1]==='punto') && /^\d+$/.test(out[i+2]||'')){ o2.push(t+'.'+out[i+2]); i+=2; continue; }
    o2.push(t);
  }
  const o3=[];
  for(let i=0;i<o2.length;i++){
    if((o2[i]==='menos'||o2[i]==='negativo') && /^-?\d+(\.\d+)?$/.test(o2[i+1]||'')){ o3.push('-'+o2[i+1]); i++; continue; }
    o3.push(o2[i]);
  }
  return o3;
}
const PHR = [];
function addP(list, ev){ list.forEach(p => PHR.push({w:p.split(' '), ev})); }
[['limpieza de bandeja','limpieza de bandejas','limpieza bandeja','bandeja','bandejas'],
 ['limpieza de evaporador','limpieza del evaporador','limpieza evaporador','evaporador','evaporadores'],
 ['ventiladores','ventilador'],
 ['iluminacion','luz','luces'],
 ['colocacion de genero','colocacion del genero','colocacion genero','colocacion','genero'],
 ['ruidos y vibraciones','ruidos','ruido','vibraciones','vibracion'],
 ['repaso de fugas','repaso fugas','fugas','fuga'],
 ['estado general del mueble','estado general mueble','estado general','estado del mueble']
].forEach((l,i)=>addP(l,{t:'item',i}));
[['set point','setpoint','set','consigna','punto de consigna','temperatura de consigna'],
 ['intervalo de descarches','intervalo de descarche','intervalos de descarches','intervalos de descarche','intervalos descarches','intervalos','intervalo','descarches cada'],
 ['temperatura final de descarche','temperatura final','final de descarche','fin de descarche','final descarche','final'],
 ['tiempo maximo de descarche','tiempo maximo','duracion maxima','duracion de descarche','duracion','tiempo']
].forEach((l,i)=>addP(l,{t:'par',i}));
addP(['ok','okey','okay','o k','correcto','correcta','correctos','bien','perfecto','conforme','vale'],{t:'st',s:'ok'});
addP(['incidencia','incidencias','mal','averia','averiado','averiada','roto','rota','fallo','falla','problema'],{t:'st',s:'i'});
addP(['corregida','corregido','corregidas','corregidos','reparado','reparada','reparados','solucionado','solucionada','arreglado','arreglada','corregir'],{t:'st',s:'ic'});
addP(['no aplica','no procede','guion','no hay'],{t:'st',s:'na'});
addP(['borrar','quitar','vacio','limpiar marca'],{t:'st',s:''});
addP(['todo','todos','todas'],{t:'all'});
addP(['siguiente','siguiente mural','proximo mural'],{t:'nav',d:1});
addP(['anterior','mural anterior'],{t:'nav',d:-1});
addP(['visita 1','primera visita','visita primera'],{t:'vis',v:0});
addP(['visita 2','segunda visita','visita segunda'],{t:'vis',v:1});
addP(['fecha hoy','fecha de hoy'],{t:'date'});
PHR.sort((a,b)=>b.w.length-a.w.length);

function muralKeys(murales){
  return murales.map(m => {
    const toks = deacc(m.nombre).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).filter(t=>t!=='mural');
    let suf = '';
    if(toks.length>1 && /^(i|ii|iii|iv|\d)$/.test(toks[toks.length-1])) suf = {i:'1',ii:'2',iii:'3',iv:'4'}[toks.pop()] || toks.pop();
    return {base: toks.filter(t=>t.length>=4), suf};
  });
}
function matchMural(tokens, i, keys){
  const t = tokens[i]; if(!t || t.length<4) return null;
  const cands = [];
  keys.forEach((k,mi) => { if(k.base.some(b => b.slice(0,4)===t.slice(0,4))) cands.push(mi); });
  if(!cands.length) return null;
  const nx = tokens[i+1]; const sufN = nx && ({i:'1',ii:'2',iii:'3',uno:'1',dos:'2'}[nx] || (/^\d$/.test(nx)?nx:null));
  if(cands.length>1 && sufN){ const c = cands.find(mi => keys[mi].suf===sufN); if(c!=null) return {m:c, len:2}; }
  if(sufN && keys[cands[0]].suf===sufN) return {m:cands[0], len:2};
  return {m:cands[0], len:1};
}

/* Interpreta una frase y la aplica al estado. Devuelve lista de cambios legibles. */
function interpret(state, raw){
  const log = [];
  let text = raw.replace(/(\d),(\d)/g,'$1.$2');
  // observaciones: todo lo que va detrás de la palabra clave
  const low = deacc(text);
  const om = low.match(/\b(observaciones|observacion|anotar|anota|apunta|apuntar|nota)\b[\s:,.-]*/);
  let obs = null;
  if(om){ obs = text.slice(om.index + om[0].length).trim(); text = text.slice(0, om.index); }
  const tokens = numify(deacc(text).replace(/[º°]/g,' grados ').replace(/[^a-z0-9.\- ]/g,' ').replace(/(^|\s)\.|\.(\s|$)/g,' ').split(/\s+/).filter(Boolean));
  const keys = muralKeys(state.murales);
  let pending = [], last = [], curPar = null;
  const M = () => state.murales[state.cur];
  const setRow = (rows, s) => {
    const m = M(); touch(m, state.vis);
    rows.forEach(r => { m.v[state.vis].est[r] = s; });
    const lbl = {ok:'OK',i:'Incidencia',ic:'Incidencia corregida',na:'No aplica','':'Borrado'}[s];
    log.push((rows.length===ITEMS.length?'Todo':rows.map(r=>ITEMS[r]).join(', '))+' → '+lbl);
  };
  for(let i=0;i<tokens.length;){
    const t = tokens[i];
    if(t==='mural' && /^\d+$/.test(tokens[i+1]||'')){
      const n = +tokens[i+1]-1; if(state.murales[n]){ state.cur=n; pending=[]; last=[]; curPar=null; log.push('Mural: '+state.murales[n].nombre); }
      i+=2; continue;
    }
    if(/^-?\d+(\.\d+)?$/.test(t)){
      if(curPar!=null){ const m=M(); touch(m,state.vis); m.v[state.vis].par[curPar]=t; log.push(PARAMS[curPar].k+' = '+t+' '+PARAMS[curPar].u); curPar=null; }
      i++; continue;
    }
    let hit = null;
    for(const p of PHR){ if(p.w.every((w,k)=>tokens[i+k]===w)){ hit=p; break; } }
    if(hit){
      const ev = hit.ev; i += hit.w.length;
      if(ev.t==='item'){ if(last.length && !pending.length) last=[]; pending.push(ev.i); curPar=null; }
      else if(ev.t==='all'){ pending = ITEMS.map((_,r)=>r).filter(r=>M().v[state.vis].est[r]!=='na'); }
      else if(ev.t==='st'){
        if(pending.length){ setRow(pending, ev.s); last=pending; pending=[]; }
        else if(last.length){ setRow(last, ev.s); }
      }
      else if(ev.t==='par'){ curPar = ev.i; pending=[]; }
      else if(ev.t==='nav'){ const n=state.cur+ev.d; if(state.murales[n]){ state.cur=n; log.push('Mural: '+state.murales[n].nombre); } pending=[]; last=[]; }
      else if(ev.t==='vis'){ state.vis=ev.v; log.push('Visita '+(ev.v+1)); }
      else if(ev.t==='date'){ M().v[state.vis].fecha=hoy(); log.push('Fecha: '+hoy()); }
      continue;
    }
    const mm = matchMural(tokens, i, keys);
    if(mm){ state.cur=mm.m; pending=[]; last=[]; curPar=null; log.push('Mural: '+state.murales[mm.m].nombre); i+=mm.len; continue; }
    i++;
  }
  if(obs){
    const m=M(); touch(m,state.vis);
    const line = m.v[state.vis].fecha+': '+obs.charAt(0).toUpperCase()+obs.slice(1);
    m.obs = m.obs ? m.obs+'\n'+line : line;
    log.push('Observación añadida');
  }
  return log;
}

/* ---- Word ---- */
const xesc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
async function buildDocx(JSZip, tplBytes, state){
  const zip = await JSZip.loadAsync(tplBytes);
  const block = await zip.file('tpl/block.xml').async('string');
  zip.remove('tpl/block.xml'); zip.remove('tpl');
  let doc = await zip.file('word/document.xml').async('string');
  const blocks = state.murales.map(m => {
    const f = {NAME:m.nombre, MODEL:m.modelo, SERIAL:m.serie, F0:m.v[0].fecha, F1:m.v[1].fecha};
    ITEMS.forEach((_,r) => [0,1].forEach(vi => {
      const s = m.v[vi].est[r];
      f['C'+r+'_'+(vi*3)]   = s==='ok'?'X':s==='na'?'-':'';
      f['C'+r+'_'+(vi*3+1)] = (s==='i'||s==='ic')?'X':'';
      f['C'+r+'_'+(vi*3+2)] = (s==='ic'||s==='c')?'X':'';
    }));
    PARAMS.forEach((_,p) => [0,1].forEach(vi => { const x=m.v[vi].par[p]; f['P'+p+'_'+vi] = x===''?'          ':'    '+String(x).replace('.',',')+'   '; }));
    let b = block.replace(/\{\{([A-Z0-9_]+)\}\}/g, (all,k) => k==='OBS' ? all : xesc(f[k]==null?'':f[k]));
    const obs = (m.obs||'').split('\n').map(xesc).join('</w:t><w:br/><w:t xml:space="preserve">');
    b = b.replace('{{OBS}}', obs);
    return b;
  });
  doc = doc.replace('%%BODY%%', blocks.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'));
  zip.file('word/document.xml', doc);
  const hp = 'word/header1.xml';
  let h = await zip.file(hp).async('string');
  zip.file(hp, h.replace('{{CENTRO}}', xesc(state.centro)));
  return zip;
}
if(typeof module!=='undefined') module.exports = {ITEMS,PARAMS,DEFAULT_CFG,newState,interpret,buildDocx,hoy};
