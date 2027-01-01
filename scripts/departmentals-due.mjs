// Canonical read-only due list for the master writer, early-launch reconciliation and CMO recovery.
// Usage: node scripts/departmentals-due.mjs YYYY-MM-DD [YYYY-MM-DD ...]
// With no dates, resolve the current date in the policy timezone.
import {readFileSync} from "node:fs";
import "../dist/editorial-schedule-model.js";
const c=JSON.parse(readFileSync("EDITORIAL_POLICY.md","utf8").match(/<!-- BEGIN EDITORIAL SCHEDULE -->\s*```json\s*([\s\S]*?)\s*```\s*<!-- END EDITORIAL SCHEDULE -->/)[1]);
const registry=JSON.parse(readFileSync("departmentals/agents/registry.json","utf8"));
function chair(date,id){
 const matches=registry.roles.filter(r=>r.track_id===id&&(!r.from||date>=r.from)&&
  (!r.through||date<=r.through)&&(!r.onlyDates||r.onlyDates.includes(date)));
 if(matches.length!==1)throw Error("Ambiguous or missing chair for "+date+" "+id);
 return {chairRoleId:matches[0].role_id,chairFile:matches[0].path};
}
const m=globalThis.ALLMED_SCHEDULE_MODEL;
const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:c.timezone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
const dates=process.argv.length>2?process.argv.slice(2):[parts.year+"-"+parts.month+"-"+parts.day];
for(const d of dates)if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+"T12:00:00Z"))||new Date(d+"T12:00:00Z").toISOString().slice(0,10)!==d)throw Error("Invalid Eastern edition date: "+d);
const result=Object.fromEntries(dates.map(date=>[date,m.due(c,date).map(t=>({
 ...chair(date,t.id),id:t.id,group:t.group,label:t.label,editionFocus:m.editionFocus(t,date),
 editionId:"departmental-"+date+"-"+t.id,written:"briefs/departmental-"+date+"-"+t.id+".txt",narration:"briefs/departmental-"+date+"-"+t.id+"-narration.txt"
}))]));
console.log(JSON.stringify(result,null,2));
