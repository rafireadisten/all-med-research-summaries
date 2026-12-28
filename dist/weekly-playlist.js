"use strict";

const narration = document.querySelector("#narration");
const statusLine = document.querySelector("#current");
const editions = document.querySelector("#editions");
const loopPlaylist = document.querySelector("#playlist-loop");
let queue = [];
let current = -1;
let usingBackup = false;
const reader = document.querySelector("#weekly-reader");
const readerTitle = document.querySelector("#weekly-reader-title");
const readerOriginal = document.querySelector("#weekly-reader-original");
const readerStatus = document.querySelector("#weekly-reader-status");
const readerBody = document.querySelector("#weekly-reader-body");
let readerTrack = null, readerRequest = null, readerLink = null;

function closeReader(restoreFocus = false) {
  readerRequest?.abort();
  readerRequest = null;
  readerLink?.setAttribute("aria-expanded", "false");
  if (restoreFocus) readerLink?.focus({preventScroll: true});
  readerLink = null;
  readerTrack = null;
  readerBody.replaceChildren();
  readerStatus.textContent = "";
  readerOriginal.removeAttribute("href");
  reader.hidden = true;
}
document.querySelector("#weekly-reader-close").addEventListener("click", () => closeReader(true));

async function openReader(track, link, focus = false) {
  closeReader();
  if (!track.written) return;
  readerTrack = track;
  readerLink = link;
  link.setAttribute("aria-expanded", "true");
  readerTitle.textContent = "Written brief · " + track.label;
  readerOriginal.href = track.written;
  readerStatus.textContent = "Loading written brief…";
  reader.hidden = false;
  if (focus) {
    readerTitle.focus({preventScroll: true});
    reader.scrollIntoView({block: "nearest"});
  }
  const controller = new AbortController();
  readerRequest = controller;
  try {
    const response = await fetch(track.written, {cache: "no-cache", signal: controller.signal});
    if (!response.ok) throw Error("Written brief unavailable");
    const text = await response.text();
    if (readerRequest !== controller) return;
    // The written review is plain text, never executable HTML.
    const safe = text.replace(/[&<>]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);
    const frame = document.createElement("iframe");
    frame.title = "Written review: " + track.label;
    frame.setAttribute("data-review-reader", "");
    frame.srcdoc = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,Helvetica,sans-serif}*{box-sizing:border-box}body{margin:0;padding:clamp(.75rem,3vw,2rem)}pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;color:inherit}</style></head><body><pre>' + safe + '</pre></body></html>';
    readerBody.append(frame);
    readerStatus.textContent = "";
  } catch (error) {
    if (readerRequest !== controller) return;
    readerStatus.textContent = "Unable to load the text inline. Use the original written brief link above.";
  }
}
let allTracks=[], offset=0; const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value])); const today=parts.year+"-"+parts.month+"-"+parts.day;
function dateAt(n){const d=new Date(today+"T12:00:00Z");d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)}

async function readIndex(file) {
  const response = await fetch(file, {cache: "no-cache"});
  if (!response.ok) throw new Error("Audio index unavailable");
  return response.json();
}

function select(index, play) {
  if (index >= queue.length) {
    statusLine.textContent = "End of playlist.";
    return;
  }
  const follow = readerTrack !== null && readerTrack === queue[current];
  editions.children[current]?.firstChild.removeAttribute("aria-current");
  current = index;
  const track = queue[index];
  usingBackup = !track.primary;
  editions.children[current].firstChild.setAttribute("aria-current", "true");
  loadRecording(play);
  if (follow) {
    const link = editions.children[current].querySelector(".weekly-read-link");
    if (link) openReader(track, link);
    else closeReader();
  }
}

function loadRecording(play) {
  const track = queue[current];
  const label = usingBackup ? " · Backup recording" : "";
  statusLine.textContent = track.label + label;
  narration.src = usingBackup ? track.backup : track.primary;
  if (play) narration.play().catch(error => {
    if (error.name === "NotAllowedError") statusLine.textContent = track.label + " · Press play to continue.";
  });
}

narration.addEventListener("ended", () => {
  if (current < 0 || !queue.length) return;
  select(current + 1 === queue.length && loopPlaylist.checked ? 0 : current + 1, true);
});
narration.addEventListener("error", () => {
  const track = queue[current];
  if (!track) return;
  if (!usingBackup && track.backup) {
    usingBackup = true;
    loadRecording(true);
  } else {
    select(current + 1, true);
  }
});

async function initialize() {
  const results = await Promise.allSettled([
    readIndex("audio/index.json"), readIndex("audio/backup-index.json")
  ]);
  const tracks = new Map();
  // Pages stages a release-filtered index; never guess a path to a withheld draft.
  const written = new Map((Array.isArray(window.BRIEFS) ? window.BRIEFS : [])
    .filter(b => b && /^\d{4}-\d{2}-\d{2}$/.test(b.id) && b.date === b.id &&
      b.type === "Daily brief" && /^briefs\/[\w-]+\.(?:txt|md)$/.test(b.file))
    .map(b => [b.id, b.file]));
  results.forEach((result, source) => {
    if (result.status !== "fulfilled") return;
    for (const [date, item] of Object.entries(result.value)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (item.date && item.date !== date)
          || (item.type && item.type !== "Daily brief") || !/^audio\/[\w-]+\.mp3$/.test(item.file)) continue;
      const track = tracks.get(date) || {date, label: date + " · " + (item.title || "Daily evidence brief"), written: written.get(date)};
      track[source ? "backup" : "primary"] = item.file;
      tracks.set(date, track);
    }
  });
  allTracks = [...tracks.values()].sort((a,b) => b.date.localeCompare(a.date));
  drawWeek();
}
function drawWeek(){closeReader();narration.pause();narration.removeAttribute("src");narration.load();narration.hidden=true;current=-1;editions.replaceChildren();const end=dateAt(offset*7),start=dateAt(offset*7+6);document.getElementById("week-range").textContent=start+" — "+end;document.getElementById("newer").disabled=offset===0;queue=allTracks.filter(t=>t.date>=start&&t.date<=end);
  queue.forEach((track, index) => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = track.label;
    button.addEventListener("click", () => select(index, true));
    row.append(button);
    if (track.written) {
      const link = document.createElement("a");
      link.className = "weekly-read-link";
      link.href = track.written;
      link.textContent = "Read along";
      link.setAttribute("aria-label", "Read along: " + track.label);
      link.setAttribute("aria-controls", "weekly-reader");
      link.setAttribute("aria-expanded", "false");
      link.addEventListener("click", event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (readerTrack === track) closeReader(true);
        else openReader(track, link, true);
      });
      row.append(link);
    } else {
      const unavailable = document.createElement("span");
      unavailable.className = "weekly-text-unavailable";
      unavailable.textContent = "Written brief not published";
      row.append(unavailable);
    }
    editions.append(row);
  });
  if (queue.length) {
    narration.hidden = false;
    select(0, false);
  } else {
    statusLine.textContent = "No indexed daily recordings in this week.";
  }
}
document.getElementById("older").onclick=()=>{offset++;drawWeek()};document.getElementById("newer").onclick=()=>{if(offset>0){offset--;drawWeek()}};initialize();

const radio = document.getElementById("backup-radio");
addEventListener("message",e=>{if(e.origin===location.origin && e.source===radio.contentWindow && e.data?.type==="allmed-radio-size" && Number.isFinite(e.data.height))radio.style.height=Math.max(48,Math.min(600,e.data.height))+"px";});
