const DEPTS = {
 pediatrics:["Pediatrics","Pediatric Medicine"],
 dentistry:["Dentistry","Dentistry"],
 "oral-maxillofacial":["Oral / Maxillofacial Surgery","Oral and Maxillofacial Surgery"],
 podiatry:["Podiatry","Podiatric Medicine and Surgery"],
 gynecology:["Gynecology","Gynecology"], breast:["Breast Medicine / Surgery","Breast Medicine and Surgery"],
 general:["General Medicine","General medicine"], hospital:["Hospital / Acute Care","Hospital Medicine, Critical Care & Emergency Medicine"],
 cardiac:["Cardiovascular","Cardiology, Electrophysiology & Cardiovascular Surgery"],
 "office-neurology":["Office Neurology","Office Neurology, Neurodegenerative Disorders & Movement Neurology"],
 neurovascular:["Neurovascular","Neurovascular Medicine & Cerebrovascular Surgery"],
 gi:["General GI","General GI Medicine & Surgery"], hpb:["HPB Medicine / Surgery","Hepatopancreaticobiliary Medicine & Surgery"],
 colorectal:["Colorectal Surgery","Colorectal Surgery"], pulmonary:["Pulmonary / Thoracic","Pulmonary Medicine & Thoracic Surgery"],
 surgery:["Vascular / General Surgery","Vascular Surgery, General Surgery & Surgical Critical Care"], renal:["Nephrology / Urology","Nephrology & Urology"], oncology:["Hematology / Oncology","Hematology & Oncology"]
};
// The calendar groups scheduling slots; the archive lists the actual disciplines.
const TRACKS = {
 "outpatient-pediatrics":"General Outpatient Pediatrics",
 "pediatric-hospital-medicine":"Pediatric Hospital Medicine",
 "pediatric-emergency-medicine":"Pediatric Emergency Medicine",
 "pediatric-intensive-care":"Pediatric Intensive Care",
 "general-restorative-dentistry":"General and Restorative Dentistry",
 "endodontics":"Endodontics",
 "periodontics":"Periodontics",
 "oral-maxillofacial-surgery":"Oral and Maxillofacial Surgery",

 podiatry:"Podiatric Medicine and Surgery",
 gynecology:"Gynecology", "breast-medicine-surgery":"Breast Medicine and Surgery",
 "general-medicine":"General Medicine",
 "hospital-medicine":"Hospital and Acute Care",
 cardiovascular:"Cardiovascular Medicine and Surgery",
 "outpatient-neurology":"Office Neurology",
 cerebrovascular:"Neurovascular Medicine and Cerebrovascular Surgery",
 "general-gi":"General Gastroenterology",
 hepatopancreatobiliary:"Hepatopancreatobiliary Medicine and Surgery",
 "colorectal-surgery":"Colorectal Surgery",
 "pulmonary-sleep":"Pulmonary and Sleep Medicine",
 "interventional-thoracic":"Interventional Pulmonology and Thoracic Surgery",
 "vascular-surgery":"Vascular Surgery",
 "general-trauma-surgery":"General, Trauma and Surgical Critical Care",
 nephrology:"Nephrology",
 urology:"Urology",
 hematology:"Hematology",
 oncology:"Oncology"
};
// January revision is data-driven; old archive identifiers and group labels remain intact.
function missingRevision(date){
 const c=window.ALLMED_EDITORIAL_SCHEDULE;
 return date>="2027-01-01"&&(!c||!window.ALLMED_SCHEDULE_MODEL?.revision?.(c,date));
}
const revisedTracks=window.ALLMED_EDITORIAL_SCHEDULE?.departmentals?.revision?.tracks||[];
for(const t of revisedTracks){
 if(!Object.hasOwn(DEPTS,t.group))DEPTS[t.group]=[t.label,t.label];
 if(!Object.hasOwn(TRACKS,t.id))TRACKS[t.id]=t.label;
}
function writtenSpecialtyGroups(entries,resolveWritten){
 const groups=new Map(), selector=window.ALLMED_DEPARTMENT_PLAYLIST;
 const policy=window.ALLMED_EDITORIAL_SCHEDULE;
 const roster=selector&&policy?selector.policyTracks(policy,easternToday()):null;
 for(const entry of entries){
  if(!entry.w)continue;
  const url=resolveWritten(entry.w);if(!url)continue;
  const route=roster?selector.routeFor(roster,{id:entry.id,date:entry.date,primary:entry.p,backup:entry.b},entry.w):null;
  const key=route||"unassigned";
  const label=route?roster.byId.get(route).label:"Other / unassigned historical reviews";
  if(!groups.has(key))groups.set(key,{key,label,reviews:[],playlist:route});
  groups.get(key).reviews.push({...entry,url});
 }
 if(roster)for(const [key,t] of roster.byId)if(!groups.has(key))groups.set(key,{key,label:t.label,reviews:[],playlist:key});
 return [...groups.values()].sort((a,b)=>Number(!a.playlist)-Number(!b.playlist)||Number(a.key.startsWith("legacy-"))-Number(b.key.startsWith("legacy-"))||a.label.localeCompare(b.label)).map(group=>{
  group.reviews.sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
  return group;
 });
}
const localDrafts=new Set(["2026-12-09-office-neurology","2026-12-09-hpb","2026-12-16-neurovascular","2026-12-16-hpb"]);
const iso=d=>d.toISOString().slice(0,10);
const dateOf=s=>new Date(s+"T12:00:00Z");
const shift=(s,n)=>{const d=dateOf(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
function easternToday(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+"-"+p.month+"-"+p.day;
}
function schedule(date){
 const c=window.ALLMED_EDITORIAL_SCHEDULE,m=window.ALLMED_SCHEDULE_MODEL;
 if(missingRevision(date))return [];
 if(c&&m&&date>=c.effective)return [...new Set(m.due(c,date).map(t=>t.group))];
 const d=dateOf(date),w=Math.ceil(d.getUTCDate()/7);
 switch(d.getUTCDay()){
 case 0:return w===5?[]:[w%2?"general":"oncology"];
 case 1:return ["hospital"];case 2:return ["cardiac"];
 case 3:return w===5?[]:[w%2?"neurovascular":"office-neurology",["gi","hpb","hpb","colorectal"][w-1]];
 case 4:return ["pulmonary"];case 5:return ["surgery"];case 6:return ["renal"];
 default:return [];
 }
}
function datesFor(end){return Array.from({length:14},(_,i)=>shift(end,i-13))}
function classify(id, meta){
 const explicit=meta.map(x=>x.department_id).find(k=>Object.hasOwn(DEPTS,k));if(explicit)return explicit;
 const s=[id,...meta.flatMap(x=>[x.department_id,x.department,x.specialty,x.title])].filter(Boolean).join(" ").toLowerCase();
 if(/oral[- ](?:and[- ])?maxillofacial/.test(s))return "oral-maxillofacial";
 if(/dentistry|endodont|periodont/.test(s))return "dentistry";
 if(/outpatient[- ]pediatrics|pediatric[- ](?:hospital[- ]medicine|emergency[- ]medicine|intensive[- ]care)/.test(s))return "pediatrics";
 if(/podiatr/.test(s))return "podiatry";
 if(/breast[- ]medicine|breast[- ]surgery/.test(s))return "breast";
 if(/gynecology|gynaecology/.test(s))return "gynecology";
 if(/office[- ]neurology|movement neurology|neurodegenerative/.test(s))return "office-neurology";
 if(/neurovascular|cerebrovascular|vascular neurology/.test(s))return "neurovascular";
 if(/hepatopancreat|\bhpb\b/.test(s))return "hpb";
 if(/colorectal/.test(s))return "colorectal";
 if(/general[- ]gi|gastrointestinal|gastroenterology/.test(s))return "gi";
 if(/hematology|oncology|\boncology\b/.test(s))return "oncology";
 if(/nephrology|urology|\brenal\b/.test(s))return "renal";
 if(/pulmonary|thoracic/.test(s))return "pulmonary";
 if(/vascular surgery|general surgery|surgical critical|\bsurgery\b/.test(s)&&!/cardio/.test(s))return "surgery";
 if(/cardio|electrophysiology|\bcardiac\b/.test(s))return "cardiac";
 if(/hospital|acute care|emergency medicine|critical care/.test(s))return "hospital";
 if(/general medicine|family medicine|\bgeneral\b/.test(s))return "general";
 return Object.keys(DEPTS).find(k=>meta.some(x=>x.department_id===k))||"";
}
function indexedRows(briefs,primary,backup){
 const types=/^(?:specialty|department(?:al)?|am-ser)\b/i,ids=/^(?:specialty|department(?:al)?|am-ser)[-_]/i;
 const written=new Map(briefs.filter(b=>b&&typeof b.id==="string").map(b=>[b.id,b]));
 return [...new Set([...written.keys(),...Object.keys(primary),...Object.keys(backup)])].flatMap(id=>{
 const w=written.get(id),p=primary[id],b=backup[id],meta=[w,p,b].filter(Boolean);
 if(!ids.test(id)&&!meta.some(x=>types.test(x.type||"")))return [];
 const date=meta.map(x=>x.date).find(x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x))||id.match(/\d{4}-\d{2}-\d{2}/)?.[0];
 return date?[{id,date,dept:classify(id,meta),title:meta.map(x=>x.title).find(Boolean)||id,w,p,b}]:[];
 });
}
function slotsFor(date,rows){
 const actual=rows.filter(r=>r.date===date);
 const c=window.ALLMED_EDITORIAL_SCHEDULE,m=window.ALLMED_SCHEDULE_MODEL;
 if(c&&m?.revision?.(c,date)){
  const due=m.due(c,date),seen=new Set();
  const slots=due.map(t=>{const items=actual.filter(r=>r.id==="departmental-"+date+"-"+t.id);items.forEach(r=>seen.add(r.id));return {key:date+"-"+t.id,date,dept:t.group,label:t.label,items}});
  return [...slots,...actual.filter(r=>!seen.has(r.id)).map(r=>({key:date+"-indexed-"+r.id,date,dept:r.dept,items:[r]}))];
 }
 return [...schedule(date).map(dept=>({key:date+"-"+dept,date,dept,items:actual.filter(r=>r.dept===dept)})),
 ...actual.filter(r=>!schedule(date).includes(r.dept)).map(r=>({key:date+"-indexed-"+r.id,date,dept:r.dept,
     label:window.ALLMED_DEPARTMENT_PLAYLIST?.historicalOrthopedicRoute(r.id)?r.title.split(" • ")[0]:undefined,items:[r]}))];
}

const $=id=>document.getElementById(id), root=new URL("./",location.href);
const mode=new URLSearchParams(location.search).get("mode")==="read"?"read":"listen";
const latest=easternToday();
let end=latest,rows=[],failed=false,loading=true,selected="";
const linkedDate=location.hash.match(/^#(\d{4}-\d{2}-\d{2})-/)?.[1];
if(linkedDate&&linkedDate<=latest&&Number.isFinite(dateOf(linkedDate).getTime())){const offset=Math.floor((dateOf(latest)-dateOf(linkedDate))/86400000/14);end=shift(latest,-14*offset)}
const make=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text||"";if(parent)parent.append(n);return n};
const fmt=(s,opts)=>new Intl.DateTimeFormat("en-US",{timeZone:"UTC",...opts}).format(dateOf(s));
function safePath(r){if(!r?.file||/hold|pending|unpublished/i.test(r.publication_status||""))return null;try{const u=new URL(r.file,root);return u.origin===root.origin&&u.pathname.startsWith(root.pathname)&&!u.username&&!u.password?u.href:null}catch{return null}}
function usable(s){return s.items.some(r=>mode==="read"?safePath(r.w):safePath(r.p)||safePath(r.b))}
function state(s){if(usable(s))return mode==="read"?"Read":"Listen";if(loading)return "Checking…";if(localDrafts.has(s.key))return "Local draft · not released";if(failed)return "Index unavailable";return "Pending"}
function anchor(parent,label,href){const a=make("a",label,parent);a.href=href;return a}

function inlineWrittenReader(parent,link,title){
 const reader=make("section","",parent);reader.hidden=true;
 reader.style.cssText="margin:1rem 0;min-width:0;max-width:100%";
 const bar=make("div","",reader);bar.style.cssText="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:.5rem";
 const close=make("button","Close text",bar);close.type="button";close.className="button button-secondary";
 const status=make("p","",reader);status.setAttribute("role","status");
 const frame=make("iframe","",reader);frame.title=title;frame.setAttribute("sandbox","allow-same-origin");frame.style.cssText="display:block;width:100%;max-width:100%;height:65vh;min-height:240px;border:1px solid currentColor";
 frame.dataset.reviewReader="true";
 let generation=0;
 link.setAttribute("aria-expanded","false");
 function hide(){generation++;reader.hidden=true;link.setAttribute("aria-expanded","false");frame.removeAttribute("srcdoc")}
 close.onclick=()=>{hide();link.focus()};
 link.addEventListener("click",async e=>{
  if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();if(!reader.hidden){hide();return}
  reader.hidden=false;link.setAttribute("aria-expanded","true");status.textContent="Loading written review…";const request=++generation;
  reader.scrollIntoView({block:"nearest"});
  try{
   const response=await fetch(link.href);if(!response.ok)throw Error("HTTP "+response.status);
   const source=await response.text();if(request!==generation)return;
   const safe=source.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
   frame.srcdoc='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,Helvetica,sans-serif}*{box-sizing:border-box}body{margin:0;padding:clamp(1rem,3vw,2rem);max-width:76rem}pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;color:inherit}</style></head><body><pre>'+safe+'</pre></body></html>';
   status.textContent="";
  }catch{if(request!==generation)return;status.textContent="Unable to load the review. ";anchor(status,"Open original TXT",link.href)}
 });
}

function openWrittenSpecialty(){
 const hash=location.hash.slice(1);
 if(!/^specialty-section-[a-z-]+$/.test(hash))return;
 const entry=$(hash);
 if(entry?.tagName==="DETAILS"){
  entry.open=true;
  requestAnimationFrame(()=>entry.scrollIntoView({block:"start"}));
 }
}
function showWrittenDirectory(){
 const sections=$("ser-specialty-sections");
 if(!Array.isArray(window.BRIEFS)){
  $("ser-directory-summary").textContent="The written review index is unavailable.";
  return;
 }
 const groups=writtenSpecialtyGroups(indexedRows(window.BRIEFS,{},{}),safePath);
 const count=groups.reduce((n,g)=>n+g.reviews.length,0);
 $("ser-directory-summary").textContent=count?count+" written reviews across "+groups.filter(g=>g.reviews.length).length+" active specialty sections. Scheduled departments without releases remain visible.":"No published written specialty reviews are indexed yet.";
 for(const group of groups){
  const box=make("details","",sections);box.id="specialty-section-"+group.key;
  make("summary",group.label+" ("+group.reviews.length+")",box);
  if(group.playlist){const p=make("p","",box);anchor(p,"Open department playlist","all-specialties-playlist.html?department="+encodeURIComponent(group.playlist));}
  if(!group.reviews.length){make("p","No published review yet. "+(group.key==="podiatry"&&!window.ALLMED_EDITORIAL_SCHEDULE?.departmentals?.revision?"Scheduled second and fourth Fridays, starting January 8, 2027.":"Scheduled editions will appear here when released."),box);continue;}
  const list=make("ul","",box);
  for(const review of group.reviews){
   const date=fmt(review.date,{month:"long",day:"numeric",year:"numeric"});
   const li=make("li","",list);
   const l=anchor(li,date,review.url);
   l.setAttribute("aria-label","Read "+group.label+" review for "+date);
   const transcript=safePath({file:review.w.narration_file,publication_status:review.w.publication_status});
   if(transcript){li.append(" · ");anchor(li,"Narration TXT",transcript).download="";}
   inlineWrittenReader(li,l,group.label+" — "+date);
  }
 }
 openWrittenSpecialty();
 addEventListener("hashchange",openWrittenSpecialty);
}
function detail(s,focus=false){
 selected=s.key;document.querySelectorAll(".ser-slot").forEach(a=>{if(a.dataset.key===selected)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")});
 const panel=$("ser-detail");panel.replaceChildren();
 make("p",fmt(s.date,{weekday:"long",month:"long",day:"numeric",year:"numeric"}),panel).className="ser-muted";
 const heading=make("h3",s.label||DEPTS[s.dept]?.[1]||s.items[0]?.title||"Specialty review",panel);heading.tabIndex=-1;
 if(!s.items.length){make("p",state(s),panel);make("p",localDrafts.has(s.key)?"Short local audio drafts exist but are not indexed for public playback. Full departmental edition pending.":"No matching released edition is indexed for this slot.",panel)}
 for(const r of s.items){
 const a=make("article","",panel);make("h4",r.title,a);
 const selector=window.ALLMED_DEPARTMENT_PLAYLIST,policy=window.ALLMED_EDITORIAL_SCHEDULE;
 const route=selector&&policy?selector.routeFor(selector.policyTracks(policy,latest),{id:r.id,date:r.date,primary:r.p,backup:r.b},r.w):null;
 if(route){const p=make("p","",a);anchor(p,"Open department playlist","all-specialties-playlist.html?department="+encodeURIComponent(route));}
 if(mode==="listen"){
 for(const [label,record] of [["Primary narration",r.p],["Backup narration",r.b]]){
 const src=safePath(record);
 if(!src){make("p",label+" unavailable or pending.",a);continue}
 const status=record.publication_status||"unspecified";
 make("p",label+" · "+(/draft/i.test(status)?"Audio draft":status)+" · Verification: "+(record.verification?.level||"unspecified")+" · "+(record.provider||"provider unspecified"),a);
 const audio=make("audio","",a);audio.src=src;audio.controls=true;audio.preload="none";audio.setAttribute("aria-label",label+" — "+r.title);
 audio.addEventListener("play",()=>panel.querySelectorAll("audio").forEach(other=>{if(other!==audio)other.pause()}));
 anchor(a,"Download "+label.toLowerCase(),src).download="";
 }
 }
 const w=safePath(r.w);const writtenLink=w?anchor(a,"Read written review",w):null;if(!w) make("p","Written review unavailable or pending.",a);
 const transcript=safePath({file:r.w?.narration_file,publication_status:r.w?.publication_status});
 if(transcript){a.append(" · ");anchor(a,"Download narration TXT",transcript).download="";}
 if(writtenLink)inlineWrittenReader(a,writtenLink,r.title);
 }
 if(focus)heading.focus({preventScroll:true});
}
function draw(){
 const dates=datesFor(end), slots=dates.flatMap(d=>slotsFor(d,rows));
 $("ser-range").textContent=fmt(dates[0],{month:"short",day:"numeric",year:"numeric"})+" – "+fmt(end,{month:"short",day:"numeric",year:"numeric"});
 $("ser-next").disabled=end>=latest;$("ser-current").disabled=end===latest;
 $("ser-summary").textContent=slots.filter(usable).length+" of "+slots.length+" slots with indexed "+(mode==="read"?"written reviews":"audio")+" · "+(loading?"checking indexes":failed?"one or more indexes unavailable":"pending items remain visible");
 const table=$("ser-grid");table.replaceChildren();
 dates.slice(0,7).forEach(d=>{const h=make("div",fmt(d,{weekday:"short"}),table);h.className="ser-weekday"});
 for(const d of dates){
 const cell=make("div","",table);cell.className="ser-day";
 make("p",fmt(d,{month:"short",day:"numeric"}),cell).className="ser-date";
 const ss=slots.filter(s=>s.date===d);
 if(!ss.length)make("p",missingRevision(d)?"Schedule unavailable":"Unassigned",cell).className="ser-muted";
 for(const s of ss){
 const a=anchor(cell,"","#"+encodeURIComponent(s.key));a.className="ser-slot";a.dataset.key=s.key;
 make("span",s.label||DEPTS[s.dept]?.[0]||s.items[0]?.title||"Specialty",a);
 make("small",s.items.length ? s.items.length+" edition"+(s.items.length===1?"":"s")+" · "+(s.items.filter(r=>safePath(r.w)).length)+" text · "+s.items.filter(r=>safePath(r.p)||safePath(r.b)).length+" audio" : state(s),a);if(usable(s))a.classList.add("ser-ready");
 a.addEventListener("click",e=>{e.preventDefault();history.replaceState(null,"",a.hash);detail(s,true)});
 }
 }
 const requested=(()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return ""}})();
 const chosen=slots.find(s=>s.key===requested)||slots.find(s=>s.key===selected)||slots.find(usable)||slots[0];
 if(chosen)detail(chosen);else $("ser-detail").textContent="No scheduled items in this period.";
}
async function readIndex(path){try{const r=await fetch(new URL(path,root),{cache:"no-cache"});if(!r.ok)throw Error();const data=await r.json();if(!data||typeof data!=="object"||Array.isArray(data))throw Error();return data}catch{failed=true;return {}}}
$("ser-prev").onclick=()=>{end=shift(end,-14);selected="";history.replaceState(null,"",location.pathname+location.search);draw()};
$("ser-next").onclick=()=>{end=shift(end,14);if(end>latest)end=latest;selected="";history.replaceState(null,"",location.pathname+location.search);draw()};
$("ser-current").onclick=()=>{end=latest;selected="";history.replaceState(null,"",location.pathname+location.search);draw()};
$("ser-mode").textContent=mode==="read"?"Switch to audio":"Switch to text only";$("ser-mode").href=mode==="read"?"specialty-weekly.html":"specialty-weekly.html?mode=read";
if(mode==="read")document.body.classList.add("ser-read");
draw();
showWrittenDirectory();
Promise.all([readIndex("audio/index.json"),readIndex("audio/backup-index.json")]).then(([p,b])=>{if(!Array.isArray(window.BRIEFS))failed=true;rows=indexedRows(Array.isArray(window.BRIEFS)?window.BRIEFS:[],p,b);loading=false;draw()});
