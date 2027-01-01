import {readFileSync,writeFileSync} from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import "../dist/editorial-schedule-model.js";
const days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function installEditorialSchedule(releaseDir){
 const policy=readFileSync("EDITORIAL_POLICY.md","utf8");
 const match=policy.match(/<!-- BEGIN EDITORIAL SCHEDULE -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- END EDITORIAL SCHEDULE -->/);
 if(!match)throw Error("Missing editorial schedule policy block");
 const c=JSON.parse(match[1]), m=globalThis.ALLMED_SCHEDULE_MODEL;
 const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T12:00:00Z"))&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
 const validList=(a,min,max)=>Array.isArray(a)&&a.length>0&&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=min&&n<=max);
 const validTrack=(t,rev=false)=>{
  const days=m.weekdays(t);
  if(typeof t.id!=="string"||!/^[a-z0-9-]+$/.test(t.id)||!t.label||!t.group||!validList(days,0,6)||(t.days!==undefined&&t.day!==undefined)||(t.from!==undefined&&!validDate(t.from))||(t.ordinals!==undefined&&!validList(t.ordinals,1,5)))return false;
  if(t.ordinalFocus!==undefined){
   if(!t.ordinalFocus||typeof t.ordinalFocus!=="object"||Array.isArray(t.ordinalFocus))return false;
   for(const [d,entries] of Object.entries(t.ordinalFocus)){
    if(!days.map(String).includes(d)||!entries||typeof entries!=="object"||Array.isArray(entries))return false;
    if(Object.entries(entries).some(([n,v])=>!/^[1-5]$/.test(n)||(t.ordinals&&!t.ordinals.includes(+n))||typeof v!=="string"||!v.trim()))return false;
   }
  }
  if(t.interval!==undefined){const i=t.interval;if(!rev||!i||!validDate(i.anchor)||!Number.isInteger(i.everyDays)||i.everyDays<=0||i.everyDays%7!==0||days.length!==1||m.day(i.anchor)!==days[0]||t.onlyDates||t.ordinals||i.anchor<c.departmentals.revision.effective)return false;}
  return t.onlyDates===undefined||(Array.isArray(t.onlyDates)&&t.onlyDates.length>0&&new Set(t.onlyDates).size===t.onlyDates.length&&t.onlyDates.every(s=>validDate(s)&&m.eligible(t,s)));
 };
 const validTracks=(tracks,rev=false)=>Array.isArray(tracks)&&tracks.length>0&&new Set(tracks.map(t=>t.id)).size===tracks.length&&tracks.every(t=>validTrack(t,rev));
 const r=c.departmentals.revision;
 if(c.daily.rotation.length!==7||!validTracks(c.departmentals.tracks)||c.audio.mode!=="all-current-day-approved"||c.audio.provider!=="Kokoro"||c.audio.perWeek!==null||c.audio.rotation.length!==0||(r&&(!validDate(r.effective)||r.effective<=c.effective||!validTracks(r.tracks,true))))throw Error("Invalid editorial schedule");
 if(m.day("2026-12-23")!==3||m.ordinal("2026-12-23")!==4)throw Error("Editorial calendar calculation regression");
 const list=items=>items.map(esc).join(" · ");
 const when=t=>t.interval?" (every "+(t.interval.everyDays/7)+" weeks from "+t.interval.anchor+")":t.onlyDates?" (inaugural edition"+(t.onlyDates.length>1?"s":"")+" · only "+t.onlyDates.join(", ")+")":t.ordinals?" ("+t.ordinals.map(n=>["","first","second","third","fourth","fifth"][n]).join(" / ")+")":"";
 const table=(headers,rows)=>'<div class="schedule-scroll"><table class="editorial-calendar"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>i===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+v+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
 const daily=table(["Calendar day","Rotating coverage"],[1,2,3,4,5,6,0].map(d=>[days[d],list(c.daily.rotation[d])]));
 const focus=(t,d)=>[t.focus?.[d],...Object.entries(t.ordinalFocus?.[d]||{}).map(([n,v])=>["","First","Second","Third","Fourth","Fifth"][n]+" — "+v)].filter(Boolean).join(" · ");
 const deptTable=tracks=>table(["Calendar day","Departmental editions"],[1,2,3,4,5,6,0].map(d=>[days[d],tracks.filter(t=>m.weekdays(t).includes(d)).map(t=>esc([t.label+when(t)+(t.from?" · from "+t.from:""),focus(t,d)].filter(Boolean).join(" — "))).join("<br>")||"No mandatory edition"]));
 const dept=r?'<h4>Revised calendar effective '+esc(r.effective)+'</h4>'+deptTable(r.tracks)+'<p>'+esc(r.notes)+'</p><details data-historical-schedule><summary>December bridge through December 31, 2026</summary>'+deptTable(c.departmentals.tracks.filter(t=>!t.from||t.from<r.effective))+'</details>':deptTable(c.departmentals.tracks)+'<p>'+esc(c.departmentals.notes)+'</p>';
 const html='<p id="schedule-today" aria-live="polite"></p><p class="muted">Editorial schedule effective '+esc(c.effective)+' · '+esc(c.timezone)+' · planned coverage, not confirmation of publication.</p><p><a href="editorial-schedule.json">Machine-readable schedule</a> · <a href="https://github.com/rafireadisten/all-med-research-summaries/blob/main/EDITORIAL_POLICY.md#editorial-coverage-calendar--effective-december-23-2026">Editorial policy</a></p><h3>Daily Brief — '+esc(c.daily.time)+' Eastern</h3><p>Standing daily chapters: '+list(c.daily.standing)+'. Evidence window: '+esc(c.daily.windowDays)+' days.</p>'+daily+'<p>'+esc(c.daily.optional)+' '+esc(c.daily.closing)+'</p><h3>Specialty Weekly / Departmentals — '+esc(c.departmentals.time)+' Eastern</h3><p>Rolling '+esc(c.departmentals.windowDays)+'-day review; written editions include narration-ready text.</p>'+dept+'<h3>Specialty audio</h3><p>Target '+esc(c.audio.targetMinutes)+' minutes per approved edition.</p>'+'<p>'+esc(c.audio.notes)+'</p><h3>In-Depth and Monthly</h3><p>In-Depth: '+esc(c.inDepth.frequency)+' at '+esc(c.inDepth.time)+' Eastern. Monthly review: '+esc(c.monthly.frequency)+' at '+esc(c.monthly.time)+' Eastern.</p><p>Monthly coverage: '+list(c.monthly.sections)+'.</p>';
 const file=path.join(releaseDir,"how.html"), source=readFileSync(file,"utf8");
 if(!source.includes("<!-- EDITORIAL CALENDAR CONTENT -->"))throw Error("Missing How schedule mount");
 writeFileSync(file,source.replace("<!-- EDITORIAL CALENDAR CONTENT -->",html));
 writeFileSync(path.join(releaseDir,"editorial-schedule.json"),JSON.stringify(c,null,2)+"\\n".replace("\\n","\n"));
 writeFileSync(path.join(releaseDir,"editorial-schedule-data.js"),"window.ALLMED_EDITORIAL_SCHEDULE = "+JSON.stringify(c)+";\n");
 const version=createHash("sha256").update(JSON.stringify(c)).update(readFileSync(path.join(releaseDir,"editorial-schedule-model.js"))).digest("hex").slice(0,12);
 for(const name of ["how.html","specialty-weekly.html"]){const f=path.join(releaseDir,name);writeFileSync(f,readFileSync(f,"utf8").replace(/(editorial-schedule-(?:data|model|highlight)\.js)(?:\?[^"]*)?"/g,"$1?v="+version+'"'));}
 console.log("Editorial schedule generated from policy",c.effective);
}
