import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
const require=createRequire(import.meta.url);
const routes=require("../dist/department-playlists.js");
const policy=JSON.parse(readFileSync("EDITORIAL_POLICY.md","utf8").match(/<!-- BEGIN EDITORIAL SCHEDULE -->\s*```json\s*([\s\S]+?)\s*```\s*<!-- END EDITORIAL SCHEDULE -->/)[1]);
const today="2027-01-02";
const context={window:{}};
runInNewContext(readFileSync("dist/briefs.js","utf8"),context);
const rows=context.window.BRIEFS;
const primary=JSON.parse(readFileSync("dist/audio/specialty-kokoro-index.json","utf8"));
const allExpected={
 "departmental-2026-12-18-hand-upper-extremity":"hand-surgery",
 "departmental-2026-12-18-rehabilitation-medicine":"pmr-rehabilitation-pt-ot",
 "departmental-2026-12-24-spine-surgery":"spine-neurosurgery-orthopedics",
 "departmental-2026-12-25-orthopedic-foot-ankle":"legacy-orthopedic-foot-ankle",
 "departmental-2026-12-25-orthopedic-trauma":"orthopedic-trauma",
 "departmental-2026-12-25-rehabilitation-medicine":"pmr-rehabilitation-pt-ot",
 "departmental-2026-12-31-spine-surgery":"spine-neurosurgery-orthopedics",
 "departmental-2027-01-01-orthopedic-trauma":"orthopedic-trauma",
 "departmental-2027-01-01-orthopedics-sports-medicine":"orthopedics-sports-medicine",
 "departmental-2027-01-01-pmr-rehabilitation-pt-ot":"pmr-rehabilitation-pt-ot",
 "departmental-2027-01-01-podiatry":"podiatry",
};
const html=readFileSync("dist/all-specialties-playlist.html","utf8");
const buildText=html.match(/\}\)\((function buildQueue\(primary,backup\)\{[\s\S]*?\n\}),document,fetch\);/)[1];
const queue=runInNewContext("("+buildText+")(primary,{})",{window:{ALLMED_DEPARTMENT_PLAYLIST:routes},primary});
const catalog=routes.catalogQueue(queue,policy,today,rows);
const p=routes.policyTracks(policy,today);
assert.equal([...p.byId.values()].filter(x=>!x.historical).length,policy.departmentals.revision.tracks.length);
for(const [id,key] of Object.entries(allExpected)){
 const a=primary[id],b=rows.find(x=>x.id===id),t=queue.find(x=>x.id===id);
 assert(a&&b&&t,id+" exact approved media and written record");
 assert.equal(a.publication_status,"approved");
 assert.equal(routes.routeFor(p,t,b),key,id);
 assert.equal(catalog.departments.flatMap(g=>g.tracks.filter(x=>x.id===id)).length,1,id+" unique specialty queue placement");
 assert.equal(routes.departmentQueue(catalog,key).tracks.find(x=>x.id===id).primary.file,a.file);
 if(id.startsWith("departmental-2026-"))assert.equal(t.title,a.title,id+" original article title");
}
assert(!p.byId.get("legacy-orthopedic-foot-ankle").label.includes("Podiatry"));
assert.equal(routes.departmentQueue(catalog,"podiatry").tracks.some(x=>x.id==="departmental-2026-12-25-orthopedic-foot-ankle"),false);
for(const g of catalog.departments)assert(g.tracks.every((t,i)=>i===0||g.tracks[i-1].date>=t.date));
assert.equal(new Set(catalog.all.map(x=>x.id)).size,catalog.all.length);
const sample=queue.find(t=>t.id==="departmental-2026-12-25-orthopedic-foot-ankle");
assert.equal(routes.routeFor(p,sample,{track_id:"podiatry"}),null);
assert.equal(routes.routeFor(p,{...sample,date:"2026-12-24"},null),null);
assert.equal(routes.routeFor(p,{...sample,id:"departmental-2026-12-26-orthopedic-foot-ankle",date:"2026-12-26"},null),null);
const script=readFileSync("dist/specialty-weekly.js","utf8").split("const $=id=>")[0];
const scope={Intl,Date,window:{ALLMED_EDITORIAL_SCHEDULE:policy,ALLMED_DEPARTMENT_PLAYLIST:routes}};
runInNewContext(script+`\nthis.groups=writtenSpecialtyGroups;this.rows=indexedRows;this.slots=slotsFor;this.easternToday=()=>"${today}";`,scope);
const written=scope.rows(rows,primary,{});
const groups=scope.groups(written,r=>r.file);
for(const [id,key] of Object.entries(allExpected)){
 assert.equal(groups.filter(g=>g.reviews.some(r=>r.id===id)).length,1);
 assert.equal(groups.find(g=>g.key===key).reviews.find(r=>r.id===id).url,rows.find(r=>r.id===id).file);
}
const dec25=scope.slots("2026-12-25",written);
for(const id of Object.keys(allExpected).filter(x=>x.includes("2026-12-25"))){
 assert.equal(dec25.filter(s=>s.items.some(r=>r.id===id)).length,1);
 const found=dec25.find(s=>s.items.some(r=>r.id===id));
 assert.equal(found.label,rows.find(r=>r.id===id).title.split(" • ")[0]);
}
assert.match(readFileSync("scripts/stage-pages.mjs","utf8"),/file !== path.join\(sourceDir, "audio", "orthopedics"\)/);
console.log("PASS: 7 exact historical and 4 current orthopedic-related routes; distinct Foot & Ankle/Podiatry, original retrospective titles, unique newest-first queues, written directory, Dec25 calendar labels and unchanged flat audio URLs.");
