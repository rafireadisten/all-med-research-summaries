import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import vm from "node:vm";
import {execFileSync} from "node:child_process";
import {readBriefIndex,isReleased} from "./brief-release.mjs";
import {installEditorialSchedule} from "./editorial-schedule.mjs";
const text=readFileSync("EDITORIAL_POLICY.md","utf8"), pattern=/<!-- BEGIN EDITORIAL SCHEDULE -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- END EDITORIAL SCHEDULE -->/;
const c=JSON.parse(text.match(pattern)[1]),m=globalThis.ALLMED_SCHEDULE_MODEL;
// Canonical legacy policy digest from verified GitHub main 665a00565a36bdf955718637dd0f54ab5568a85d.
// No dependency on the private staging directory or a deep git history.
const old=structuredClone(c);delete old.departmentals.revision;
// Normalize the separately owner-approved January 1 production-time change only for the historical digest.
old.departmentals.time="08:00";
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
assert.equal(createHash("sha256").update(JSON.stringify(canonical(old))).digest("hex"),"d431b49df63379ecec02eda9a77ccd327f801a669fea004f0b432b2cbe854e81","Legacy registry and other streams changed; reconcile against baseline.");
const sorted=x=>[...x].sort();
const mon=["hospital-medicine","emergency-medicine","critical-care","general-surgery","trauma-surgery","surgical-critical-care","surgical-oncology"];
const ped=["pediatric-hospital-medicine","pediatric-emergency-medicine","pediatric-intensive-care"];
const tue=["cardiovascular-medicine","cardiovascular-surgery","interventional-cardiology","vascular-surgery","endocrinology-metabolism"];
const wed=["pulmonary-medicine","thoracic-surgery","interventional-pulmonology"];
const wedOdd=["hepatobiliary-pancreatic-surgery","colorectal-surgery","ent-head-neck-surgery","sleep-medicine","general-restorative-dentistry","endodontics","periodontics"];
const thu=["primary-care","outpatient-neurology","neurovascular-medicine","cerebrovascular-surgery","cranial-neuroendovascular-surgery","spine-neurosurgery-orthopedics"];
const fri=["hospital-medicine","pmr-rehabilitation-pt-ot","orthopedic-trauma","podiatry"];
const sun=["primary-care","outpatient-pediatrics","medical-oncology","surgical-oncology","breast-oncology","gynecologic-oncology"];
const cases={
 "2026-12-27":["hematology","oncology","outpatient-pediatrics"],
 "2026-12-28":["hospital-medicine","gynecology","breast-medicine-surgery",...ped],
 "2026-12-29":["cardiovascular"],
 "2026-12-30":["general-restorative-dentistry","endodontics","periodontics","oral-maxillofacial-surgery"],
 "2026-12-31":["pulmonary-sleep","interventional-thoracic"],
 "2027-01-01":[...fri,"orthopedics-sports-medicine","pain-medicine","plastic-reconstructive-surgery"],
 "2027-01-02":["hematology","nephrology"],
 "2027-01-03":[...sun,"urology"],
 "2027-01-04":[...mon,"infectious-disease","anesthesiology","diagnostic-radiology-nuclear-medicine",...ped],
 "2027-01-05":[...tue,"clinical-cardiac-electrophysiology"],
 "2027-01-06":[...wed,...wedOdd],
 "2027-01-07":[...thu,"general-cranial-neurosurgery","psychiatry-behavioral-medicine"],
 "2027-01-08":[...fri,"orthopedics-sports-medicine","rheumatology","osteopathic-medicine-omt","occupational-environmental-medicine"],
 "2027-01-09":["hematology","nephrology","clinical-immunology"],
 "2027-01-10":[...sun,"gynecology","breast-medicine-surgery"],
 "2027-01-11":[...mon,"transplant-surgery","interventional-radiology"],
 "2027-01-12":[...tue,"clinical-cardiac-electrophysiology","optometry-ophthalmology-surgery"],
 "2027-01-13":[...wed,"gastroenterology-hpb-medicine","allergy-medicine"],
 "2027-01-14":[...thu,"general-cranial-neurosurgery","dermatology","psychiatry-behavioral-medicine"],
 "2027-01-15":[...fri,"orthopedics-sports-medicine","pain-medicine","hand-surgery"],
 "2027-01-17":[...sun,"urology","geriatric-medicine"],
 "2027-01-18":[...mon,"infectious-disease","perioperative-medicine",...ped],
 "2027-01-20":[...wed,...wedOdd,"oral-maxillofacial-surgery"],
 "2027-01-22":[...fri,"rheumatology","integrative-medicine"],
 "2027-01-23":["hematology","medical-genetics-genomics"],
 "2027-01-25":[...mon,"transplant-surgery","interventional-radiology"],
 "2027-01-26":[...tue],
 "2027-01-27":[...wed,"gastroenterology-hpb-medicine"],
 "2027-01-28":[...thu,"psychiatry-behavioral-medicine"],
 "2027-01-29":[...fri,"plastic-reconstructive-surgery"],
 "2027-01-30":["hematology","nephrology"],
 "2027-01-31":sun,
 "2027-02-01":[...mon,"infectious-disease","anesthesiology",...ped],
 "2027-02-08":[...mon,"transplant-surgery","interventional-radiology"],
 "2027-02-15":[...mon,"infectious-disease","perioperative-medicine",...ped],
 "2027-03-01":[...mon,"infectious-disease","anesthesiology","diagnostic-radiology-nuclear-medicine",...ped],
 "2027-03-08":[...mon,"transplant-surgery","interventional-radiology"]
};
// Independent expected sets. Reuse identical ordinal weekdays, never the production matcher.
Object.assign(cases,{
 "2027-01-16":["hematology","nephrology"],
 "2027-01-19":[...tue,"clinical-cardiac-electrophysiology"],
 "2027-01-21":[...thu,"general-cranial-neurosurgery","psychiatry-behavioral-medicine"],
 "2027-01-24":[...sun,"gynecology"],
 "2027-02-05":[...fri,"orthopedics-sports-medicine","pain-medicine"],
 "2027-02-12":[...fri,"orthopedics-sports-medicine","rheumatology","osteopathic-medicine-omt","hand-surgery"],
 "2027-02-19":[...fri,"orthopedics-sports-medicine","pain-medicine"],
 "2027-02-22":[...mon,"transplant-surgery","interventional-radiology"],
 "2027-02-26":[...fri,"rheumatology","integrative-medicine","plastic-reconstructive-surgery"],
 "2027-03-05":[...fri,"orthopedics-sports-medicine","pain-medicine","occupational-environmental-medicine"],
 "2027-03-29":[...mon,...ped],
 "2027-03-30":tue,
 "2027-03-31":wed,
 "2027-04-26":[...mon,"transplant-surgery","interventional-radiology","diagnostic-radiology-nuclear-medicine",...ped],
 "2027-04-29":thu
});
const key=(month,n)=>"2027-0"+month+"-"+String(n).padStart(2,"0");
// For each week use the corresponding January Tuesday–Thursday and Saturday–Sunday.
// Mondays and Fridays have their own explicit sets because exact intervals move.
for(const week of [0,7,14,21]){
 for(const day of [2,3,4])cases[key(2,week+day)]=cases[key(1,week+day+3)];
 cases[key(2,week+6)]=cases[key(1,week+2)];
 cases[key(2,week+7)]=cases[key(1,week+3)];
}
assert.equal(c.departmentals.revision.tracks.length,68);
assert.equal(c.departmentals.revision.effective,"2027-01-01");
assert.equal(c.timezone,"America/New_York");
assert.equal(c.departmentals.time,"06:00");
assert.equal(c.departmentals.windowDays,90);
assert.equal(c.audio.targetMinutes,15);
assert.equal(Object.keys(cases).filter(d=>d.startsWith("2027-01")).length,31);
assert.equal(Object.keys(cases).filter(d=>d.startsWith("2027-02")).length,28);

