import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

class Element {
  constructor(tag = '') { this.tagName=tag; this.children=[]; this.attrs={}; this.events={}; this.hidden=false; this.paused=true; }
  get firstChild(){return this.children[0]}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k];if(k==='src')this.src=''}
  addEventListener(k,fn){this.events[k]=fn}
  querySelector(sel){return this.children.find(c=>'.'+c.className===sel)}
  focus(){} scrollIntoView(){} load(){}
  pause(){this.paused=true}
  play(){this.paused=false;return Promise.resolve()}
}
const ids=Object.fromEntries(['narration','current','editions','playlist-loop','weekly-reader','weekly-reader-title','weekly-reader-original','weekly-reader-status','weekly-reader-body','weekly-reader-close','week-range','newer','older','backup-radio'].map(id=>[id,new Element()]));
const daily=(d,file='briefs/'+d+'.txt')=>({id:d,date:d,type:'Daily brief',file});
const date='2026-12-28',earlier='2026-12-27',backup='2026-12-26',draft='2026-12-25',bad='2026-12-24',past='2026-12-20';
const mp3=d=>({file:'audio/'+d+'.mp3',title:'Daily '+d});
const primary=Object.fromEntries([date,earlier,draft,bad,past].map(d=>[d,mp3(d)]));
const secondary={[backup]:mp3(backup),[date]:{file:'audio/backup.mp3'}};
const texts={[date]:'Exact <text> & statistics', [earlier]:'earlier contents', [backup]:'backup contents', [past]:'past contents'};
const requested=[];
const doc={querySelector:s=>ids[s.slice(1)],getElementById:s=>ids[s],createElement:s=>new Element(s)};
class FixedDate extends Date {constructor(...args){super(...(args.length?args:['2026-12-28T14:00:00Z']))}}
const context={document:doc,window:{BRIEFS:[daily(date),daily(earlier),daily(backup),daily(bad,'https://other.invalid/file.txt'),daily(past),{...daily(draft),type:'Departmental weekly'}]},Intl,Date:FixedDate,AbortController,addEventListener(){},fetch:async p=>{
 requested.push(p);return p==='audio/index.json'?{ok:true,json:async()=>primary}:p==='audio/backup-index.json'?{ok:true,json:async()=>secondary}:{ok:!!texts[p.match(/\d{4}-\d{2}-\d{2}/)?.[0]],text:async()=>texts[p.match(/\d{4}-\d{2}-\d{2}/)?.[0]]}
}};
runInNewContext(readFileSync(new URL('../dist/weekly-playlist.js',import.meta.url),'utf8'),context);
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
await flush();
const rows=ids.editions.children,player=ids.narration,reader=ids['weekly-reader'];
assert.equal(rows.length,5);
assert.equal(rows[0].children[1].href,'briefs/'+date+'.txt');
assert.equal(rows[2].children[1].href,'briefs/'+backup+'.txt');
assert.equal(rows[3].children[1].textContent,'Written brief not published');
assert.equal(rows[4].children[1].textContent,'Written brief not published');
const click={button:0,preventDefault(){}};
rows[0].firstChild.events.click();assert.equal(player.paused,false);
rows[0].children[1].events.click(click);await flush();
assert.equal(player.src,primary[date].file);assert.equal(player.paused,false);
assert.match(ids['weekly-reader-body'].firstChild.srcdoc,/Exact &lt;text&gt; &amp; statistics/);
assert.equal(ids['weekly-reader-body'].firstChild.attrs['data-review-reader'],'');
player.events.error();assert.equal(player.src,secondary[date].file);assert.equal(reader.hidden,false);
player.events.ended();await flush();
assert.equal(player.src,primary[earlier].file);
assert.match(ids['weekly-reader-body'].firstChild.srcdoc,/earlier contents/);
rows[2].children[1].events.click(click);await flush();
assert.equal(player.src,primary[earlier].file);assert.equal(player.paused,false);
assert.match(ids['weekly-reader-body'].firstChild.srcdoc,/backup contents/);
ids['weekly-reader-close'].events.click();assert.equal(reader.hidden,true);assert.equal(player.paused,false);
ids.older.onclick();assert.equal(ids.editions.children.length,1);
assert.equal(ids.editions.children[0].children[1].href,'briefs/'+past+'.txt');
// Loop ends at the selected week's first track, not the archive's first track.
ids['playlist-loop'].checked=true;
player.events.ended();assert.equal(player.src,primary[past].file);assert.equal(player.paused,false);
ids.newer.onclick();assert.equal(ids.editions.children.length,5);
ids.editions.children.at(-1).firstChild.events.click();player.events.ended();
assert.equal(player.src,primary[date].file);
ids['playlist-loop'].checked=false;
ids.editions.children.at(-1).firstChild.events.click();player.events.ended();
assert.equal(ids.current.textContent,'End of playlist.');
ids['playlist-loop'].checked=true;
player.events.error();assert.equal(ids.current.textContent,'End of playlist.');
assert(!requested.includes('briefs/'+draft+'.txt'));
console.log('Weekly read-along regression passed: primary/backup, exact dated matching, escaped contents, uninterrupted playback, auto-advance, withheld drafts, week navigation.');
