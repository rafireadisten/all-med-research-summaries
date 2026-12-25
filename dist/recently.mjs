
const ISO=/^\d{4}-\d{2}-\d{2}$/;
const SPECIAL=/^(?:specialty|department(?:al)?|am-ser)\b/i;
const SPECIAL_ID=/^(?:specialty|department(?:al)?|am-ser)[-_]/i;
const MEDIA=/^audio\/[\w-]+\.mp3$/;
const TEXT=/^briefs\/[\w.-]+\.(?:txt|md|html)$/;
export function easternDay(now=new Date()) {
 const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).map(p=>[p.type,p.value]));
 return parts.year+"-"+parts.month+"-"+parts.day;
}
export function startOfWindow(day,n) {const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()-n+1);return d.toISOString().slice(0,10)}
const inWindow=(date,day,n)=>ISO.test(date)&&date>=startOfWindow(day,n)&&date<=day;
const audio=r=>r&&MEDIA.test(r.file||"")?r:null;
const written=r=>r&&TEXT.test(r.file||"")?r:null;
const dateLabel=date=>new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z"));
const titleWithoutDate=(title,date)=>String(title||"").replace(new RegExp("\\s*[•·]\\s*"+date+"$"),"").trim();
export function recentModel(briefs,primary,backup,chapters,day) {
 const texts=new Map(briefs.filter(r=>r&&typeof r.id==="string"&&written(r)).map(r=>[r.id,r]));
 const rows=[...new Set([...texts.keys(),...Object.keys(primary),...Object.keys(backup)])].flatMap(id=>{
  const w=texts.get(id),p=audio(primary[id]),b=audio(backup[id]);
  if(!w&&!p&&!b)return [];
  const meta=[w,p,b].filter(Boolean);
  const date=meta.map(r=>r.date).find(d=>ISO.test(d||""))||id.match(/\d{4}-\d{2}-\d{2}/)?.[0]||"";
  if(!ISO.test(date))return [];
  const specialty=SPECIAL_ID.test(id)||meta.some(r=>SPECIAL.test(r.type||""));
  const isDaily=ISO.test(id)&&!specialty&&meta.every(r=>!r.type||r.type==="Daily brief");
  const type=specialty?"Specialty review":isDaily?"Daily brief":meta.map(r=>r.type).find(Boolean)||"Research publication";
  const title=titleWithoutDate(meta.map(r=>r.title).find(Boolean)||meta.map(r=>r.department||r.specialty).find(Boolean)|| (isDaily?"Daily medical evidence brief":id),date);
  return [{id,date,type,title,w,p,b,specialty,isDaily}];
 }).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 const daily=rows.filter(r=>r.isDaily&&inWindow(r.date,day,3)&&(r.p||r.b));
 const specialty=rows.filter(r=>r.specialty&&inWindow(r.date,day,3)&&(r.p||r.b));
 const chapterDates=new Set(chapters.map(chapter=>chapter.date));
 const feed=rows.filter(r=>inWindow(r.date,day,7)&&!/^monthly-/i.test(r.id)&&
  !(r.id==="in-depth-"+r.date&&chapterDates.has(r.date)));
 for(const c of chapters)if(inWindow(c.date,day,7)) {
  const id="in-depth-"+c.date;
  feed.push({id,date:c.date,type:"In-Depth",title:c.title,chapter:c.url,p:audio(primary[id]),b:audio(backup[id])});
 }
 feed.sort((a,b)=>b.date.localeCompare(a.date)||a.type.localeCompare(b.type)||a.title.localeCompare(b.title));
 return {daily,specialty,feed};
}
const classification=(r,backup=false)=>"Publication: "+(r.publication_status||"unspecified")+" · Verification: "+(r.verification?.level||"unspecified")+(backup?" · Backup":"");
function boot(){
 const root=new URL("./",location.href),day=easternDay();
 const $=id=>document.getElementById(id);
 const add=(parent,tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n};
 const link=(parent,label,path)=>{const a=add(parent,"a",label);a.href=new URL(path,root);return a};
 const clear=node=>{node.replaceChildren();node.setAttribute("aria-busy","false")};
 const notes=[];
 $("recent-period").textContent=dateLabel(startOfWindow(day,7))+" – "+dateLabel(day)+" · Eastern time · edition dates";
 async function request(path,format){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{const r=await fetch(new URL(path,root),{cache:"no-cache",signal:controller.signal});if(!r.ok)throw Error(r.status);return format==="json"?await r.json():new DOMParser().parseFromString(await r.text(),"text/html");}catch{notes.push(path);return null}finally{clearTimeout(timer)}
 }
 function readLinks(row,parent,includeAudio=true){
  if(row.w){
   const a=link(parent,"Read",row.w.file);
   a.setAttribute("aria-expanded","false");
   a.addEventListener("click",async event=>{
    if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
    event.preventDefault();
    const host=parent.closest(".recent-row")||parent.parentElement;
    const existing=host.querySelector(".recent-inline-reader");
    if(existing){existing.remove();a.setAttribute("aria-expanded","false");return}
    const reader=add(host,"section",undefined,"recent-inline-reader");
    reader.style.cssText="grid-column:1/-1;min-width:0;width:100%;margin-top:.5rem";
    reader.setAttribute("aria-label",row.title);
    const header=add(reader,"div");
    header.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:.5rem";
    add(header,"strong",row.title);
    const close=add(header,"button","Close");
    close.type="button";
    close.addEventListener("click",()=>{reader.remove();a.setAttribute("aria-expanded","false");a.focus({preventScroll:true})});
    const status=add(reader,"p","Loading written review…","recent-meta");
    status.setAttribute("role","status");
    const frame=add(reader,"iframe");
    frame.title="Written review: "+row.title;
    frame.setAttribute("data-review-reader","");
    frame.style.cssText="display:block;width:100%;height:clamp(20rem,65vh,48rem);border:0";
    frame.hidden=true;
    a.setAttribute("aria-expanded","true");
    try{
     const response=await fetch(a.href,{cache:"no-cache"});
     if(!response.ok)throw Error("Review unavailable");
     let text=await response.text();
     if(/\.html(?:[?#]|$)/i.test(a.href)){
      const doc=new DOMParser().parseFromString(text,"text/html");
      const body=doc.querySelector("main article, main, article")||doc.body;
      body.querySelectorAll("script,style,nav,header,footer,audio,video").forEach(n=>n.remove());
      text=body.innerText||body.textContent||"";
     }
     if(!reader.isConnected)return;
     const safe=text.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);
     frame.srcdoc='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,Helvetica,sans-serif}*{box-sizing:border-box}body{margin:0;padding:clamp(.75rem,3vw,2rem)}pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;color:inherit}</style></head><body><pre>'+safe+'</pre></body></html>';
     frame.hidden=false;status.hidden=true;
    }catch{
     if(!reader.isConnected)return;
     frame.remove();
     status.textContent="Unable to load the review inline. ";
     link(status,"Open original text",row.w.file);
    }
   });
  }
  if(row.chapter)link(parent,"Open chapter",row.chapter);
  if(includeAudio&&row.p)link(parent,"MP3",row.p.file);
  if(includeAudio&&row.b&&row.b.file!==row.p?.file)link(parent,"Backup",row.b.file);
 }
 function queue(node,rows,label){
  clear(node);
  if(!rows.length){add(node,"p",notes.some(x=>x.startsWith("audio/"))?"Recording index unavailable. Try the full library.":"No indexed recordings in this date range.","recent-meta");return}
  const status=add(node,"div",undefined,"recent-now"),title=add(status,"strong",""),meta=add(status,"p","","recent-meta");status.setAttribute("aria-live","polite");
  const player=add(node,"audio",undefined,"recent-player");player.controls=true;player.preload="none";player.setAttribute("aria-label",label);
  const list=add(node,"ol",undefined,"recent-queue"),buttons=[];
  let current=0,usingBackup=false,started=false;
  function updateLabel(message){
   const row=rows[current],r=usingBackup?row.b:row.p;
   title.textContent=row.title+" · "+dateLabel(row.date);
   meta.textContent=message||classification(r,usingBackup);
   buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===current)));
  }
  function play(){started=true;player.play().catch(()=>{meta.textContent=classification(usingBackup?rows[current].b:rows[current].p,usingBackup)+" · Press play to continue."})}
  function select(i,autoplay){
   if(i>=rows.length){started=false;updateLabel("End of playlist · "+classification(usingBackup?rows[current].b:rows[current].p,usingBackup));return}
   current=i;usingBackup=!rows[i].p;started=autoplay;player.src=new URL((usingBackup?rows[i].b:rows[i].p).file,root);updateLabel();if(autoplay)play()
  }
  rows.forEach((row,i)=>{
   const li=add(list,"li",undefined,"recent-row"),button=add(li,"button",row.title,"recent-track");
   button.type="button";button.setAttribute("aria-pressed","false");add(button,"span",dateLabel(row.date)+" · "+classification(row.p||row.b,!row.p),"recent-meta");button.addEventListener("click",()=>select(i,true));buttons.push(button);
   const actions=add(li,"div",undefined,"recent-actions");readLinks(row,actions);
   if(row.p&&row.b&&row.p.file!==row.b.file){const backupLink=actions.lastElementChild;backupLink.title=classification(row.b,true)}
  });
  player.addEventListener("play",()=>{started=true});
  player.addEventListener("ended",()=>select(current+1,true));
  player.addEventListener("error",()=>{const row=rows[current];if(!usingBackup&&row.b&&row.b.file!==row.p.file){usingBackup=true;player.src=new URL(row.b.file,root);updateLabel();if(started)play()}else if(started&&current+1<rows.length){select(current+1,true)}else{started=false;updateLabel("Recording unavailable · "+classification(usingBackup?row.b:row.p,usingBackup))}});
  select(0,false);
 }
 function feed(node,rows){
  clear(node);if(!rows.length){add(node,"p","No indexed editions in this date range.","recent-meta");return}
  let last="",list;
  for(const row of rows){
   if(last!==row.date){last=row.date;add(node,"h3",dateLabel(last),"recent-feed-date");list=add(node,"ul",undefined,"recent-feed-list")}
   const li=add(list,"li",undefined,"recent-row"),copy=add(li,"div",row.title,"recent-feed-title");
   const rec=row.p||row.b;
   add(copy,"span",row.type+(rec?" · "+classification(rec,!row.p):""),"recent-meta");
   const actions=add(li,"div",undefined,"recent-actions");readLinks(row,actions);
  }
 }
 function monthlyPanel(node,editions,primary,backup){
  clear(node);const edition=editions[0];
  if(!edition){add(node,"p","Monthly index unavailable. Browse the full monthly review library.","recent-meta");return}
  const h=add(node,"h3",undefined,"recent-month-title");link(h,edition.title,edition.url);
  const row={id:edition.id,date:edition.id.slice(8)+"-01",title:edition.title,p:audio(primary[edition.id]),b:audio(backup[edition.id])};
  if(row.p||row.b){
   const r=row.p||row.b;add(node,"p",classification(r,!row.p),"recent-meta");
   const player=add(node,"audio",undefined,"recent-player");player.controls=true;player.preload="none";player.src=new URL(r.file,root);player.setAttribute("aria-label","Monthly review narration");
   if(row.p&&row.b&&row.p.file!==row.b.file)player.addEventListener("error",()=>{player.src=new URL(row.b.file,root)},{once:true});
   readLinks(row,add(node,"div",undefined,"recent-actions"));
  }else add(node,"p","Narration not indexed for this edition.","recent-meta");
  link(add(node,"p",undefined,"recent-archive"),"Open complete monthly review",edition.url);
 }
 async function init(){
  const [p,b,ch,mo]=await Promise.all([request("audio/index.json","json"),request("audio/backup-index.json","json"),request("in-depth/index.html","html"),request("monthly.html","html")]);
  const primary=p&&typeof p==="object"?p:{},backup=b&&typeof b==="object"?b:{};
  const briefs=Array.isArray(window.BRIEFS)?window.BRIEFS:[];
  if(!Array.isArray(window.BRIEFS))notes.push("briefs.js");
  const chapters=Array.from(ch?.querySelectorAll("li.chapter a:first-of-type")||[]).flatMap(a=>{const date=a.closest("li").id,href=a.getAttribute("href");return ISO.test(date)&&href?[{date,title:a.textContent,url:new URL(href,new URL("in-depth/index.html",root)).href}]:[]});
  const monthly=Array.from(mo?.querySelectorAll("main section a")||[]).flatMap(a=>{const href=a.getAttribute("href")||"",month=href.match(/^monthly\/(\d{4}-\d{2})\/(?:index\.html)?$/)?.[1];return month?[{id:"monthly-"+month,title:a.textContent,url:new URL(href,root).href}]:[]}).sort((a,b)=>b.id.localeCompare(a.id));
  const model=recentModel(briefs,primary,backup,chapters,day);
  queue($("recent-daily"),model.daily,"Recent daily brief playlist");
  queue($("recent-specialty"),model.specialty,"Recent specialty narration playlist");
  feed($("recent-feed"),model.feed);monthlyPanel($("recent-monthly"),monthly,primary,backup);
  if(notes.length){const n=$("recent-notice");n.hidden=false;n.textContent="Some publication indexes could not load. Available editions are shown; use the full libraries for additional material."}
 }
 init().catch(()=>{const n=$("recent-notice");n.hidden=false;n.textContent="Unable to display one or more recent collections. The library links above remain available.";for(const id of ["recent-daily","recent-specialty","recent-feed","recent-monthly"]){const node=$(id);if(node.getAttribute("aria-busy")==="true"){clear(node);add(node,"p","Collection unavailable.","recent-meta")}}});
}
if(typeof document!=="undefined")boot();
