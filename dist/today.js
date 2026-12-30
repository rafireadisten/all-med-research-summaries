// TODAY is a release-only view, refreshed on Eastern publication checkpoints.
(function(root){
 "use strict";
 const datePattern=/^\d{4}-\d{2}-\d{2}$/;
 const safeId=id=>typeof id==="string"&&/^[\w-]+$/.test(id);
 const briefPath=p=>typeof p==="string"&&/^briefs\/[\w-]+\.(?:txt|md)$/.test(p);
 const audioPath=p=>typeof p==="string"&&/^audio\/[\w-]+\.mp3$/.test(p);
 const isWithheld=x=>/hold|pending|unpublished|draft/i.test(x?.publication_status||"");
 const specialty=(id,x)=>/^(?:departmental|department|specialty|am-ser)[-_]/i.test(id)||/^(?:specialty|department(?:al)?|am-ser)\b/i.test(x?.type||"");
 function eastern(now=new Date()){
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now).map(x=>[x.type,x.value]));
  const date=p.year+"-"+p.month+"-"+p.day,hour=Number(p.hour),slot=[0,6,12,14,18].filter(h=>h<=hour).at(-1);
  return {date,hour,slot,key:date+"-"+slot};
 }
 function model({date,briefs=[],primary={},backup={},chapters=[],schedule=null,scheduleModel=root.ALLMED_SCHEDULE_MODEL,failed=false}){
  const byId=new Map(briefs.filter(b=>safeId(b?.id)&&b.date===date&&briefPath(b.file)&&!isWithheld(b)).map(b=>[b.id,b]));
  const validAudio=(r,id)=>r&&audioPath(r.file)&&!isWithheld(r)&&(r.date===date||(!r.date&&(id===date||id==="in-depth-"+date||byId.has(id))));
  const all=new Set([date,"in-depth-"+date,...byId.keys(),...Object.keys(primary).filter(id=>safeId(id)&&validAudio(primary[id],id)),...Object.keys(backup).filter(id=>safeId(id)&&validAudio(backup[id],id))]);
  const row=id=>{
   const w=byId.get(id),p=validAudio(primary[id],id)?primary[id]:null,b=validAudio(backup[id],id)?backup[id]:null,ch=id==="in-depth-"+date?chapters.find(x=>x.date===date&&x.url==="in-depth/"+date+".html"):null;
   return {id,title:w?.title||p?.title||b?.title||ch?.title||id,w:w||null,p,b,ch:ch||null};
  };
  const daily=row(date);daily.title=daily.w?.title||"Daily clinical evidence brief";
  const depth=row("in-depth-"+date);depth.title=depth.ch?.title||depth.p?.title||depth.b?.title||"In-Depth research review";
  const due=schedule&&scheduleModel&&date>=schedule.effective?scheduleModel.due(schedule,date):[];
  const assigned=new Map(due.map(t=>["departmental-"+date+"-"+t.id,t]));
  const depts=[],other=[];
  for(const id of all){
   if(id===daily.id||id===depth.id)continue;
   const r=row(id);
   if(specialty(id,r.w||r.p||r.b)){
    const t=assigned.get(id);
    if(t){r.assigned=true;r.title=r.w?.title||r.p?.title||r.b?.title||t.label;assigned.delete(id);}
    else r.assigned=false;
    if(r.w||r.p||r.b)depts.push(r);
   }else if(r.w||r.p||r.b)other.push(r);
  }
  for(const [id,t] of assigned){const r=row(id);r.assigned=true;r.title=t.label;depts.push(r);}
  depts.sort((a,b)=>Number(b.assigned)-Number(a.assigned)||a.title.localeCompare(b.title));
  other.sort((a,b)=>a.title.localeCompare(b.title));
  return {date,daily:[daily],depth:[depth],specialty:depts,additional:other,scheduleKnown:!!(schedule&&scheduleModel&&date>=schedule.effective),failed};
 }
 root.ALLMED_TODAY_MODEL={eastern,model};
 if(typeof document==="undefined")return;
 const $=id=>document.getElementById(id),nodes=Object.fromEntries(["daily","depth","specialty","additional"].map(k=>[k,$("today-"+k)]));
 const make=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text??"";if(parent)parent.append(n);return n;};
 const link=(text,url,parent)=>{const a=make("a",text,parent);a.href=url;return a;};
 const escape=text=>text.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);
 const cache=new Map(),groups=new Map();let lastKey="",inFlight=false,currentDay="";
 async function get(path,format="json"){
  const r=await fetch(path,{cache:"no-store"});
  if(!r.ok)throw Error("Index unavailable: "+path);
  return format==="text"?r.text():r.json();
 }
 async function readChapters(){
  const html=await get("in-depth/index.html","text"),doc=new DOMParser().parseFromString(html,"text/html");
  return [...doc.querySelectorAll("li.chapter")].flatMap(li=>{
   const a=li.querySelector("a"),date=li.id;
   return a&&datePattern.test(date)&&a.getAttribute("href")===date+".html"?[{date,title:a.textContent,url:"in-depth/"+date+".html"}]:[];
  });
 }
 function inlineReader(path,label,parent){
  const links=make("div","",parent);links.className="today-links";
  const open=link(label,path,links);open.setAttribute("aria-expanded","false");
  link("Open original",path,links);
  const reader=make("div","",parent);reader.className="today-reader";reader.hidden=true;
  const close=make("button","Close text",reader);close.className="button button-secondary";close.type="button";
  const status=make("p","",reader);status.setAttribute("role","status");
  let generation=0,frame=null;
  function hide(){generation++;reader.hidden=true;open.setAttribute("aria-expanded","false");frame?.remove();frame=null;}
  close.onclick=()=>{hide();open.focus();};
  open.addEventListener("click",async e=>{
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();if(!reader.hidden){hide();return;}
   reader.hidden=false;open.setAttribute("aria-expanded","true");status.textContent="Loading text…";const token=++generation;
   try{
    const text=await get(path,"text");if(token!==generation)return;
    frame=make("iframe","",reader);frame.title="Written review";frame.setAttribute("data-review-reader","");frame.setAttribute("sandbox","allow-same-origin");
    frame.srcdoc='<!doctype html><html lang="en"><meta charset="utf-8"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,sans-serif}body{margin:0;padding:1rem}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0}</style><body><pre>'+escape(text)+'</pre></body></html>';
    status.textContent="";
   }catch{if(token===generation)status.textContent="Unable to load text. Use Open original.";}
  });
 }
 function card(r,kind,failed){
  const article=make("article","");article.className="today-card";article.dataset.publicationId=r.id;
  make("h3",r.title,article);
  const info=make("p","",article);info.className="today-note";
  const text=!!(r.w||r.ch),audio=r.p||r.b;
  info.textContent=[kind==="specialty"?(r.assigned?"Assigned for today":"Additional specialty edition"):null,text?"Written edition available":failed?"Written edition not confirmed":"Written edition pending",audio?"Narration available":failed?"Narration not confirmed":"Narration pending"].filter(Boolean).join(" · ");
  if(r.w?.summary)make("p",r.w.summary,article);
  if(audio){
   const a=make("audio","",article);a.controls=true;a.preload="none";a.src=audio.file;a.setAttribute("aria-label",r.title+" narration");
   const meta=make("p",[(audio.provider||"Narration"),audio.verification?.level?"Evidence verification: "+audio.verification.level:"See written review for evidence verification",audio.publication_status?"Publication: "+audio.publication_status:null].filter(Boolean).join(" · "),article);meta.className="today-note";
   const dl=link("Download MP3",audio.file,make("p","",article));dl.download="";
   if(r.p&&r.b&&r.p.file!==r.b.file)a.addEventListener("error",()=>{const resume=!a.paused;a.src=r.b.file;dl.href=r.b.file;meta.textContent="Backup narration · See written review for evidence verification";if(resume)a.play().catch(()=>{});},{once:true});
  }
  if(r.w?.file)inlineReader(r.w.file,"Read along · written review",article);
  if(r.w?.narration_file==="briefs/"+r.id+"-narration.txt"){const l=link("Download narration TXT",r.w.narration_file,make("p","",article));l.download="";}
  if(r.ch){link("Read article and charts",r.ch.url,make("p","",article));if(audio)inlineReader("in-depth/"+r.ch.date+"-narration.txt","Read along · narration text",article);}
  if(!text&&!audio)make("p",failed?"Publication indexes may be incomplete. Refresh to check again.":"Not yet released in the public index.",article);
  return article;
 }
 function repaint(group,rows,failed,empty){
  const parent=nodes[group];if(!parent)return;
  let entries=groups.get(group);if(!entries){entries=new Map();groups.set(group,entries);}
  const wanted=new Set(rows.map(r=>r.id));
  for(const [id,entry] of entries)if(!wanted.has(id)){entry.node.remove();entries.delete(id);}
  if(!rows.length){parent.replaceChildren(make("p",empty));entries.clear();return;}
  if(!entries.size)parent.replaceChildren();
  rows.forEach((r,index)=>{
   const sig=JSON.stringify([r,failed]),old=entries.get(r.id);
   let node=old?.node;
   if(!old||old.sig!==sig){
    // Preserve a playing audio element through a refresh; update the card when playback is idle.
    if(!old||!old.node.querySelector("audio")||old.node.querySelector("audio").paused){
     node=card(r,group,failed);
     if(old)old.node.replaceWith(node);
     entries.set(r.id,{sig,node});
    }
   }
   if(parent.children[index]!==node)parent.insertBefore(node,parent.children[index]||null);
  });
 }
 async function refresh(){
  if(inFlight)return;
  inFlight=true;
  const start=eastern();$("today-refresh").disabled=true;
  try{
   const tasks=[["briefs",()=>get("briefs-index.json")],["primary",()=>get("audio/index.json")],["backup",()=>get("audio/backup-index.json")],["chapters",readChapters],["schedule",()=>get("editorial-schedule.json")]];
   const results=await Promise.allSettled(tasks.map(x=>x[1]()));
   const now=eastern();lastKey=now.key;
   if(now.date!==start.date){lastKey="";return;}
   if(currentDay!==now.date){cache.clear();for(const n of Object.values(nodes))n.replaceChildren();groups.clear();currentDay=now.date;}
   const errors=[];
   for(let i=0;i<results.length;i++){
    const [key]=tasks[i],res=results[i];
    const valid=res.status==="fulfilled"&&(key==="briefs"||key==="chapters"?Array.isArray(res.value):res.value&&typeof res.value==="object"&&!Array.isArray(res.value));
    if(valid)cache.set(key,res.value);else errors.push(key);
   }
   const data=Object.fromEntries(cache),view=model({date:now.date,...data,failed:errors.length>0});
   $("today-date").textContent=new Intl.DateTimeFormat("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}).format(new Date(now.date+"T12:00:00Z"))+" · Eastern time";
   for(const key of ["daily","depth","specialty","additional"])repaint(key,view[key],view.failed,key==="specialty"?(view.scheduleKnown?"No Specialty Weekly reviews assigned or released today.":"Specialty schedule unavailable; refresh to check."):"No additional publications indexed for today.");
   const checked=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date());
   $("today-status").textContent="Last checked "+checked+(errors.length?" · Some indexes unavailable; showing available results.":now.hour>=14?" · Afternoon update checked.":" · Next afternoon check at 2 PM Eastern.");
  }finally{inFlight=false;$("today-refresh").disabled=false;}
 }
 $("today-refresh").onclick=refresh;
 function check(){if(eastern().key!==lastKey)void refresh();}
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check();});
 setInterval(check,30000);void refresh();
})(typeof window==="undefined"?globalThis:window);