for(const [d,expected] of Object.entries(cases))assert.deepEqual(sorted(m.audioIds(c,d)),sorted(expected),d);
const dates=[];for(let d=new Date("2026-12-01T12:00:00Z");d<=new Date("2027-04-30T12:00:00Z");d.setUTCDate(d.getUTCDate()+1))dates.push(d.toISOString().slice(0,10));
const python=JSON.parse(execFileSync("python",["-c",`import importlib.util,json,sys
from pathlib import Path
from datetime import date
sp=importlib.util.spec_from_file_location("specialty",Path("scripts/specialty-kokoro.py"));m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
c=m.policy(Path("."))
print(json.dumps({d:sorted(i.removeprefix("departmental-"+d+"-") for i in m.planned_ids(c,date.fromisoformat(d))) for d in json.loads(sys.argv[1])}))`,JSON.stringify(dates)],{encoding:"utf8"}));
for(const date of dates){const got=m.audioIds(c,date);assert.equal(new Set(got).size,got.length,date);assert.deepEqual(sorted(got),python[date],date+" JS/Python");if(date<"2027-01-01")assert.deepEqual(sorted(got),sorted(m.audioIds(old,date)),date+" legacy");}
for(const [d,expected] of Object.entries(cases))assert.deepEqual(python[d],sorted(expected),d+" planner");
const writer=JSON.parse(execFileSync("node",["scripts/departmentals-due.mjs",...dates],{encoding:"utf8",maxBuffer:4*1024*1024}));
for(const d of dates){
 assert.deepEqual(sorted(writer[d].map(t=>t.id)),python[d],d+" writer/recovery CLI");
 for(const t of writer[d]){assert.equal(t.editionId,"departmental-"+d+"-"+t.id);assert.equal(t.written,"briefs/"+t.editionId+".txt");assert.equal(t.narration,"briefs/"+t.editionId+"-narration.txt")}
}

