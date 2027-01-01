import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import path from 'node:path';
import {createHash} from 'node:crypto';import {runInNewContext} from 'node:vm';
import {releasedBite} from './research-bites-release.mjs';
const root=mkdtempSync(path.join(tmpdir(),'bite-queue-'));
const h=x=>createHash('sha256').update(x).digest('hex');
try{
 mkdirSync(path.join(root,'briefs'));mkdirSync(path.join(root,'audio'));
 const id='research-bite-test',written='Publication approval: AUTO-APPROVED\n',script='Narration fixture',audio='Media fixture';
 const brief={id,type:'Research Bite',date:'2026-06-01',title:'Fixture',file:'briefs/'+id+'.txt',narration_file:'briefs/'+id+'-narration.txt'};
 const item={file:'audio/'+id+'-0123456789abcdef.mp3',provider:'Kokoro',publication_status:'approved',verification:{level:'V1'},duration_seconds:100,source_sha256:h(written),script_sha256:h(script),audio_sha256:h(audio)};
 for(const [p,t] of [[brief.file,written],[brief.narration_file,script],[item.file,audio]])writeFileSync(path.join(root,p),t);
 const a=releasedBite(root,id,brief,item,true);assert.equal(a.title,'Fixture');
 for(const invalid of [{publication_status:'draft'},{provider:'ElevenLabs'},{duration_seconds:300},{script_sha256:'bad'},{audio_sha256:'bad'},{verification:{level:'V0'}}])assert.equal(releasedBite(root,id,brief,{...item,...invalid},true),null);
 assert.equal(releasedBite(root,id,brief,item,false),null);
 assert.equal(releasedBite(root,id,{...brief,type:'NEJM retrospective'},item,true),null);
 const b={...a,id:'research-bite-next',date:'2026-06-02',file:'audio/research-bite-next-0123456789abcdef.mp3',written:'briefs/research-bite-next.txt',narration:'briefs/research-bite-next-narration.txt'};
 const html=readFileSync(new URL('../dist/research-bites-playlist.html',import.meta.url),'utf8');
 class E{constructor(){this.children=[];this.attrs={};this.events={};this.style={};this.checked=false;this.hidden=true;}append(...a){this.children.push(...a)}get firstChild(){return this.children[0]}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}play(){return Promise.resolve()}}
 const setup=(data)=>{const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new E()]));runInNewContext(readFileSync(new URL('../dist/research-bites-playlist.js',import.meta.url),'utf8'),{document:{getElementById:id=>nodes[id],createElement:()=>new E()},fetch:async p=>({ok:true,json:async()=>data,text:async()=>p}),Map,Number,Math,String,Error});return nodes;};
 const flush=()=>new Promise(r=>setTimeout(r,0));
 const empty=setup([]);await flush();assert.match(empty['bites-status'].textContent,/No individually cleared/);assert.equal(empty['bites-ready'].hidden,true);
 const n=setup([a,b,{...a,id:'nejm-retrospective-001'}]);await flush();assert.equal(n['bites-queue'].children.length,2);assert.equal(n['bites-player'].src,b.file);assert.equal(n['bites-text'].textContent,b.narration);
 n['bites-player'].events.ended();await flush();assert.equal(n['bites-player'].src,a.file);assert.equal(n['bites-text'].textContent,a.narration);
 n['bites-player'].events.ended();assert.match(n['bites-status'].textContent,/End of playlist/);n['playlist-loop'].checked=true;n['bites-player'].events.ended();await flush();assert.equal(n['bites-player'].src,b.file);
 console.log('Research Bites: approval, hashes, duration, legacy exclusion, empty state, sort, read-along, continuity and loop pass.');
}finally{rmSync(root,{recursive:true,force:true})}
