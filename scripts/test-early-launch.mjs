// Regression fixture for the temporary December 2026 inaugural editions.
// Run from the repository root: node scripts/test-early-launch.mjs
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import vm from "node:vm";
import {execFileSync} from "node:child_process";
import {installEditorialSchedule} from "./editorial-schedule.mjs";
const policy=readFileSync("EDITORIAL_POLICY.md","utf8"), pattern=/<!-- BEGIN EDITORIAL SCHEDULE -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- END EDITORIAL SCHEDULE -->/;
const config=JSON.parse(policy.match(pattern)[1]), model=globalThis.ALLMED_SCHEDULE_MODEL;
const expected={
 "2026-12-26":["nephrology","urology"],
 "2026-12-27":["hematology","oncology","outpatient-pediatrics"],
 "2026-12-28":["hospital-medicine","gynecology","breast-medicine-surgery","pediatric-hospital-medicine","pediatric-emergency-medicine","pediatric-intensive-care"],
 "2026-12-29":["cardiovascular"],
 "2026-12-30":["general-restorative-dentistry","endodontics","periodontics","oral-maxillofacial-surgery"],
 "2026-12-31":["pulmonary-sleep","interventional-thoracic"]
};
const sorted=a=>[...a].sort();
const dates=Object.keys(expected);
for(const date of dates)assert.deepEqual(sorted(model.audioIds(config,date)),sorted(expected[date]),date);
const early=config.departmentals.tracks.filter(t=>t.onlyDates);
assert.equal(early.length,8);
const ids=new Set(early.map(t=>t.id));
const legacy=structuredClone(config);delete legacy.departmentals.revision;
for(let d=new Date("2026-12-23T12:00:00Z");d<=new Date("2027-02-28T12:00:00Z");d.setUTCDate(d.getUTCDate()+1)){
 const date=d.toISOString().slice(0,10);
 assert.deepEqual(sorted(model.audioIds(legacy,date).filter(i=>ids.has(i))),sorted((expected[date]||[]).filter(i=>ids.has(i))),date+" temporary tracks");
}
const python=execFileSync("python",["-c",`import importlib.util,json,sys
from pathlib import Path
from datetime import date
spec=importlib.util.spec_from_file_location("specialty", Path("scripts/specialty-kokoro.py"));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
c=m.policy(Path("."))
print(json.dumps({d:sorted(i.removeprefix("departmental-"+d+"-") for i in m.planned_ids(c,date.fromisoformat(d))) for d in json.loads(sys.argv[1])}))`,JSON.stringify(dates)],{encoding:"utf8"});
for(const d of dates)assert.deepEqual(JSON.parse(python)[d],sorted(expected[d]),d+" planner");
const ui=readFileSync("dist/specialty-weekly.js","utf8").split("const $=id=>")[0];
const sandbox={window:{ALLMED_EDITORIAL_SCHEDULE:config,ALLMED_SCHEDULE_MODEL:model}};
vm.runInNewContext(ui+"\nthis.check=(id,group,label,date)=>{const row={id:'departmental-'+date+'-'+id,date,track_id:id,department_id:group,department:label,file:'briefs/demo.txt',publication_status:'approved'};const rows=indexedRows([row],{},{});const groups=writtenSpecialtyGroups(rows,x=>x.file);return {group:rows[0].dept,label:groups.find(g=>g.key===id)?.label,scheduled:schedule(date).includes(group),count:groups.find(g=>g.key===id)?.reviews.length}}",sandbox);
for(const t of early){const got=sandbox.check(t.id,t.group,t.label,t.onlyDates[0]);assert.equal(got.group,t.group);assert.equal(got.label,t.label);assert.equal(got.scheduled,true);assert.equal(got.count,1)}
const root=process.cwd(),tmp=mkdtempSync(path.join(tmpdir(),"am-calendar-"));
try{
 for(const filename of ["how.html","specialty-weekly.html","editorial-schedule-model.js"])copyFileSync(path.join(root,"dist",filename),path.join(tmp,filename));
 installEditorialSchedule(tmp);
 const html=readFileSync(path.join(tmp,"how.html"),"utf8");
 for(const t of early)assert.ok(html.includes(t.label+" (inaugural edition · only "+t.onlyDates[0]+")"));
 // Invalid real calendar dates and mismatching weekdays must not pass schema.
 for(const invalid of [["2026-02-30"],["2026-12-28"],[],["2026-12-27","2026-12-27"]]){
  const c=structuredClone(config);c.departmentals.tracks.find(t=>t.id==="outpatient-pediatrics").onlyDates=invalid;
  writeFileSync(path.join(tmp,"EDITORIAL_POLICY.md"),policy.replace(pattern,"<!-- BEGIN EDITORIAL SCHEDULE -->\n```json\n"+JSON.stringify(c)+"\n```\n<!-- END EDITORIAL SCHEDULE -->"));
  process.chdir(tmp);assert.throws(()=>installEditorialSchedule(tmp),/Invalid editorial schedule/);process.chdir(root);
 }
}finally{process.chdir(root);rmSync(tmp,{recursive:true,force:true})}
console.log("PASS: exact dates, existing dates, Python planner parity, specialty grouping, How rendering, malformed dates.");