const january=Object.entries(writer).filter(([d])=>d.startsWith("2027-01")).flatMap(([,rows])=>rows);
assert.equal(january.length,209);
assert.equal(new Set(january.map(t=>t.editionId)).size,209);
assert.equal(new Set(january.map(t=>t.id)).size,68);
const at=(d,id)=>writer[d].find(t=>t.id===id)?.editionFocus;
assert.match(at("2027-01-03","primary-care"),/Preventive/);
assert.doesNotMatch(at("2027-01-10","primary-care"),/Preventive/);
assert.match(at("2027-01-10","medical-oncology"),/Palliative/);
assert.match(at("2027-01-17","medical-oncology"),/Radiation/);
assert.equal(at("2027-01-31","medical-oncology"),null);
assert.match(at("2027-01-08","podiatry"),/limb/);
assert.match(at("2027-01-22","podiatry"),/biomechanics/);
assert.match(at("2027-01-04","hospital-medicine"),/Inpatient/);
assert.match(at("2027-01-01","hospital-medicine"),/transitional/);
assert.match(at("2027-01-12","clinical-cardiac-electrophysiology"),/Ablation/);
assert.match(at("2027-01-28","psychiatry-behavioral-medicine"),/Interventional/);
const todayScope={Intl,Date,ALLMED_SCHEDULE_MODEL:m};
vm.runInNewContext(readFileSync("dist/today.js","utf8"),todayScope);
const {eastern,model}=todayScope.ALLMED_TODAY_MODEL;
assert.equal(eastern(new Date("2027-01-01T04:59:59Z")).date,"2026-12-31");
assert.equal(eastern(new Date("2027-01-01T05:00:00Z")).date,"2027-01-01");
for(const [date,expected] of Object.entries(cases)){
 const rows=model({date,schedule:c}).specialty;
 assert.deepEqual(sorted(Array.from(rows,x=>x.id)),sorted(expected.map(id=>"departmental-"+date+"-"+id)),date+" Today");
 assert(rows.every(x=>x.assigned&&!x.w&&!x.p));
}
const archive=readBriefIndex("dist").filter(b=>b.id.startsWith("departmental-")&&b.date<"2027-01-01");
for(const t of old.departmentals.tracks.filter(t=>t.onlyDates)){
 const id="departmental-"+t.onlyDates[0]+"-"+t.id;
 assert.equal(archive.filter(x=>x.id===id).length,1,id+" inaugural archive");
}
assert.equal(isReleased({date:"2027-01-04"},"Publication approval: HOLD"),false);
const ui=readFileSync("dist/specialty-weekly.js","utf8").split("const $=id=>")[0];
const sandbox={window:{ALLMED_EDITORIAL_SCHEDULE:c,ALLMED_SCHEDULE_MODEL:m}};
vm.runInNewContext(ui+`\nthis.slots=(d,rows=[])=>slotsFor(d,indexedRows(rows,{},{}));
this.directory=(r)=>writtenSpecialtyGroups(indexedRows([r],{},{}),x=>x.file);`,sandbox);
for(const [date,expected] of Object.entries(cases).filter(([d])=>d>="2027-01-01")){
 const slots=sandbox.slots(date);
 assert.deepEqual(sorted(Array.from(slots,s=>s.key.slice(date.length+1))),sorted(expected),"public calendar "+date);
 for(const t of m.due(c,date)){
 const row={id:"departmental-"+date+"-"+t.id,date,track_id:t.id,department_id:t.group,department:t.label,type:"Departmental weekly",file:"briefs/departmental-"+date+"-"+t.id+".txt",narration_file:"briefs/departmental-"+date+"-"+t.id+"-narration.txt",publication_status:"approved"};
 const readback=sandbox.slots(date,[row]);
 assert.equal(readback.filter(s=>s.items.length).length,1,date+" track-specific slot");
 assert.equal(readback.find(s=>s.items.length).key,date+"-"+t.id);
 assert.equal(sandbox.directory(row).find(g=>g.key===t.id).reviews[0].url,row.file);
 }
 const [first,second]=expected;
 const id="departmental-"+date+"-"+first;
 const ambiguous={id,date,track_id:second,type:"Departmental weekly",file:"briefs/"+id+".txt"};
 const hits=sandbox.slots(date,[ambiguous]).filter(x=>x.items.length);
 assert.equal(hits.length,1);
 assert.equal(hits[0].key,date+"-"+first);
}
for(const d of new Set(archive.map(x=>x.date))){
 const ids=sandbox.slots(d,archive).flatMap(s=>s.items.map(x=>x.id));
 assert.deepEqual(sorted(ids),sorted(archive.filter(x=>x.date===d).map(x=>x.id)),d+" archive readback");
}
sandbox.window.ALLMED_EDITORIAL_SCHEDULE=old;
assert.equal(sandbox.slots("2027-01-01").length,0,"stale data cannot create legacy slots");
sandbox.window.ALLMED_EDITORIAL_SCHEDULE=c;
const root=process.cwd(),tmp=mkdtempSync(path.join(tmpdir(),"am-jan-calendar-"));
try{
 for(const f of ["how.html","specialty-weekly.html","editorial-schedule-model.js"])copyFileSync(path.join(root,"dist",f),path.join(tmp,f));
 installEditorialSchedule(tmp);
 const how=readFileSync(path.join(tmp,"how.html"),"utf8"),payload=JSON.parse(readFileSync(path.join(tmp,"editorial-schedule.json"),"utf8"));
 assert.ok(how.includes("Specialty Weekly / Departmentals — 06:00 Eastern"));assert.ok(how.includes("Revised calendar effective 2027-01-01"));assert.ok(how.includes("December bridge through December 31, 2026"));assert.ok(how.includes("every 8 weeks from 2027-01-04"));assert.ok(how.includes("every 2 weeks from 2027-01-04"));assert.deepEqual(payload,c);
 assert(!how.includes("Starting January 8, 2027"));
 assert(!how.includes("Podiatric Medicine and Surgery (second / fourth)"));
 assert(how.includes("Podiatric Medicine and Surgery — Second"));
 for(const mutate of [
  r=>r.tracks.push(r.tracks[0]),
  r=>r.tracks[0].days=[1,1],
  r=>r.tracks[0].ordinals=[0,6],
  r=>r.tracks[0].ordinalFocus={2:{1:"Wrong day"}},
  r=>r.tracks.find(t=>t.interval).ordinals=[1],
  r=>r.effective="2027-02-30"
 ]){
  const x=structuredClone(c);
  mutate(x.departmentals.revision);
  writeFileSync(path.join(tmp,"EDITORIAL_POLICY.md"),text.replace(text.match(pattern)[1],JSON.stringify(x)));
  process.chdir(tmp);assert.throws(()=>installEditorialSchedule(tmp),/Invalid editorial schedule/);process.chdir(root);
 }
 for(const invalid of [{anchor:"2027-01-05",everyDays:14},{anchor:"2027-01-04",everyDays:0},{anchor:"2027-01-04",everyDays:8},{anchor:"2026-12-28",everyDays:14},{anchor:"2027-02-30",everyDays:14}]){
  const x=structuredClone(c);x.departmentals.revision.tracks.find(t=>t.id==="pediatric-intensive-care").interval=invalid;
  writeFileSync(path.join(tmp,"EDITORIAL_POLICY.md"),text.replace(pattern,"<!-- BEGIN EDITORIAL SCHEDULE -->\n```json\n"+JSON.stringify(x)+"\n```\n<!-- END EDITORIAL SCHEDULE -->"));process.chdir(tmp);assert.throws(()=>installEditorialSchedule(tmp),/Invalid editorial schedule/);process.chdir(root);
 }
}finally{process.chdir(root);rmSync(tmp,{recursive:true,force:true});}
console.log("PASS: "+archive.length+" historical index rows routed once, eight inaugural IDs, 209 January editions, Today transition, ordinal focus and malformed rules.");
console.log("PASS: "+Object.keys(cases).length+" exact dated fixture sets, "+dates.length+" days JS/Python and writer/CMO CLI parity, old December policy unchanged, all track-specific public slots, archive paths and How interval validation.");

for(const [d,items] of Object.entries(writer)){
 assert.equal(new Set(items.map(t=>t.chairRoleId)).size,items.length);
 for(const t of items){
  const current=d>="2027-01-01";
  assert(t.chairRoleId.startsWith(current?"DESIGNATED-":"CHAIR-"));
  assert(t.chairFile.startsWith("departmentals/agents/"+(current?"january-designated/":"current/")));
 }
}
assert.equal(new Set(january.map(t=>t.chairFile)).size,68);
console.log("PASS: one date-qualified chair per edition, all 68 January role files represented.");
