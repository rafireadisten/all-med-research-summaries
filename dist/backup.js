"use strict";
const list = document.getElementById("backup-list");
const status = document.getElementById("backup-status");
const radio = document.getElementById("backup-radio");
function render(entries) {
  const valid = Object.entries(entries ?? {}).filter(([day, item]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) && item.date === day &&
    item.provider === "eSpeak NG (offline fallback)" && item.publication_status === "approved" &&
    /^audio\/[\w-]+-fallback-[a-f0-9]{16}\.mp3$/.test(item.file) &&
    item.written === "briefs/" + day + ".txt"
  ).sort(([a],[b])=>b.localeCompare(a));
  list.replaceChildren();
  status.textContent = valid.length ? valid.length + " verified backup recording(s) · newest first" : "No verified backup recordings yet. Written briefs remain available.";
  for (const [day, item] of valid) {
    const article = document.createElement("article"); article.className = "audio-entry";
    const time = document.createElement("time"); time.dateTime=day; time.textContent=formatDate(day);
    const h=document.createElement("h3"); h.textContent=item.title || "Daily evidence brief";
    const info=document.createElement("p"); info.className="audio-empty";
    info.textContent="Offline backup · " + (item.narration_mode==="offline-fallback-humanized"?"Listener-friendly narration":"Full-text narration") + (Number.isFinite(item.duration_seconds) ? " · About "+Math.max(1,Math.round(item.duration_seconds/60))+" min":"");
    const controls=document.createElement("div"); controls.className="audio-controls";
    const audio=document.createElement("audio"); audio.controls=true; audio.preload="none"; audio.src=item.file; audio.setAttribute("aria-label",h.textContent);
    audio.addEventListener("error",()=>{info.textContent="Recording unavailable. Written brief remains accessible.";});
    const download=document.createElement("a"); download.href=item.file; download.download=day+"-backup.mp3"; download.textContent="Download MP3";
    const written=document.createElement("a"); written.href=item.written; written.textContent="Read matching brief and references";
    controls.append(audio,download); article.append(time,h,info,controls,written); list.append(article);
  }
}
fetch("audio/backup-index.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("Archive unavailable");return r.json();}).then(render).catch(()=>{status.textContent="Backup archive could not be loaded. Please try again or read the written briefs.";});
addEventListener("message",e=>{if(e.origin===location.origin && e.source===radio.contentWindow && e.data?.type==="allmed-radio-size" && Number.isFinite(e.data.height))radio.style.height=Math.max(48,Math.min(600,e.data.height))+"px";});
