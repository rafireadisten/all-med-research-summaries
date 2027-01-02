import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { strict as assert } from "node:assert";

const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const media = /^(?:audio\/[\w-]+\.mp3|view\/audio\/[\w-]+\.mp3)$/;
const text = /^(?:briefs\/[\w.-]+\.(?:txt|md|html)|in-depth\/\d{4}-\d{2}-\d{2}(?:-narration\.txt|\.html)|monthly\/\d{4}-\d{2}\/(?:index\.html|narration\.txt)|view\/captions\/\d{4}-\d{2}-\d{2}\.txt)$/;
const iso = /^\d{4}-\d{2}-\d{2}$/;
const monthKey = id => id.match(/^monthly-(\d{4}-\d{2})$/)?.[1] || id.match(/^(\d{4}-\d{2})-monthly$/)?.[1];
const monthly = r => !!monthKey(r.id) || /monthly/i.test(r.id+" "+r.type);
const monthlySpecialty = r => monthly(r) && /specialty|department/i.test(r.id+" "+r.type);
export const pageSize = 10;
export const pageName = (stem,n) => stem+(n===1?"":"-"+n)+".html";

export function catalog(briefs,primary,backup,visuals,visualAudio,exists) {
 const byId=new Map(briefs.map(b=>[b.id,b]));
 const valid=r=>r && media.test(r.file||"") && exists(r.file)?r:null;
 const available=p=>text.test(p||"")&&exists(p)?p:null;
 const rows=[];
 for(const id of new Set([...Object.keys(primary),...Object.keys(backup)])){
  const w=byId.get(id),p=valid(primary[id]),b=valid(backup[id]);
  if(!p&&!b)continue;
  const meta=w||p||b;
  const date=[w?.date,p?.date,b?.date,id.match(/\d{4}-\d{2}-\d{2}/)?.[0],monthKey(id)+"-01"].find(x=>iso.test(x||""));
  if(!date)continue;
  const type=meta.type||p?.type||b?.type||"Research publication";
  const depth=/^in-depth-\d{4}-\d{2}-\d{2}$/.test(id);
  const month=monthKey(id);
  const article=available(depth?"in-depth/"+date+".html":month?"monthly/"+month+"/index.html":w?.file)||available(w?.file);
  const read=available(depth?"in-depth/"+date+"-narration.txt":month?"monthly/"+month+"/narration.txt":w?.narration_file)||article;
  rows.push({id,date,type,title:meta.title||id,article,read,p,b:b?.file===p?.file?null:b});
 }
 for(const v of visuals){
  const p=valid(visualAudio[v.date]);if(!p||!iso.test(v.date))continue;
  rows.push({id:"view-"+v.date,date:v.date,type:"View and graphic article",title:v.topic||v.study||v.date,article:"view.html?date="+v.date,read:available(v.caption_file),p,b:null});
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
const status=r=>[r.publication_status||"status unspecified",typeof r.verification==="string"?r.verification:r.verification?.level||"verification unspecified"].join(" · ");
const link=(p,label,attrs="")=>'<a href="'+escape(p)+'" '+attrs+'>'+escape(label)+'</a>';
const renderRow=r=>{
 const selected=r.p||r.b,backup=r.p&&r.b&&r.p.file!==r.b.file?r.b:null;
 return '<article class="content-section am-listen-entry" data-publication="'+escape(r.id)+'"><p class="card-meta"><time datetime="'+escape(r.date)+'">'+escape(r.date)+'</time> · '+escape(r.type)+'</p><h2>'+escape(r.title)+'</h2><p class="card-meta" data-record-status>'+escape((r.p?"":"Backup narration · ")+status(selected))+'</p><audio controls preload="none" src="'+escape(selected.file)+'" aria-label="'+escape(r.title)+' narration"></audio><p class="am-listen-links">'+link(selected.file,r.p?"Primary MP3":"Backup MP3",'data-narration data-record-status="'+escape((r.p?"":"Backup narration · ")+status(selected))+'"')+
 (backup?' · '+link(backup.file,"Backup narration",'data-narration data-record-status="'+escape("Backup narration · "+status(backup))+'"'):"")+
 (r.read?' · '+link(r.read,"Read along",'data-read aria-expanded="false"'):"")+
 (r.article?' · '+link(r.article,"Open All Medicine article"):" · Written article not publicly available")+'</p><section class="am-listen-reader" hidden aria-label="Read along"><div><strong>Read along</strong> <button type="button" data-close>Close</button></div><p role="status" data-reader-status></p><iframe data-review-reader title="'+escape(r.title)+' read along" sandbox="allow-same-origin"></iframe></section></article>';
};
function pagination(stem,n,total,rows){
 if(total<=1)return "";
 const numbers=new Set([1,total,n-2,n-1,n,n+1,n+2].filter(i=>i>=1&&i<=total));
 let last=0;const items=[];
 for(const i of [...numbers].sort((a,b)=>a-b)){
  if(last&&i-last>1)items.push('<span aria-hidden="true">…</span>');
  items.push(link(pageName(stem,i),String(i),i===n?'aria-current="page"':""));last=i;
 }
 return '<nav class="am-listen-pages" aria-label="Article subpages">'+(n>1?link(pageName(stem,n-1),"Previous",'rel="prev"'):"<span>Previous</span>")+items.join("")+(n<total?link(pageName(stem,n+1),"Next",'rel="next"'):"<span>Next</span>")+'</nav><p class="card-meta">Page '+n+' of '+total+' · '+rows+' publications</p>';
}
const client=String.raw`(()=>{
 const main=document.querySelector("main"), rows=[...main.querySelectorAll("[data-publication]")];
 const esc=s=>s.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);
 for(const [i,row] of rows.entries()){
  const player=row.querySelector("audio"), reader=row.querySelector(".am-listen-reader"), open=row.querySelector("[data-read]"), frame=reader.querySelector("iframe"), state=reader.querySelector("[data-reader-status]");
  let request=0;
  player.addEventListener("play",()=>{for(const other of rows)if(other!==row)other.querySelector("audio").pause()});
  if(main.hasAttribute("data-continuous"))player.addEventListener("ended",()=>rows[i+1]?.querySelector("audio").play().catch(()=>{}));
  for(const a of row.querySelectorAll("[data-narration]"))a.addEventListener("click",e=>{
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();if(player.src!==a.href)player.src=a.href;
   row.querySelector("p[data-record-status]").textContent=a.dataset.recordStatus;
   player.play().catch(()=>{});
  });
  function close(){request++;reader.hidden=true;frame.srcdoc="";open?.setAttribute("aria-expanded","false");open?.focus({preventScroll:true})}
  reader.querySelector("[data-close]").addEventListener("click",close);
  open?.addEventListener("click",async e=>{
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();if(!reader.hidden){close();return}
   const token=++request;reader.hidden=false;frame.hidden=true;open.setAttribute("aria-expanded","true");state.textContent="Loading matching text…";
   try{
    const response=await fetch(open.href,{cache:"no-cache"});if(!response.ok)throw Error("Unavailable");
    let body=await response.text();
    if(/\.html(?:[?#]|$)/i.test(open.href)){
     const doc=new DOMParser().parseFromString(body,"text/html");
     const article=doc.querySelector("main article, article, main")||doc.body;
     article.querySelectorAll("script,style,nav,audio,video,iframe").forEach(n=>n.remove());body=article.textContent;
    }
    if(request!==token)return;
    frame.srcdoc='<!doctype html><html lang="en"><meta charset="utf-8"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,sans-serif}body{margin:0;padding:1rem}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0}</style><body><pre>'+esc(body)+'</pre></body></html>';
    frame.hidden=false;state.textContent="";
   }catch{if(request===token)state.textContent="Unable to load inline. Open the linked article or text directly."}
  });
 }
})();`;
const style=".am-listen-entry audio{display:block;width:min(100%,42rem);margin:.75rem 0}.am-listen-entry h2{font-size:clamp(1.2rem,3vw,1.6rem)}.am-listen-links,.am-listen-pages{display:flex;flex-wrap:wrap;gap:.65rem;align-items:center}.am-listen-pages a,.am-listen-pages span{padding:.45rem}.am-listen-pages a[aria-current]{font-weight:bold;border-bottom:2px solid currentColor}.am-listen-reader{margin-top:1rem}.am-listen-reader iframe{width:100%;height:clamp(20rem,65vh,48rem);border:0}.am-listen-reader>div{display:flex;justify-content:space-between;align-items:center}.am-listen-library{padding-bottom:10rem}";
export function installListenLibrary(root,briefs,primary,backup){
 const json=p=>JSON.parse(readFileSync(path.join(root,p),"utf8"));
 const exists=p=>existsSync(path.join(root,p));
 const rows=catalog(briefs,primary,backup,json("view/manifest.json").editions,json("view/audio-index.json"),exists);
 const home=readFileSync(path.join(root,"index.html"),"utf8");
 const shell=home.match(/<header class="site-header"[^>]*>[\s\S]*?<\/header>/i)?.[0];
 const drawer=home.match(/<dialog id="site-menu"[\s\S]*?<\/dialog>/i)?.[0];
 const footer=home.match(/<nav class="bottom-nav"[^>]*>[\s\S]*?<\/nav>/i)?.[0];
 assert.ok(shell&&drawer&&footer,"Missing shared page shell");
 const clean=s=>s.replace(/ aria-current="page"/g,"");
 function build(stem,title,items,continuous=false){
  const total=continuous?1:Math.max(1,Math.ceil(items.length/pageSize));
  let count=0;
  for(let n=1;n<=total;n++){
   const page=continuous?items:items.slice((n-1)*pageSize,n*pageSize);count+=page.length;
   const pager=pagination(stem,n,total,items.length);
   const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' | All Medicine</title><link rel="stylesheet" href="styles.css"><script src="site.js" defer></script><style>'+style+'</style></head><body>'+clean(shell)+clean(drawer)+'<main class="page-width am-listen-library"'+(continuous?' data-continuous':'')+'><header class="archive-intro"><h1>'+escape(title)+'</h1><p>Released narration editions, newest first. Primary and backup versions share a publication entry.</p><p>'+link("listen.html","Listen")+' · '+link("today.html","Today")+' · '+link("recently.html","Recently")+'</p></header>'+pager+(page.length?page.map(renderRow).join(""):"<p>No matching publicly released recordings yet.</p>")+pager+'</main>'+clean(footer)+'<script>'+client+'</script></body></html>';
   assert.equal((html.match(/data-publication="/g)||[]).length,page.length);
   assert.ok(continuous||page.length<=pageSize);
   writeFileSync(path.join(root,pageName(stem,n)),html);
  }
  assert.equal(count,items.length);
 }
 build("listen-articles","All Articles Listed",rows);
 build("listen-monthly-specialty","Monthly Specialty Reviews",rows.filter(monthlySpecialty));
 const deprecated=r=>/deprecated/i.test(r.title)||(monthKey(r.id)&&r.article?.endsWith(".html")&&/<title>[^<]*deprecated/i.test(readFileSync(path.join(root,r.article),"utf8")));
 build("listen-monthly-playlist","Monthly Reviews Playlist",rows.filter(r=>monthly(r)&&!deprecated(r)&&(r.p||r.b)?.publication_status!=="draft"),true);
 console.log("LISTEN library: "+rows.length+" audio publications, "+Math.max(1,Math.ceil(rows.length/pageSize))+" subpages.");
}
export function testListenCatalog(){
 const f=Array.from({length:21},(_,i)=>({id:"2026-12-"+String(i+1).padStart(2,"0"),date:"2026-12-"+String(i+1).padStart(2,"0"),type:"Daily brief",file:"briefs/b"+i+".txt"}));
 const p=Object.fromEntries(f.map(x=>[x.id,{file:"audio/"+x.id+".mp3"}]));
 const b={[f[0].id]:{file:"audio/backup.mp3"},[f[1].id]:p[f[1].id]};
 const r=catalog(f,p,b,[],{},()=>true);
 assert.equal(r.length,21);assert.equal(r[0].id,f[20].id);assert.equal(r.at(-1).b.file,"audio/backup.mp3");
 assert.equal(r.at(-2).b,null);assert.equal(r.slice(20).length,1);assert.equal(pageName("listen-articles",3),"listen-articles-3.html");
 assert.equal(catalog(f,p,b,[],{},()=>false).length,0);
 const month=catalog([],{"2026-10-monthly":{file:"audio/month.mp3",title:"October"}},{},[],{},()=>true)[0];
 assert.equal(month.date,"2026-10-01");assert.equal(month.article,"monthly/2026-10/index.html");assert.equal(month.read,"monthly/2026-10/narration.txt");
}
