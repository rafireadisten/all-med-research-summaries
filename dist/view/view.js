(function(){
 "use strict";
 const $=id=>document.getElementById(id),root=new URL('./',location.href);
 const el=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text??"";if(parent)parent.append(n);return n};
 const link=(text,url,parent)=>{const a=el('a',text,parent);a.href=url;return a};
 const safeBrief=p=>typeof p==="string"&&/^briefs\/[\w-]+\.txt$/.test(p);
 const safeAudio=p=>typeof p==="string"&&/^(?:audio\/[\w-]+\.mp3|view\/audio\/[\w-]+\.mp3)$/.test(p);
 const safeRef=p=>typeof p==="string"&&/^https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov|doi\.org)\//.test(p);
 const hex=/^[0-9a-f]{64}$/;
 let data,rows=[],published=new Map(),primary={},backup={},captions={},generation=0,selected=0;
 const status=$('view-status'),choice=$('view-edition'),gallery=$('view-figures'),reader=$('view-source-text'),reviewAudio=$('view-review-audio'),captionAudio=$('view-caption-audio'),sourceLinks=$('view-source-links'),sourceStatus=$('view-source-status');
 const escaped=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 async function get(path,kind='json'){const r=await fetch(new URL(path,root),{cache:'no-cache'});if(!r.ok)throw Error(path+' unavailable');return r[kind]();}
 async function checked(path,hash){const bytes=await get(path,'arrayBuffer');const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');if(actual!==hash)throw Error('Source version mismatch');return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
 function visual(f){
  const fig=el('figure','',gallery);fig.className='view-figure';fig.id=f.id;
  const id=el('p',f.id,fig);id.className='view-kicker';el('h3',f.title,fig);
  if(f.kind==='image'){
   const a=data.assets[f.image];if(a&&/^view\/assets\/[a-z-]+\.jpg$/.test(a.file)&&hex.test(a.sha256)){
    const img=el('img','',fig);img.alt=f.caption;img.src=a.file;img.loading='lazy';img.onerror=()=>{img.hidden=true;el('p','Image unavailable; see credited source below.',fig)};
    const credit=el('p','Image: '+a.author+' · ',fig);credit.className='view-muted';link(a.license,a.license_url,credit);el('span',' · ',credit);link('Original file and attribution',a.source,credit);
   }
  }else if(f.kind==='diagram'){
   const map=el('div','',fig);map.className='view-map';
   for(const step of f.steps){const box=el('div','',map);el('strong',step.label,box);el('span',step.text,box);}
   const note=el('p','Original AI-assisted study diagram, not patient imaging.',fig);note.className='view-muted';
  }else if(f.kind==='chart'){
   const chart=el('div','',fig);chart.className='view-bars';chart.setAttribute('role','img');chart.setAttribute('aria-label',f.title+': '+f.values.map(x=>x.label+' '+x.value+'%').join('; '));
   const max=Math.min(100,Math.max(10,Math.ceil(Math.max(...f.values.map(x=>x.value))/10)*10));
   for(const v of f.values){const row=el('div','',chart);row.className='view-bar-row';el('span',v.label,row);el('strong',v.value+'%',row);const track=el('div','',row);track.className='view-track';const fill=el('div','',track);fill.className='view-fill';fill.style.width=100*v.value/max+'%';}
   const axis=el('div','',chart);axis.className='view-axis';el('span','0%',axis);el('span',max+'%',axis);
   const note=el('p','Original AI-assisted chart from the cited written evidence; zero-based scale.',fig);note.className='view-muted';
  }else if(f.kind==='table'){
   const table=el('table','',fig);table.className='view-table';const head=el('thead','',table),h=el('tr','',head);for(const v of ['Measure','Reported result']){const th=el('th',v,h);th.scope='col';}const body=el('tbody','',table);
   for(const r of f.rows){const row=el('tr','',body);const name=el('th',r.measure,row);name.scope='row';el('td',r.result,row);}
  }
  el('figcaption',f.caption,fig);
 }
 function player(host,label,record){
  el('h3',label,host);if(!record||!safeAudio(record.file)){el('p','Narration pending or unavailable.',host).className='view-muted';return;}
  el('p',record.provider||'Narration',host).className='view-muted';
  const a=el('audio','',host);a.controls=true;a.preload='none';a.src=record.file;a.setAttribute('aria-label',label);
  const l=link('Download MP3',record.file,host);l.download='';
  a.onplay=()=>{for(const other of document.querySelectorAll('.view-source audio'))if(other!==a)other.pause();};
 }
 async function choose(i){
  if(i<0||i>=rows.length)return;selected=i;const token=++generation,r=rows[i];
  choice.value=r.date;$('view-newer').disabled=i===0;$('view-older').disabled=i===rows.length-1;
  $('view-date').textContent=r.date+(r.retrospective?' · Retrospective visual companion':' · Visual companion');$('view-topic').textContent=r.topic;$('view-study').textContent=r.study;
  gallery.replaceChildren();reader.replaceChildren();reviewAudio.replaceChildren();captionAudio.replaceChildren();sourceLinks.replaceChildren();
  const b=published.get(r.source_id);
  if(!b||b.date!==r.date||b.file!==r.source_file||!safeBrief(b.file)){sourceStatus.textContent='The source edition is not in the released index. Review text and audio withheld.';return;}
  sourceStatus.textContent='Checking source version…';
  try{
   const text=await checked(r.source_file,r.source_sha256);if(token!==generation)return;
   sourceStatus.textContent=r.verification;
   for(const f of r.figures)visual(f);
   const main=[primary[r.source_id],backup[r.source_id]].find(x=>x&&x.publication_status==='approved'&&safeAudio(x.file)&&x.source_sha256===r.source_sha256);
   player(reviewAudio,'Original All Medicine review narration',main);
   const ca=captions[r.date];
   player(captionAudio,'Kokoro narrated figure captions',ca?.provider==='Kokoro'&&ca.caption_sha256===r.caption_sha256&&ca.source_sha256===r.source_sha256&&ca.publication_status==='approved'?ca:null);
   const links=el('div','',sourceLinks);links.className='view-source-links';link('Open full written review',r.source_file,links);if(safeRef(r.reference)){const original=link('Original research (new tab)',r.reference,links);original.target='_blank';original.rel='noopener noreferrer';}
   if(r.caption_file==='view/captions/'+r.date+'.txt'){const dl=link('Download caption script',r.caption_file,links);dl.download='';}
   el('p',r.source_edition_note,sourceLinks).className='view-muted';
   const frame=el('iframe','',reader);frame.title='Full All Medicine written review';frame.setAttribute('sandbox','allow-same-origin');frame.setAttribute('data-review-reader','');
   frame.srcdoc='<!doctype html><html lang="en"><meta charset="utf-8"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,sans-serif}body{margin:0;padding:1rem}pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}</style><body><pre>'+escaped(text)+'</pre></body></html>';
  }catch{if(token===generation)sourceStatus.textContent='The currently released source does not match the edition version. Audio and text are withheld pending editorial reconciliation.'}
 }
 async function init(){
  try{
   const results=await Promise.allSettled([get('view/manifest.json'),get('briefs-index.json'),get('audio/index.json'),get('audio/backup-index.json'),get('view/audio-index.json')]);
   if(results[0].status!=='fulfilled'||results[1].status!=='fulfilled')throw Error('Public edition index unavailable');
   data=results[0].value;published=new Map(results[1].value.map(x=>[x.id,x]));primary=results[2].value||{};backup=results[3].value||{};captions=results[4].value||{};
   rows=data.editions.filter(r=>r.publication_status==='approved'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&hex.test(r.source_sha256)&&hex.test(r.caption_sha256)&&Array.isArray(r.figures)&&published.get(r.source_id)?.file===r.source_file).sort((a,b)=>b.date.localeCompare(a.date));
   status.textContent=rows.length+' released visual companions'+(data.pilot_release?' · Retrospective launch; remaining dates pending':' · Archive begins '+data.start_date);
   for(const r of rows){const opt=el('option',r.date+' · '+r.topic,choice);opt.value=r.date;}
   if(!rows.length){status.textContent='No released visual companion editions yet.';return;}
   choice.onchange=()=>choose(rows.findIndex(r=>r.date===choice.value));$('view-newer').onclick=()=>choose(selected-1);$('view-older').onclick=()=>choose(selected+1);
   const requested=new URLSearchParams(location.search).get('date');const initial=rows.findIndex(r=>r.date===requested);await choose(initial>=0?initial:0);
  }catch(error){status.textContent='Unable to load visual research editions.';}
 }
 void init();
})();
