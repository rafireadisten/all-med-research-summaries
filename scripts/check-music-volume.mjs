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

for (const { nativeVolume, ios, background = false } of [
  { nativeVolume: true, ios: false },
  { nativeVolume: false, ios: false },
  { nativeVolume: true, ios: true },
  { nativeVolume: false, ios: true, background: true },
  { nativeVolume: true, ios: false, background: true }
]) {
  const deviceVolumeOnly = background && (ios || !nativeVolume);
  const usesGain = !background && (ios || !nativeVolume);
  const elements = Object.fromEntries(ids.map(id => [id, element()]));
  const music = elements.radio;
  let mediaVolume = 1;
  let voice;
  let graph;
  let resumes = 0;
  let volumeAtPlay;
  Object.assign(music, {
    currentTime: 0,
    duration: 180,
    getAttribute: () => music.src,
    play() {
      volumeAtPlay = usesGain ? music.volume * graph.gain.value : music.volume;
    },
    pause() { assert.fail('Changing volume must never pause the track'); }
  });
  Object.defineProperty(music, 'volume', {
    get: () => mediaVolume,
    set: value => { if (nativeVolume) mediaVolume = value; }
  });
  const storage = new Map([['allmed-radio-volume', '0.25'],['allmed-radio-position-v1',JSON.stringify({id:'AM-test',genre:'All',time:37})]]);
  const handlers = new Map();
  const mediaSession = {setActionHandler: (key, fn) => handlers.set(key, fn)};
  const events = new Map();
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
    URLSearchParams,
    navigator: { userAgent: ios ? 'Mozilla/5.0 (iPhone)' : 'Desktop', maxTouchPoints: 0, mediaSession },
    document: { getElementById: id => elements[id], createElement: element },
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    location: { search: background ? '?background=1' : '?mini=1', origin: 'https://example.invalid' },
    parent: { postMessage() {} },
    addEventListener(name,fn) {events.set(name,fn)}
  });
  assert.equal(!!elements.details.hidden, !background);
  assert.equal(graph, undefined, 'The audio graph must wait for a playback gesture');
  assert.equal(elements['music-volume-level'].textContent, deviceVolumeOnly?'—':'25%');
  await elements.play.onclick();
  assert.equal(volumeAtPlay, deviceVolumeOnly?1:initialVolume, 'Apply the saved level before playback where supported');
  music.onloadedmetadata();
  assert.equal(music.currentTime,37,'Resume the last saved position only after playback starts');
  music.currentTime=44;music.ontimeupdate();
  assert.equal(JSON.parse(storage.get('allmed-radio-position-v1')).time,44);
  music.currentTime=46;events.get('pagehide')();
  assert.equal(JSON.parse(storage.get('allmed-radio-position-v1')).time,46);
  assert.equal(events.has('visibilitychange'),false,'No visibility-based pause');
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
}
console.log('Music-only volume, native background mode, media-session isolation and resume checkpoint checks passed');
