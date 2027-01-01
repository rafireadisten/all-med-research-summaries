import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read = path => readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
class Element {
  constructor(){this.children=[];this.events={};this.attrs={};this.paused=true;this.checked=false;this.volume=1;this.value='1';}
  get firstChild(){return this.children[0]}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  addEventListener(k,fn){this.events[k]=fn}
  load(){}
  play(){this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
}
const dates=['2026-12-28','2026-12-27','2026-12-26'];
const daily=Object.fromEntries(dates.map(d=>[d,{file:'audio/'+d+'.mp3',date:d,title:d}]));
const specialties=Object.fromEntries(dates.map(d=>['departmental-'+d,{file:'audio/departmental-'+d+'.mp3',date:d,title:d,type:'Departmental',publication_status:'approved'}]));
const depth=Object.fromEntries([dates[0],dates[2]].map(d=>['in-depth-'+d,{file:'audio/in-depth-'+d+'-0123456789abcdef.mp3',provider:'Kokoro',publication_status:'approved'}]));
function fixture(registry,ids){
  const nodes=Object.fromEntries(ids.map(id=>[id,new Element()]));
  const doc={querySelector:s=>nodes[s.slice(1)],getElementById:s=>nodes[s],createElement:()=>new Element()};
  const context={location:{search:'',hash:''},URLSearchParams,document:doc,window:{},navigator:{userAgent:'test',platform:'Linux'},addEventListener(){},fetch:async p=>({ok:true,json:async()=>p.includes('backup')?{}:registry,text:async()=>''}),console};
  return {nodes,context};
}
const flush=()=>new Promise(r=>setTimeout(r,0));
function verify(nodes,player,first,last,chooseLast,status,pendingCheck){
  const loop=nodes['playlist-loop'];
  assert.equal(loop.checked,false,'Loop defaults off');
  chooseLast();player.events.ended();
  assert.match(status.textContent,/End of playlist/);
  assert.equal(player.src,last);
  loop.checked=true;
  chooseLast();player.events.ended();
  assert.equal(player.src,first);
  assert.equal(player.paused,false);
  pendingCheck?.();
  loop.checked=false;
  chooseLast();player.events.ended();
  assert.match(status.textContent,/End of playlist/);
}
for(const name of ['playlists.html','weekly-playlist.html','all-specialties-playlist.html','in-depth/playlist.html']){
  assert.match(read(name),/<input id="playlist-loop" type="checkbox"> Loop playlist/);
}
{
  const {nodes,context}=fixture(daily,['narration','current','editions','playlist-loop','backup-radio']);
  runInNewContext(read('playlists.js'),context);await flush();
  const p=nodes.narration;
  verify(nodes,p,daily[dates[0]].file,daily[dates[2]].file,()=>nodes.editions.children.at(-1).firstChild.events.click(),nodes.current);
  nodes['playlist-loop'].checked=true;p.events.error();assert.match(nodes.current.textContent,/End of playlist/);
}
// The Weekly queue's real read-along regression exercises week boundaries, single-track
// loops, matching text and fallback errors separately.
{
  const {nodes,context}=fixture(specialties,['department-playlists','department-directory-status','department-directory','department-playlist-title','department-playlist-description','specialty-audio','specialty-tracks','specialty-status','specialty-count','specialty-now','specialty-prev','specialty-next','specialty-play','specialty-volume','specialty-volume-down','specialty-volume-up','specialty-volume-level','specialty-volume-note','playlist-loop','specialty-reader-title','specialty-reader-status','specialty-reader-area','specialty-reader-download','specialty-reader-written']);
  const code=read('all-specialties-playlist.html').match(/<script>\(function playerApp[\s\S]*?<\/script>/)[0].slice(8,-9);
  await runInNewContext(code,context);
  const p=nodes['specialty-audio'];
  verify(nodes,p,specialties['departmental-'+dates[0]].file,specialties['departmental-'+dates[2]].file,()=>nodes['specialty-tracks'].children.at(-1).firstChild.onclick(),nodes['specialty-status']);
  nodes['playlist-loop'].checked=true;p.events.error();assert.match(nodes['specialty-status'].textContent,/Recording unavailable/);
}
{
  const {nodes,context}=fixture(depth,['player','current','prev','next','continuous','speed','status','queue','font','frame','close','reader','original','playlist-loop']);
  nodes.continuous.checked=true;
  context.DOMParser=class{parseFromString(){return {querySelectorAll:()=>dates.map(d=>({id:d,querySelector:()=>({textContent:d})}))}}};
  const code=read('in-depth/playlist.html').match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  await runInNewContext('(async()=>{'+code+'})()',context);
  const p=nodes.player;
  assert.equal(nodes.queue.children[1].children[1].disabled,true);
  verify(nodes,p,'../'+depth['in-depth-'+dates[0]].file,'../'+depth['in-depth-'+dates[2]].file,()=>nodes.queue.children.at(-1).children[1].onclick(),nodes.status,()=>{p.events.ended();assert.equal(p.src,'../'+depth['in-depth-'+dates[2]].file)});
  nodes['playlist-loop'].checked=true;nodes['playlist-loop'].onchange();assert.equal(nodes.continuous.checked,true);
  p.events.error();assert.match(nodes.status.textContent,/End of playlist/);
  nodes.continuous.checked=false;nodes.continuous.onchange();assert.equal(nodes['playlist-loop'].checked,false);
  nodes['playlist-loop'].checked=true;nodes['playlist-loop'].onchange();assert.equal(nodes.continuous.checked,true);
}
console.log('Playlist loop regression passed: all four controls, wrap/stop, weekly boundaries, pending recordings and no error-loop.');
