import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
const html=readFileSync(new URL('../dist/all-specialties-playlist.html',import.meta.url),'utf8');
assert.match(html,/grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
assert.match(html,/grid-template-areas:"player" "reader" "queue"/);
assert.match(html,/<script src="briefs\.js(?:\?v=[^"]+)?"><\/script><script src="editorial-schedule-data\.js"><\/script><script src="department-playlists\.js"><\/script><script>\(function playerApp/);
class Element{
 constructor(){this.children=[];this.events={};this.attrs={};this.paused=true;this.checked=false;this.volume=1;this.value='1';}
 get firstChild(){return this.children[0]}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k];if(k==='href')delete this.href}
 addEventListener(k,fn){this.events[k]=fn}
 load(){}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
const ids=['department-playlists','department-directory-status','department-directory','department-playlist-title','department-playlist-description','specialty-audio','specialty-tracks','specialty-status','specialty-count','specialty-now','specialty-prev','specialty-next','specialty-play','specialty-volume','specialty-volume-down','specialty-volume-up','specialty-volume-level','specialty-volume-note','playlist-loop','specialty-reader-title','specialty-reader-status','specialty-reader-area','specialty-reader-download','specialty-reader-written'];
const nodes=Object.fromEntries(ids.map(id=>[id,new Element()]));
const doc={getElementById:id=>nodes[id],createElement:()=>new Element()};
const days=['2026-12-29','2026-12-28','2026-12-27','2026-12-26','2026-12-25'];
const tracks=days.map(date=>'departmental-'+date+'-test');
const files=tracks.map(id=>'briefs/'+id+'-narration.txt');
const bodies=['Match first <script> & text','Second text','Bad hash','Unpublished text','No script hash'];
const hash=text=>createHash('sha256').update(text).digest('hex');
const index=Object.fromEntries(tracks.map((id,i)=>[id,{date:days[i],file:'audio/'+id+'.mp3',type:'Departmental weekly',publication_status:'approved',script_sha256:i===4?undefined:hash(i===2?'different':bodies[i])}]));
const backup={[tracks[1]]:{...index[tracks[1]],file:'audio/backup.mp3',script_sha256:hash('Other version')}};
const published=tracks.map((id,i)=>({id,date:days[i],file:'briefs/'+id+'.txt',narration_file:files[i],publication_status:i===3?'hold':'approved'}));
const requests=[];let releaseFirst,delayFirst=false;
const context={location:{search:'',hash:''},URLSearchParams,document:doc,window:{BRIEFS:published,crypto:webcrypto},TextDecoder,navigator:{userAgent:'test',platform:'Linux'},fetch:async path=>{
 requests.push(path);
 if(path==='audio/index.json')return {ok:true,json:async()=>index};
 if(path==='audio/backup-index.json')return {ok:true,json:async()=>backup};
 const i=files.indexOf(path);if(i<0)return {ok:false};
 if(i===0&&delayFirst)await new Promise(r=>releaseFirst=r);
 return {ok:true,arrayBuffer:async()=>new TextEncoder().encode(bodies[i]).buffer};
}};
const code=html.match(/<script>\(function playerApp[\s\S]*?<\/script>/)[0].slice(8,-9);
runInNewContext(readFileSync(new URL('../dist/department-playlists.js',import.meta.url),'utf8'),context);
context.window.ALLMED_EDITORIAL_SCHEDULE={departmentals:{tracks:[{id:'test',label:'Test Specialty'}],revision:{effective:'2027-01-01',tracks:[{id:'test',label:'Test Specialty'}]}}};
await runInNewContext(code,context);
assert.equal(nodes['department-directory'].children.length,1);
const body=nodes['specialty-reader-area'],audio=nodes['specialty-audio'],status=nodes['specialty-reader-status'],download=nodes['specialty-reader-download'];
const wait=async predicate=>{for(let j=0;j<200&&!predicate();j++)await new Promise(r=>setTimeout(r,5));assert(predicate());};
await wait(()=>body.children.length===1);assert.equal(download.href,files[0]);assert.match(body.firstChild.srcdoc,/Match first &lt;script&gt; &amp; text/);assert.equal(body.firstChild.attrs['data-review-reader'],'');assert.equal(body.firstChild.attrs.sandbox,'allow-same-origin');assert.equal(audio.paused,true);
nodes['specialty-play'].onclick();assert.equal(audio.paused,false);
audio.events.ended();await wait(()=>body.firstChild?.srcdoc.includes('Second text'));assert.equal(audio.src,index[tracks[1]].file);assert.equal(audio.paused,false);
audio.events.error();await wait(()=>status.textContent.includes('does not match'));assert.equal(audio.src,backup[tracks[1]].file);assert.equal(body.children.length,0);assert.equal(download.hidden,true);
nodes['specialty-next'].onclick();await wait(()=>status.textContent.includes('does not match'));assert.equal(body.children.length,0);
nodes['specialty-next'].onclick();assert.match(status.textContent,/No released/);assert(!requests.includes(files[3]));assert.equal(nodes['specialty-reader-written'].hidden,true);
nodes['specialty-next'].onclick();assert.match(status.textContent,/not available/);assert(!requests.includes(files[4]));
nodes['playlist-loop'].checked=true;audio.events.ended();await wait(()=>body.firstChild?.srcdoc.includes('Match first'));assert.equal(audio.src,index[tracks[0]].file);
// Late async response must not overwrite the selected track.
delayFirst=true;nodes['specialty-tracks'].children[0].firstChild.onclick();nodes['specialty-next'].onclick();await wait(()=>body.firstChild?.srcdoc.includes('Second text'));releaseFirst();await new Promise(r=>setTimeout(r,30));assert.match(body.firstChild.srcdoc,/Second text/);assert.equal(download.href,files[1]);assert.equal(audio.paused,false);
console.log('Specialty synchronized reader passed: initial, selection, auto-advance, wrap, backup hash, held text, missing hash, escaping, stale async response, uninterrupted playback.');
