const root=new URL('./',location.href), main=document.querySelector('#content');
const categories=['HOME','TODAY','RECENTLY','LISTEN','READ','VIEW','DISCOVER','ABOUT'];
const el=(tag,t,parent=main)=>{const n=document.createElement(tag);n.textContent=t;parent.append(n);return n};
function link(t,p,parent=main){const a=el('a',t,parent);a.href=new URL(p,root);return a}
function item(t,p,parent=main){link(t,p,el('p','',parent))}
function section(t,id){const s=el('section','');s.className='content-section';if(id)s.id=id;el('h2',t,s);return s}

const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));const day=parts.year+'-'+parts.month+'-'+parts.day;
const cutoff=n=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n+1);return d.toISOString().slice(0,10)};
const read=async p=>{try{const r=await fetch(new URL(p,root),{cache:'no-cache'});if(!r.ok)throw Error();return await r.json()}catch{return null}};
const briefs=Array.isArray(window.BRIEFS)?window.BRIEFS:[];
let primary={},backup={},chapters=[],monthly=[],indexesLoaded=false,indexFailures=false;
async function load(){[primary,backup]=await Promise.all([read('audio/index.json'),read('audio/backup-index.json')]);indexFailures=!primary||!backup;primary=primary||{};backup=backup||{};indexesLoaded=true;for(const [path,target] of [['in-depth/index.html',chapters],['monthly.html',monthly]]){try{const r=await fetch(new URL(path,root));if(!r.ok)continue;const d=new DOMParser().parseFromString(await r.text(),'text/html');for(const a of d.querySelectorAll(path.startsWith('in-depth')?'li.chapter a':'main section a')){const href=a.getAttribute('href');if(!href)continue;target.push({title:a.textContent,date:a.closest('li')?.id||'',url:new URL(href,new URL(path,root)).href})}}catch{}}}
function depthRecordIds(ch,primary,backup){
 return [...new Set([...Object.keys(primary),...Object.keys(backup)])].filter(id=>{
 const meta=[primary[id],backup[id]].filter(Boolean);
 return (/^(?:in[-_ ]?depth|depth)[-_]/i.test(id)||meta.some(x=>/^(?:in[- ]?depth|depth)\b/i.test(x.type||'')))&&(meta.some(x=>x.date===ch.date)||id.match(/\d{4}-\d{2}-\d{2}/)?.[0]===ch.date);
 });
}
function depthDirectory(s,mode){
 item('Browse the complete In-Depth chapter library','in-depth/',s);
 if(!indexesLoaded){el('p','Loading chapter directory…',s);return}
 if(!chapters.length){el('p','Chapter directory unavailable. Use the library link above.',s);return}
 const list=el('ol','',s);list.className='depth-directory';
 for(const ch of [...chapters].sort((a,b)=>b.date.localeCompare(a.date))){
 const li=el('li','',list);const h=el('h3','',li);link(ch.title,ch.url,h);
 if(ch.date)el('p',ch.date,li);
 if(mode==='listen'){
 const ids=depthRecordIds(ch,primary,backup);
 if(!ids.length)el('p',indexFailures?'Recording status unavailable.':'Chapter narration pending.',li);
 for(const id of ids){
 for(const [label,r] of [['Primary narration',primary[id]],['Backup narration',backup[id]]]){
 if(!r?.file)continue;
 el('p',label+' · Publication: '+(r.publication_status||'unspecified')+' · Verification: '+(r.verification?.level||'unspecified'),li);
 const a=el('audio','',li);a.controls=true;a.preload='none';a.src=new URL(r.file,root);a.setAttribute('aria-label',label+' — '+ch.title);
 const dl=link('Download '+label.toLowerCase(),r.file,li);dl.download='';
 }
 }
 }
 }
}
function recording(id,s){const p=primary[id],b=backup[id],r=p||b;if(!r){el('p','Recording unavailable or pending.',s);return}el('p','Publication: '+(r.publication_status||'not specified')+' · Verification: '+(r.verification?.level||'not specified'),s);const a=el('audio','',s);a.controls=true;a.preload='none';a.src=new URL(r.file,root);if(p&&b)a.addEventListener('error',()=>{a.src=new URL(b.file,root)},{once:true})}
function written(id,s){const b=briefs.find(x=>x.id===id);if(b?.file)item('Read '+(b.title||id),b.file,s);else el('p','Written edition unavailable or pending.',s)}
function daily(s,n){const ids=[...new Set([...Object.keys(primary),...Object.keys(backup)])].filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&x>=cutoff(n)&&x<=day).sort().reverse();if(!ids.length){el('p','No indexed recordings in this period.',s);return}const a=el('audio','',s);a.controls=true;a.preload='none';let i=0;const label=el('p','',s);function select(j,play){if(j>=ids.length)return;i=j;const id=ids[i],r=primary[id]||backup[id];a.src=new URL(r.file,root);label.textContent=id+' · '+(r.publication_status||'status unspecified')+' · '+(r.verification?.level||'verification unspecified');if(play)a.play().catch(()=>{})}ids.forEach((id,j)=>{const b=el('button',id,el('p','',s));b.onclick=()=>select(j,true);const w=briefs.find(x=>x.id===id);if(w?.file)link(' Read',w.file,b.parentNode)});a.onended=()=>select(i+1,true);select(0,false)}
function specialtyRows(briefs,primary,backup){
 const types=/^(?:specialty|department(?:al)?|am-ser)\b/i,ids=/^(?:specialty|department(?:al)?|am-ser)[-_]/i,dates=/\d{4}-\d{2}-\d{2}/;
 const all=new Map(briefs.filter(b=>b&&typeof b.id==='string').map(b=>[b.id,b]));
 return [...new Set([...all.keys(),...Object.keys(primary),...Object.keys(backup)])].flatMap(id=>{
  const w=all.get(id),p=primary[id],b=backup[id],meta=[w,p,b].filter(Boolean);
  if(!ids.test(id)&&!meta.some(x=>types.test(x.type||'')))return [];
  const date=meta.map(x=>x.date).find(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x))||id.match(dates)?.[0]||'';
  const department=meta.map(x=>x.department||x.specialty).find(x=>typeof x==='string'&&x.trim())||'Other specialty reviews';
  return [{id,date,department,title:meta.map(x=>x.title).find(Boolean)||id,w,p,b}];
 }).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title));
}
function specialtyPanel(s,mode,recent=false){
 item(mode==='read'?'Browse the 14-day specialty text calendar':'Browse the 14-day specialty audio calendar',mode==='read'?'specialty-weekly.html?mode=read':'specialty-weekly.html',s);
 const rows=specialtyRows(briefs,primary,backup).filter(r=>!recent||(r.date>=cutoff(3)&&r.date<=day&&(r.p?.file||r.b?.file)));
 if(!indexesLoaded){el('p','Loading specialty publication indexes…',s);return}
 if(indexFailures)el('p','One or more audio indexes could not be loaded. Available publications are shown below.',s);
 if(!rows.length){el('p',recent?'No specialty recordings indexed in the last three days.':'No dedicated specialty editions are indexed yet. Publication and narration are pending; daily briefs are not departmental editions.',s);if(recent)item('Browse all specialty reviews','specialty-weekly.html',s);else item('Research and publication method','how.html',s);return}
 const groups=new Map();
 for(const r of rows){if(!groups.has(r.department))groups.set(r.department,[]);groups.get(r.department).push(r)}
 const filter=el('select','',s);filter.setAttribute('aria-label','Filter specialty department');el('option','All departments',filter).value='';for(const d of [...groups.keys()].sort())el('option',d,filter).value=d;
 const results=el('div','',s);
 function player(label,r,parent){if(!r?.file)return;el('p',label+' · '+(r.provider||'provider unspecified')+' · Publication: '+(r.publication_status||'unspecified')+' · Verification: '+(r.verification?.level||'unspecified'),parent);const a=el('audio','',parent);a.controls=true;a.preload='none';a.src=new URL(r.file,root);a.setAttribute('aria-label',label);item('Download '+label.toLowerCase(),r.file,parent)}
 function draw(){results.replaceChildren();for(const [d,items] of [...groups].sort((a,b)=>a[0].localeCompare(b[0]))){if(filter.value&&filter.value!==d)continue;const group=el('div','',results);el('h3',d,group);for(const r of items){const a=el('article','',group);el('h4',(r.date?r.date+' · ':'')+r.title,a);if(mode==='listen'){if(r.p?.file&&r.b?.file&&r.p.file===r.b.file)player('Primary / backup narration',r.p,a);else{if(r.p?.file)player('Primary narration',r.p,a);else el('p','Primary narration pending.',a);if(r.b?.file)player('Backup narration',r.b,a);else el('p','Backup narration pending.',a)}}if(r.w?.file)item('Read written review',r.w.file,a);else el('p','Written review unavailable or pending publication.',a);if(mode==='read')el('p',(r.p?.file||r.b?.file)?'Narration indexed in LISTEN → Specialty Weekly.':'Narration pending.',a)}}}
 filter.addEventListener('change',draw);draw();if(mode==='read')item('Open specialty narrations','specialty-weekly.html',s);
}
function render(){main.replaceChildren();const c=document.body.dataset.page.toUpperCase();el('h1',c);if(c==='HOME'){item('Current home page','index.html');item('Open TODAY','navigation-test/#today');item('Open RECENTLY','navigation-test/#recently')}else if(c==='TODAY'){let s=section('Daily Brief · '+day);recording(day,s);written(day,s);s=section('In-Depth');const ch=chapters.find(x=>x.date===day);if(ch)item(ch.title+' — text and accompanying figures',ch.url,s);else el('p','No chapter indexed for today.',s);const id=Object.keys(primary).find(x=>x.includes(day)&&/depth/i.test(x));recording(id,s)}else if(c==='RECENTLY'){daily(section('Daily Brief playlist · 3 days'),3);let s=section('Specialty narrations · 3 days');specialtyPanel(s,'listen',true);s=section('Published media · 7 days');briefs.filter(b=>b.date>=cutoff(7)&&b.date<=day).sort((a,b)=>b.date.localeCompare(a.date)).forEach(b=>item(b.date+' · '+b.title,b.file,s));chapters.filter(b=>b.date>=cutoff(7)&&b.date<=day).forEach(b=>item(b.title,b.url,s));s=section('Latest Monthly Article');if(monthly[0]){item(monthly[0].title,monthly[0].url,s);const id=Object.keys(primary).filter(x=>/^monthly-/.test(x)).sort().pop();recording(id,s);}else item('Monthly reviews','monthly.html',s)}else if(c==='LISTEN'){let s=section('Daily Audio','daily');recording(day,s);s=section("Today's In-Depth",'depth');recording(Object.keys(primary).find(x=>x.includes(day)&&/depth/i.test(x)),s);depthDirectory(section('In-Depth — All chapters','depth-library'),'listen');daily(section('Weekly Playlist','weekly'),7);item('Entire Playlist','playlists.html');specialtyPanel(section('Specialty Weekly','specialty'),'listen');item('Monthly Review','monthly.html');item('Music Library','prototype/music.html');item('Archive','archive.html')}else if(c==='READ'){let today=section('Daily Text','daily');written(day,today);const ch=chapters.find(x=>x.date===day);if(ch)item(ch.title,ch.url,today);else el('p','Today’s In-Depth text pending.',today);depthDirectory(section('In-Depth — All chapters','depth-library'),'read');let s=section('Weekly Publications','weekly');briefs.filter(b=>b.date>=cutoff(7)&&b.date<=day).forEach(b=>item(b.date+' · '+b.title,b.file,s));item('Entire Publication Collection','texts.html');specialtyPanel(section('Specialty Weekly','specialty'),'read');item('Monthly Review — written editions','navigation-test/monthly-text.html');item('Archive','archive.html')}else if(c==='VIEW'){item('In Progress','navigation-test/in-progress.html');item('Prototype','prototype/');item('Archive','archive.html')}else if(c==='DISCOVER'){item('Theoretical Cures (in progress)','navigation-test/theoretical-cures.html');item('In-Depth','in-depth/');item('Foundational Knowledge (in progress)','navigation-test/foundational-knowledge.html');item('Archive','archive.html')}else if(c==='ABOUT'){item('About','about.html');item('How','how.html');item('Change Log','navigation-test/changelog.html');item('Join','join.html');item('Developer','navigation-test/developer.html')} }
function safeRender(){try{render()}catch(e){el('p','Preview error: '+e.message)}} safeRender();load().then(()=>{safeRender();if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()}).catch(e=>el('p','Index loading failed: '+e.message));
