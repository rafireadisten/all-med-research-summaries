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

for (const nativeVolume of [true, false]) {
  const elements = Object.fromEntries(ids.map(id => [id, element()]));
  const music = elements.radio;
  let mediaVolume = 1;
  let voice;
  let graph;
  let resumes = 0;
  let volumeAtPlay;
  Object.assign(music, {
    getAttribute: () => music.src,
    play() { volumeAtPlay = nativeVolume ? music.volume : graph.gain.value; }
  });
  Object.defineProperty(music, 'volume', {
    get: () => mediaVolume,
    set: value => { if (nativeVolume) mediaVolume = value; }
  });
  const storage = new Map([['allmed-radio-volume', '0.25']]);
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
      ALLMED_CATALOG: [{ title: 'Music test', group: 'Test', file: 'test.mp3' }],
      AudioContext: function () { return audio; }
    },
    Option: function () {},
    URLSearchParams,
    document: { getElementById: id => elements[id], createElement: element },
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    location: { search: '?mini=1', origin: 'https://example.invalid' },
    parent: { postMessage() {} },
    addEventListener() {}
  });
  assert.equal(elements.details.hidden, true);
  assert.equal(graph, undefined, 'The audio graph must wait for a playback gesture');
  assert.equal(elements['music-volume-level'].textContent, '25%');
  await elements.play.onclick();
  assert.equal(volumeAtPlay, initialVolume, 'Apply the saved level before playback');
  assert.equal(voice, nativeVolume ? undefined : music);
  assert.equal(resumes, nativeVolume ? 0 : 1);
  elements.volume.value = '0';
  elements.volume.oninput();
  assert.equal(nativeVolume ? music.volume : graph.gain.value, 0);
  elements.up.onclick();
  assert.equal(nativeVolume ? music.volume : graph.gain.value, .05);
  assert.equal(storage.get('allmed-radio-volume'), '0.05');
  assert.equal(elements['music-volume-level'].textContent, '5%');
}
console.log('Music-only volume passed with writable and read-only media element volume');
