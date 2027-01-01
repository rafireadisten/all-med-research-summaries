import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('dist/prototype/radio.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const initialVolume = .25;
assert.ok(html.indexOf('id="volume"') < html.indexOf('id="details"'),
  'Music volume must stay visible when the player is minimized');

function element() {
  return {
    append() {}, replaceChildren() {}, setAttribute() {},
    getBoundingClientRect: () => ({ height: 100 })
  };
}

for (const { nativeVolume, ios, background = false, screenOff = false, savedScreenOff = false, hostPage = false, nativeOnly = false, savedLoop = null, legacyLoop = null } of [
  { nativeVolume: true, ios: false },
  { nativeVolume: true, ios: false, legacyLoop: "false" },
  { nativeVolume: true, ios: false, savedLoop: "false" },
  { nativeVolume: false, ios: false },
  { nativeVolume: true, ios: true },
  { nativeVolume: false, ios: true, background: true },
  { nativeVolume: true, ios: false, background: true },
  { nativeVolume: false, ios: true, screenOff: true },
  { nativeVolume: true, ios: false, screenOff: true },
  { nativeVolume: false, ios: true, savedScreenOff: true },
  { nativeVolume: false, ios: true, screenOff: true, hostPage: true },
  { nativeVolume: true, ios: false, screenOff: true, hostPage: true },
  { nativeVolume: true, ios: true, hostPage: true },
  { nativeVolume: false, ios: true, background: true, nativeOnly: true }
]) {
  const nativeMode=background||screenOff||savedScreenOff;
  const deviceVolumeOnly = nativeOnly && (ios || !nativeVolume);
  const usesGain = !nativeOnly && (ios || !nativeVolume);
  const elements = Object.fromEntries(ids.map(id => [id, element()]));
  const hostOwned=hostPage&&!background;
  const music = hostOwned?element():elements.radio;
  let attached=null,removed=false;
  let mediaVolume = 1;
  let voice;
  let graph;
  let resumes = 0;
  let volumeAtPlay;
  let pauses=0;
  let replacedUrl;
  Object.assign(music, {
    currentTime: 0,
    duration: 180,
    getAttribute: () => music.src,
    play() {
      volumeAtPlay = usesGain ? music.volume * graph.gain.value : music.volume;
    },
    pause() { pauses++; },
    remove() {removed=true;attached=null;}
  });
  Object.defineProperty(music, 'volume', {
    get: () => mediaVolume,
    set: value => { if (nativeVolume) mediaVolume = value; }
  });
  const storage = new Map([['allmed-radio-volume', '0.25'],['allmed-radio-position-v1',JSON.stringify({id:'AM-test',genre:'All',time:37})]]);
  if(savedLoop!==null)storage.set('allmed-radio-loop-v2',savedLoop);
  if(legacyLoop!==null)storage.set('allmed-radio-loop',legacyLoop);
  if(savedScreenOff)storage.set('allmed-radio-screen-off-v1','true');
  const handlers = new Map();
  const mediaSession = {setActionHandler: (key, fn) => handlers.set(key, fn)};
  const events = new Map();
  const documentEvents = new Map();
  const audioSession = {type:'auto'};
  const hostSession = {type:'auto'};
  const parentWindow={postMessage(){}};
  if(hostPage)Object.assign(parentWindow,{
    location:{origin:'https://example.invalid'},navigator:{audioSession:hostSession},
    document:{getElementById:()=>null,createElement:tag=>{assert.equal(tag,'audio');return music},body:{appendChild:node=>{attached=node}}}
  });
  const doc={getElementById:id=>elements[id],createElement:element,visibilityState:'visible',addEventListener:(name,fn)=>documentEvents.set(name,fn)};
  const search=background?(nativeOnly?'?background=1&devicevolume=1':'?background=1'):screenOff?'?mini=1&screenoff=1':'?mini=1';
  const audio = {
    state: 'suspended',
    destination: {},
    createGain() {
      graph = { gain: {}, connect: destination => assert.equal(destination, audio.destination) };
      return graph;
    },
    createMediaElementSource(source) {
      voice = source;
      return { connect: node => assert.equal(node, graph) };
    },
    resume() { resumes++; this.state = 'running'; }
  };
  vm.runInNewContext(script, {
    window: {
      ALLMED_CATALOG: [{ id:'AM-test', title: 'Music test', group: 'Test', file: 'test.mp3' }],
      AudioContext: function () { return audio; }
    },
    Option: function () {},
    URLSearchParams, URL,
    navigator: { userAgent: ios ? 'Mozilla/5.0 (iPhone)' : 'Desktop', maxTouchPoints: 0, mediaSession, audioSession },
    document: doc,
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    location: { search, href:'https://example.invalid/radio.html'+search, origin: 'https://example.invalid', replace: href=>{replacedUrl=href} },
    parent: parentWindow,
    addEventListener(name,fn) {events.set(name,fn)}
  });
  assert.equal(music.loop,savedLoop!=='false','Default to repeat one, honoring new saved choices');
  assert.equal(storage.get('allmed-radio-loop-v2'),String(music.loop));
  const originalLoop=music.loop;
  elements.loop.onclick();
  assert.equal(music.loop,!originalLoop);
  assert.equal(storage.get('allmed-radio-loop-v2'),String(!originalLoop));
  elements.loop.onclick();
  assert.equal(music.loop,originalLoop);
  assert.equal(!!elements.details.hidden, !background);
  assert.equal(graph, undefined, 'The audio graph must wait for a playback gesture');
  assert.equal(elements['screen-off'].textContent,'Screen-Off Listening: '+(nativeMode?'On':'Off'));
  assert.equal(audioSession.type,'auto','Do not take audio focus before Play');
  assert.equal(hostSession.type,'auto');
  assert.equal(attached,hostOwned?music:null,'Embedded mode creates a main-page media element');
  assert.equal(elements['music-volume-level'].textContent, deviceVolumeOnly?'—':'25%');
  await elements.play.onclick();
  assert.equal(volumeAtPlay, deviceVolumeOnly?1:initialVolume, 'Apply the saved level before playback where supported');
  assert.equal(audioSession.type,nativeMode&&!hostOwned?'playback':'auto');
  assert.equal(hostSession.type,hostOwned&&nativeMode?'playback':'auto');
  assert.equal(music.src,hostOwned?'https://example.invalid/test.mp3':'test.mp3');
  music.onloadedmetadata();
  assert.equal(music.currentTime,37,'Resume the last saved position only after playback starts');
  music.currentTime=44;music.ontimeupdate();
  assert.equal(JSON.parse(storage.get('allmed-radio-position-v1')).time,44);
  music.currentTime=46;events.get('pagehide')();
  assert.equal(JSON.parse(storage.get('allmed-radio-position-v1')).time,46);
  doc.visibilityState='hidden';documentEvents.get('visibilitychange')();
  doc.visibilityState='visible';documentEvents.get('visibilitychange')();
  assert.equal(pauses,0,'Screen lock/unlock must not pause music');
  assert.equal(handlers.has('play'),background,'Only standalone tab registers lock screen controls');
  if(background)assert.equal(mediaSession.playbackState,'playing');
  assert.equal(voice, usesGain ? music : undefined);
  assert.equal(resumes, usesGain ? 1 : 0);
  for (let i = 0; i < 5; i++) elements.down.onclick();
  assert.equal(elements['music-volume-level'].textContent, '0%');
  assert.equal(music.muted, true);
  assert.equal(usesGain ? graph.gain.value : music.volume, deviceVolumeOnly?1:0);
  elements.up.onclick();
  assert.equal(usesGain ? graph.gain.value : music.volume, deviceVolumeOnly?1:.05);
  assert.equal(storage.get('allmed-radio-volume'), '0.05');
  assert.equal(elements['music-volume-level'].textContent, deviceVolumeOnly?'—':'5%');
  assert.equal(music.muted, false);
  for (const level of [.35, .7, 1]) {
    elements.volume.value = String(level);
    elements.volume.oninput();
    assert.ok(Math.abs((usesGain ? music.volume * graph.gain.value : music.volume) - (deviceVolumeOnly?1:level)) < 1e-6);
  }
  assert.equal(pauses,0,'Changing volume must never pause music');
  if(!background){
    elements['screen-off'].onclick();
    const target=new URL(replacedUrl);
    assert.equal(target.searchParams.get('screenoff'),nativeMode?'0':'1');
    assert.equal(target.searchParams.get('mini'),'0');
    assert.equal(storage.get('allmed-radio-screen-off-v1'),String(!nativeMode));
    assert.equal(JSON.parse(storage.get('allmed-radio-position-v1')).time,46);
    if(hostOwned)assert.equal(removed,true,'Remove host audio on explicit mode change');
  }
}
console.log('Music volume, independent gain in screen-off mode, explicit native fallback, media ownership and checkpoints passed');

const specialtyHTML=readFileSync('dist/all-specialties-playlist.html','utf8');
const specialtyScript=specialtyHTML.match(/<script>([\s\S]*?)<\/script>/)[1];
for(const ios of [false,true]){
  const els=new Map();
  function el(){const e={children:[],append(...nodes){this.children.push(...nodes);this.firstChild=this.children[0]},replaceChildren(...nodes){this.children=nodes;this.firstChild=nodes[0]},setAttribute(){},removeAttribute(){}};return e}
  const doc={getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement:el};
  const a=doc.getElementById('specialty-audio'),events=new Map(),storage=new Map([['allmed-specialty-narration-volume-v1','0.7'],['allmed-radio-volume','0.25']]);
  Object.assign(a,{paused:true,load(){},play(){this.paused=false;events.get('play')?.();return Promise.resolve()},pause(){this.paused=true;events.get('pause')?.()},addEventListener(name,fn){events.set(name,fn)}});
  let native=1;Object.defineProperty(a,'volume',{get:()=>native,set:value=>{if(!ios)native=value}});
  const musicGain={gain:{value:.25}},nodes=[];
  const ctx={state:'running',destination:{},createGain(){const node={gain:{value:1},connect(){}};nodes.push(node);return node},createMediaElementSource(source){assert.equal(source,a);return{connect:node=>assert.equal(node,nodes[0])}}};
  const primary={'specialty-2026-12-20-a':{file:'audio/a.mp3',date:'2026-12-20',title:'A'},'specialty-2026-12-19-b':{file:'audio/b.mp3',date:'2026-12-19',title:'B'}};
  const win={__allmedMixerContext:ctx,AudioContext:function(){throw Error('Reuse existing mixer context')}};
  await vm.runInNewContext(specialtyScript,{window:win,document:doc,location:{search:'',hash:''},URLSearchParams,navigator:{userAgent:ios?'iPhone':'Desktop'},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},fetch:async path=>({ok:true,json:async()=>path.includes('backup')?{}:primary})});
  const output=els.get('specialty-volume-level'),input=els.get('specialty-volume');
  assert.equal(output.textContent,'70%');
  els.get('specialty-play').onclick();await Promise.resolve();
  assert.equal(ios?nodes[0].gain.value:a.volume,.7);
  input.value='.35';input.oninput();
  assert.equal(ios?nodes[0].gain.value:a.volume,.35);
  assert.equal(musicGain.gain.value,.25);assert.equal(storage.get('allmed-radio-volume'),'0.25');
  events.get('ended')();await Promise.resolve();
  assert.equal(a.src,'audio/b.mp3');assert.equal(ios?nodes[0].gain.value:a.volume,.35);
  input.value='0';input.oninput();assert.equal(a.muted,true);assert.equal(ios?nodes[0].gain.value:a.volume,0);
  els.get('specialty-volume-up').onclick();assert.equal(a.muted,false);assert.equal(ios?nodes[0].gain.value:a.volume,.05);
  assert.equal(nodes.length,ios?1:0);
}
console.log('Specialty narration independent volume, mute, shared context and queue continuity passed');
