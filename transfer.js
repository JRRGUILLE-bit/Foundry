const CATALOG={"players": ["gonza", "maite", "nico", "rulo", "santi"], "classes": ["B\u00e1rbaro", "Bardo", "Cl\u00e9rigo", "Druida", "Guerrero", "Monje", "Palad\u00edn", "Explorador", "P\u00edcaro", "Hechicero", "Brujo", "Mago", "Art\u00edfice"], "lineages": ["Aarakocra", "Aasimar", "Bugbear", "Centauro", "Cambiante", "Gnomo profundo (Svirfneblin)", "Drac\u00f3nido", "Enano", "Enano de las colinas", "Enano de las monta\u00f1as", "Elfo", "Alto elfo", "Elfo del bosque", "Drow", "Genasi de aire", "Genasi de tierra", "Genasi de fuego", "Genasi de agua", "Genasi", "Goblin", "Goliat", "Gnomo", "Semielfo", "Semiorco", "Mediano", "Mediano piesligeros", "Mediano fornido", "Hobgoblin", "Humano", "Humano variante", "Kenku", "K\u00f3bold", "Hombre lagarto", "Leonin", "Minotauro", "Orco", "S\u00e1tiro", "Cambiante", "Tabaxi", "Tiefling", "Tortle", "Trit\u00f3n", "Forjado", "Yuan-ti", "Variante"], "backgrounds": ["Ac\u00f3lito", "Charlat\u00e1n", "Criminal", "Artista", "H\u00e9roe del pueblo", "Artesano de gremio", "Ermita\u00f1o", "Noble", "Forastero", "Sabio", "Marinero", "Soldado", "Hu\u00e9rfano"]};
'use strict';
function portable(catalog) {
  const prefix='banda.creator-personarum.',key=prefix+'draft.v1.',lang=prefix+'language.v1.player.';
  const allowed={characterClass:catalog.classes,lineageChoice:catalog.lineages,background:catalog.backgrounds,skillLanguage:['es','en'],selectedChainFamiliar:['Imp','Sprite','Pseudodragon']};
  function project(d) {
    if(!d||d.schemaVersion!==1||d.status!=='draft'||!['known-character','world-explorer'].includes(d.mode))throw Error('Formato incompatible o ficha finalizada');
    const x={schemaVersion:1,mode:d.mode,status:'draft',name:''};
    for(const [k,v] of Object.entries(allowed))if(v.includes(d[k]))x[k]=d[k];
    if(x.lineageChoice)x.lineage=x.lineageChoice;
    if(Number.isInteger(d.level)&&d.level>=1&&d.level<=20)x.level=d.level;
    if(Object.keys(x).length===4)throw Error('Sin opciones transferibles');
    return x;
  }
  function slot(n) {
    if(!Number.isInteger(n)||n<0||n>catalog.players.length)throw Error('Elegí un espacio');
    return n===0?key+'world-explorer':key+'player.'+catalog.players[n-1];
  }
  function pack(store,n) {
    const d=project(JSON.parse(store.getItem(slot(n))));
    if((d.mode==='world-explorer')!==(n===0))throw Error('Modo incorrecto');
    const v=n?store.getItem(lang+catalog.players[n-1]):null;
    return JSON.stringify({format:'companion-1',draft:d,language:['es','en'].includes(v)?v:null});
  }
  function parse(text,n){
    if(text.length>2048)throw Error('Archivo demasiado grande');
    const a=JSON.parse(text), d=project(a.draft);
    if(text!==JSON.stringify({format:'companion-1',draft:d,language:['es','en'].includes(a.language)?a.language:null})||
       (d.mode==='world-explorer')!==(n===0)||(!n&&a.language))throw Error('Archivo fuera de formato');
    return {draft:d,language:a.language};
  }
  function restore(store,text,n){
    const k=slot(n),m=parse(text,n),l=n?lang+catalog.players[n-1]:null;
    if(store.getItem(k)!==null||store.getItem(prefix+'draft.v1')!==null)throw Error('Ya existe un borrador. No se reemplazó.');
    store.setItem(k+".local-import","1");
    try {store.setItem(k,JSON.stringify(m.draft));if(l&&m.language&&store.getItem(l)===null)store.setItem(l,m.language);}
    catch(e){store.removeItem(k);store.removeItem(k+".local-import");throw e}
  }
  return {pack,parse,restore};
}
if(typeof module!=='undefined')module.exports=portable;
else {
 const $=id=>document.getElementById(id),api=portable(CATALOG),exp=location.origin==='https://jrrguille-bit.github.io';
 const dest='https://portfolios.tail14416e.ts.net:8443';
 if(window.top!==window||(!exp&&location.origin!==dest)||location.search||location.hash)throw Error('Solo en la página de traslado');
 CATALOG.players.forEach((_,i)=>$('slot').add(new Option('Personaje '+(i+1),String(i+1))));
 $('file').hidden=exp;$('prepare').textContent=exp?'Ver opciones para exportar':'Revisar archivo';$('go').textContent=exp?'Descargar copia local':'Importar sin sobrescribir';
 let state;
 const reset=()=>{state=null;$('go').disabled=true;$('preview').textContent=''};
 $('slot').onchange=$('file').onchange=reset;
 $('prepare').onclick=async()=>{
  reset();
  try{
   const n=Number($('slot').value),f=$('file').files[0];
   if(!exp&&(!f||f.size>2048))throw Error();
   const raw=exp?api.pack(localStorage,n):await f.text(),data=api.parse(raw,n);
   if(n!==Number($('slot').value))return;
   $('preview').textContent=JSON.stringify(data,null,2);state={raw,n};$('go').disabled=false;
  }catch{$('preview').textContent='No se encontró un borrador compatible o el archivo no es válido.'}
 };
 $('go').onclick=async()=>{
  if(!state)return;
  const {raw,n}=state;reset();
  try{
   if(exp){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='opciones.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   }else await navigator.locks.request('companion-transfer',()=>api.restore(localStorage,raw,n));
   $('preview').textContent=exp?'Se solicitó la descarga local.':'Listo. Abrí el creador y revisá las opciones antes de guardar.';
  }catch{$('preview').textContent='No se completó. Comprobá que no exista un borrador previo y que el navegador permita guardar.'}
 };
}
