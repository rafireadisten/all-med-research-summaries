import {tracks,scheduledTracks,evidenceWindow} from './schedule.mjs';
const $=id=>document.getElementById(id);
const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e;};
const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const part=key=>eastern.find(p=>p.type===key).value;
const date=part('year')+'-'+part('month')+'-'+part('day');
const due=scheduledTracks(date), window=evidenceWindow(date);
$('today').textContent=date+' (Eastern) · '+(due.length?due.map(t=>t.title).join(' / '):'No required edition today')+' · Evidence window '+window.start+' to '+window.end+'. Schedule only; not a publication confirmation.';
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
for(const t of tracks){
  const card=node('article',null,'dept-card');card.append(node('p',days[t.weekday]+(t.monthWeeks.length?' · '+t.monthWeeks.map(n=>['','1st','2nd','3rd','4th'][n]).join(' and ')+' '+days[t.weekday]+'s of month':''),'dept-muted'),node('h3',t.title),node('p',t.scope));
  const link=node('a','View editions');link.href='#archive';link.addEventListener('click',()=>{$('track').value=t.id;render();});card.append(link);$('channels').append(card);$('track').append(new Option(t.title,t.id));
}
let editions=[], loaded=false;
function safePath(value,e,filename){
  const expected='editions/'+e.track+'/'+e.date+'/'+filename;
  if(value!==expected)return null;
  return expected;
}
function render(){
  $('entries').replaceChildren();if(!loaded)return;
  const filter=$('track').value;
  const list=editions.filter(e=>!filter||e.track===filter).sort((a,b)=>b.date.localeCompare(a.date)||a.track.localeCompare(b.track));
  $('status').textContent=list.length?list.length+' published edition(s).':'No published editions indexed for this selection yet.';
  const players=[];
  for(const e of list){
    const block=node('article',null,'dept-entry'),t=tracks.find(t=>t.id===e.track);
    block.append(node('p',e.date+' · '+t.title,'dept-muted'),node('h3',e.title),node('p','Verification: '+e.verification+' · Written publication: '+e.approval,'dept-muted'));
    const a=node('a','Read / download written review');a.href=safePath(e.review,e,'review.txt');a.target='_blank';a.rel='noopener';block.append(a);
    if(safePath(e.audio,e,'audio.mp3')&&['Audio draft','Approved'].includes(e.audioStatus)){
      block.append(node('p',e.audioStatus,'dept-muted'));
      const player=node('audio');player.controls=true;player.preload='none';player.src=e.audio;player.setAttribute('aria-label',e.title+' '+e.audioStatus);players.push(player);block.append(player);
      const dl=node('a','Download MP3');dl.href=e.audio;dl.download='';block.append(dl);
    }else block.append(node('p','Audio not indexed.','dept-muted'));
    $('entries').append(block);
  }
  for(const [i,p] of players.entries()){
    p.addEventListener('play',()=>players.forEach(other=>{if(other!==p)other.pause();}));
    p.addEventListener('ended',()=>{const next=players[i+1];if(next)next.play().catch(()=>{$('status').textContent='Select Play on the next recording to continue.';});});
  }
}
$('track').addEventListener('change',render);
try{
  const response=await fetch('./index.json',{cache:'no-cache'});if(!response.ok)throw Error('Archive unavailable');
  const catalog=await response.json();if(catalog.version!==1||!Array.isArray(catalog.editions))throw Error('Invalid index');
  editions=catalog.editions.filter(e=>e&&tracks.some(t=>t.id===e.track)&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&typeof e.title==='string'&&/^V[0-4]$/.test(e.verification)&&['AUTO-APPROVED','APPROVED'].includes(e.approval)&&safePath(e.review,e,'review.txt'));
  loaded=true;render();
}catch{$('status').textContent='Departmentals archive unavailable. Please try again later.';}
