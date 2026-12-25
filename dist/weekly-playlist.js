"use strict";

const narration = document.querySelector("#narration");
const statusLine = document.querySelector("#current");
const editions = document.querySelector("#editions");
let queue = [];
let current = -1;
let usingBackup = false;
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
  editions.children[current]?.firstChild.removeAttribute("aria-current");
  current = index;
  const track = queue[index];
  usingBackup = !track.primary;
  editions.children[current].firstChild.setAttribute("aria-current", "true");
  loadRecording(play);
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

narration.addEventListener("ended", () => select(current + 1, true));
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
  results.forEach((result, source) => {
    if (result.status !== "fulfilled") return;
    for (const [date, item] of Object.entries(result.value)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (item.date && item.date !== date)
          || (item.type && item.type !== "Daily brief") || !/^audio\/[\w-]+\.mp3$/.test(item.file)) continue;
      const track = tracks.get(date) || {date, label: date + " · " + (item.title || "Daily evidence brief")};
      track[source ? "backup" : "primary"] = item.file;
      tracks.set(date, track);
    }
  });
  allTracks = [...tracks.values()].sort((a,b) => b.date.localeCompare(a.date));
  drawWeek();
}
function drawWeek(){narration.pause();narration.removeAttribute("src");narration.load();narration.hidden=true;current=-1;editions.replaceChildren();const end=dateAt(offset*7),start=dateAt(offset*7+6);document.getElementById("week-range").textContent=start+" — "+end;document.getElementById("newer").disabled=offset===0;queue=allTracks.filter(t=>t.date>=start&&t.date<=end);
  queue.forEach((track, index) => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = track.label;
    button.addEventListener("click", () => select(index, true));
    row.append(button);
    if (track.backup && track.backup !== track.primary) {
      const backupLink = document.createElement("a");
      backupLink.textContent = "Backup narration";
      backupLink.href = track.backup;
      backupLink.className = "am-backup-link";
      backupLink.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(index, false);
        if (!usingBackup) { usingBackup = true; loadRecording(false); }
        narration.play().catch(() => {});
      });
      row.append(document.createTextNode(" · "), backupLink);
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
