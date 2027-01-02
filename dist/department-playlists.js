(function(root){
"use strict";
const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
// Retained historical editions only; these are archive routes, not scheduled tracks.
const historicalOrthopedicRoutes=Object.freeze({
 "departmental-2026-12-18-hand-upper-extremity":"hand-surgery",
 "departmental-2026-12-18-rehabilitation-medicine":"pmr-rehabilitation-pt-ot",
 "departmental-2026-12-24-spine-surgery":"spine-neurosurgery-orthopedics",
 "departmental-2026-12-25-orthopedic-foot-ankle":"legacy-orthopedic-foot-ankle",
 "departmental-2026-12-25-orthopedic-trauma":"orthopedic-trauma",
 "departmental-2026-12-25-rehabilitation-medicine":"pmr-rehabilitation-pt-ot",
 "departmental-2026-12-31-spine-surgery":"spine-neurosurgery-orthopedics"
});
const historicalOrthopedicRoute=id=>Object.hasOwn(historicalOrthopedicRoutes,id)?historicalOrthopedicRoutes[id]:null;
const normalize=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," ");
function policyTracks(policy,today){
 const d=policy?.departmentals||{},r=d.revision;
 const legacy=Array.isArray(d.tracks)?d.tracks:[];
 const effective=r?.effective;
 const active=Array.isArray(r?.tracks)&&datePattern.test(effective||"")&&today>=effective;
 const current=active?r.tracks:(today>="2027-01-01"?[]:legacy);
 const byId=new Map(current.filter(t=>idPattern.test(t.id||"")&&t.label).map(t=>[t.id,{...t,key:t.id}]));
 const historical=new Map();
 if(active) for(const t of legacy){
  if(!idPattern.test(t.id||"")||!t.label)continue;
  const same=byId.get(t.id);
  if(same&&normalize(same.label)===normalize(t.label)) historical.set(t.id,same.key);
  else {
   const key="legacy-"+t.id;
   byId.set(key,{...t,key,label:t.label+" (historical editions)",historical:true});
   historical.set(t.id,key);
  }
 }
 // Foot & ankle orthopedic surgery is a retained historical scope, not Podiatry.
 if(active&&byId.has("orthopedics-sports-medicine")&&byId.has("orthopedic-trauma")){
  const key="legacy-orthopedic-foot-ankle";
  if(!byId.has(key))byId.set(key,{id:"orthopedic-foot-ankle",key,label:"Foot & Ankle Surgery (historical editions)",historical:true});
 }
 return {active,effective,byId,historical};
}
function routeFor(p,t,b){
 const suffix=t.id.match(/^(?:departmental|department|specialty|am-ser)-\d{4}-\d{2}-\d{2}-(.+)$/)?.[1];
 const explicit=[t.primary?.track_id,t.backup?.track_id,b?.track_id].filter(Boolean);
 if(explicit.some(x=>x!==explicit[0])||(explicit.length&&suffix&&explicit[0]!==suffix))return null;
 const id=explicit[0]||suffix;
 const key=p.active&&t.date<p.effective?(p.historical.get(id)||(t.id.match(/^departmental-(\d{4}-\d{2}-\d{2})-/)?.[1]===t.date?historicalOrthopedicRoute(t.id):null)||null):id;
 return p.byId.has(key)?key:null;
}
function catalogQueue(queue,policy,today,written=[]){
 const p=policyTracks(policy,today);
 const byBrief=new Map(written.filter(x=>x&&typeof x.id==="string").map(x=>[x.id,x]));
 const all=queue.slice().sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 const groups=new Map([...p.byId].map(([key,t])=>[key,{key,label:t.label,historical:!!t.historical,tracks:[]}]));
 const unresolved=[];
 for(const t of all){
   const b=byBrief.get(t.id);
   const key=routeFor(p,t,b);
   if(groups.has(key)) groups.get(key).tracks.push(t);else unresolved.push(t.id);
 }
 const departments=[...groups.values()].sort((a,b)=>Number(a.historical)-Number(b.historical)||a.label.localeCompare(b.label)||a.key.localeCompare(b.key));
 return {all,departments,unresolved};
}
function departmentQueue(catalog,key){
 if(key===null)return {key:null,label:"ALL Specialties Playlist",tracks:catalog.all};
 return catalog.departments.find(x=>x.key===key)||null;
}
const api={policyTracks,routeFor,catalogQueue,departmentQueue,historicalOrthopedicRoute};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.ALLMED_DEPARTMENT_PLAYLIST=api;
})(typeof window==="undefined"?globalThis:window);
