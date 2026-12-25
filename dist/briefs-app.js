const briefs = [];
const briefSearchIndex = new Map();
const briefFilter = document.querySelector("#brief-type");
const briefGrid = document.querySelector("#brief-grid");
const moreBriefs = document.querySelector("#more-briefs");
const briefDialog = document.querySelector("#brief-dialog");
const briefContent = document.querySelector("#brief-dialog-content");
const recordingPaths = new Map();
const elevenLabsRecordings = new Set();
const audioEntries = new Map();
const weekDays = document.querySelector("#audio-week-days");
const weekPlayer = document.querySelector("#audio-week-player");
const textsOnly = document.body.classList.contains("texts-page");
const briefPageSize = 6;
let visibleBriefs = briefPageSize;
let currentBriefRequest;

if (briefFilter) addFilterOptions(briefFilter, briefs.map(brief => brief.type));
if (briefDialog) linkDialog(briefDialog);

function setBriefs(nextBriefs) {
  briefs.splice(0, briefs.length, ...nextBriefs.slice().sort((a, b) => b.date.localeCompare(a.date)));
  briefSearchIndex.clear();
  for (const brief of briefs) {
    briefSearchIndex.set(brief.id, searchText(JSON.stringify(brief) + " " + formatDate(brief.date)));
  }
  if (briefFilter) {
    briefFilter.length = 1;
    addFilterOptions(briefFilter, briefs.map(brief => brief.type));
  }
}

function parseBriefsScript(payload) {
  const match = payload.match(/window\.BRIEFS\s*=\s*(\[[\s\S]*\])\s*;?\s*$/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function loadBriefsData() {
  const fallback = Array.isArray(window.BRIEFS) ? window.BRIEFS : [];
  if (!isLocalPreview) return fallback;
  try {
    const response = await fetch(resolveContentUrl("briefs.js"), { cache: "no-cache" });
    if (!response.ok) return fallback;
    const parsed = parseBriefsScript(await response.text());
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function inDepthLink(brief) {
  if (!brief || brief.type !== "Daily brief" || !/^\d{4}-\d{2}-\d{2}$/.test(brief.date) || brief.date < "2026-11-30" || brief.date > "2026-12-13") return "";
  return `<a class="source-link" href="in-depth/#${brief.date}">Read In Depth</a>`;
}

function briefCard(brief) {
  const audio = recordingPaths.get(brief.id);
  return `<article class="card brief-card">
    <div class="card-meta"><time datetime="${escapeHtml(brief.date)}">${formatDate(brief.date)}</time>
      <span>${escapeHtml(brief.type)}</span></div>
    <h3>${escapeHtml(brief.title)}</h3>
    <p>${escapeHtml(brief.summary)}</p>
    <div class="card-footer">
      <button class="card-action" type="button" data-brief="${escapeHtml(brief.id)}">Read brief</button>
      ${inDepthLink(brief)}
      ${audio ? `<a href="${escapeHtml(resolveContentUrl(audio))}">Listen to audio brief (MP3)</a>` : ""}
    </div>
  </article>`;
}

function renderBriefs() {
  if (!briefGrid) return;
  const words = searchWords();
  const found = briefs.filter(brief => (
    (!briefFilter.value || brief.type === briefFilter.value)
    && words.every(word => briefSearchIndex.get(brief.id).includes(word))
  ));
  updateCount("#brief-count", found.length, "brief");
  briefGrid.innerHTML = found.slice(0, visibleBriefs).map(briefCard).join("");
  document.querySelector("#brief-empty").hidden = found.length > 0;
  moreBriefs.hidden = found.length <= visibleBriefs;
}

function easternDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${date.year}-${date.month}-${date.day}`;
}

function weekOf(date) {
  const monday = new Date(`${date}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setUTCDate(day.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
}

const dayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const monthDayFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function audioDraftDetails(entry) {
  if (entry.publication_status !== "draft") return "";
  const v = entry.verification;
  const refs = (Array.isArray(v?.references) ? v.references : []).filter(url => typeof url === "string" && /^https:\/\//.test(url));
  return `<p><span class="audio-draft">Audio draft</span> · ${escapeHtml(v?.level)} verification</p>
    <details class="audio-verification"><summary>Review details and sources</summary>
      <p>${escapeHtml(v?.source_access)} · ${escapeHtml(v?.reviewer)} · ${escapeHtml(v?.review_date)}</p>
      ${refs.length ? `<ul>${refs.map(url => `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(url)}</a></li>`).join("")}</ul>` : ""}
    </details>`;
}

function recordingForDay(day) {
  return Array.from(audioEntries.values()).find(entry => entry.type === "Daily brief" && entry.date === day);
}

function renderDayAudio(container, date) {
  const entry = recordingForDay(date);
  const written = briefs.find(brief => brief.type === "Daily brief" && brief.date === date);
  container.innerHTML = `<time class="card-meta" datetime="${date}">${formatDate(date)} · Eastern time</time>
    ${entry ? `<h3>${escapeHtml(entry.title)}</h3>
      ${entry.provider === "ElevenLabs" ? '<p class="audio-empty">AI narration · ElevenLabs</p>' : ["offline-fallback-full-text", "offline-fallback-humanized"].includes(entry.narration_mode) ? '<p class="audio-empty">Backup narration · offline synthetic voice</p>' : ""}
      ${audioControls(entry.file, entry.title)}${audioDraftDetails(entry)}`
    : `<p>No audio brief is available for this date yet.</p>`}
    ${written ? `<div class="audio-readalong">
      <h4>Highlighted date brief</h4>
      <p>${escapeHtml(written.summary)}</p>
      <a class="audio-source read-highlighted-brief" href="${escapeHtml(resolveContentUrl(written.file))}" aria-controls="brief-reader" aria-expanded="false">Read the written brief and references</a>
      ${inDepthLink(written)}
    </div>` : ""}`;
  const player = container.querySelector("audio");
  player?.addEventListener("error", () => {
    const unavailable = document.createElement("p");
    unavailable.textContent = "This recording could not be loaded.";
    player.closest(".audio-controls").replaceWith(unavailable);
  }, { once: true });
  const readLink = container.querySelector(".read-highlighted-brief");
  readLink?.addEventListener("click", event => openBriefReader(event, readLink, written));
}

function selectAudioDay(day) {
  weekDays.querySelectorAll("[data-audio-day]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.audioDay === day));
  });
  renderDayAudio(weekPlayer, day);
}

let visibleAudioWeek;
const previousWeek = document.querySelector("#audio-week-prev");
const nextWeek = document.querySelector("#audio-week-next");
const currentWeek = document.querySelector("#audio-week-current");

function shiftAudioWeek(date, offset) {
  const day = new Date(date + "T12:00:00Z");
  day.setUTCDate(day.getUTCDate() + 7 * offset);
  return day.toISOString().slice(0, 10);
}

function renderAudioWeek(today = easternDate()) {
  if (!weekDays || !weekPlayer) return;
  const thisMonday = weekOf(today)[0];
  const firstRecording = Array.from(audioEntries.values())
    .filter(entry => entry.type === "Daily brief" && entry.date <= today)
    .map(entry => entry.date).sort()[0];
  const earliestMonday = firstRecording ? weekOf(firstRecording)[0] : thisMonday;
  const week = weekOf(visibleAudioWeek ?? today);
  visibleAudioWeek = week[0];
  previousWeek.disabled = visibleAudioWeek <= earliestMonday;
  nextWeek.disabled = currentWeek.disabled = visibleAudioWeek >= thisMonday;
  document.querySelector("#audio-week-range").textContent = `${formatDate(week[0])} – ${formatDate(week[6])} · Eastern time`;
  weekDays.innerHTML = week.map(day => `<button type="button" class="audio-day" data-audio-day="${day}" aria-pressed="false" aria-label="${formatDate(day)}${day === today ? ', today' : ''}">
      <strong>${dayFormatter.format(new Date(day + "T12:00:00Z"))} <span>${monthDayFormatter.format(new Date(day + "T12:00:00Z"))}</span></strong>
      <small>${recordingForDay(day) ? "Audio ready" : "No recording"}${day === today ? " · Today" : ""}</small>
    </button>`).join("");
  const playableDay = week.filter(day => day <= today && recordingForDay(day)).at(-1);
  selectAudioDay(playableDay ?? (visibleAudioWeek === thisMonday ? today : week[0]));
}
previousWeek?.addEventListener("click", () => {
  visibleAudioWeek = shiftAudioWeek(visibleAudioWeek, -1);
  renderAudioWeek();
});
nextWeek?.addEventListener("click", () => {
  visibleAudioWeek = shiftAudioWeek(visibleAudioWeek, 1);
  renderAudioWeek();
});
currentWeek?.addEventListener("click", () => {
  visibleAudioWeek = undefined;
  renderAudioWeek();
});

function openBriefReader(event, readLink, written) {
  event.preventDefault();
  const reader = document.querySelector("#brief-reader");
  const frame = document.querySelector("#brief-reader-frame");
  const status = document.querySelector("#brief-reader-status");
  if (!reader || !frame || !status || !written) return;
  const readerAnchor = readLink.closest("#audio-week-player, #today-audio");
  if (readerAnchor && readerAnchor.nextElementSibling !== reader) readerAnchor.insertAdjacentElement("afterend", reader);
  reader.hidden = false;
  document.querySelectorAll('[aria-controls="brief-reader"]').forEach(link => link.setAttribute("aria-expanded", String(link === readLink)));
  reader.setAttribute("aria-busy", "true");
  status.hidden = false;
  status.textContent = "Loading today’s brief…";
  reader.scrollIntoView({ behavior: "smooth", block: "start" });
  fetch(resolveContentUrl(written.file), { cache: "no-cache" })
    .then(response => {
      if (!response.ok) throw new Error("Brief could not be loaded");
      return response.text();
    })
    .then(text => {
      const safeText = text.replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
      })[character]);
      frame.srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:dark;background:#101212;color:#f1f3ef;font:16px/1.65 Arial,Helvetica,sans-serif}*{box-sizing:border-box}body{margin:0;padding:clamp(1rem,3vw,2rem);max-width:76rem}pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;color:inherit}</style></head><body><pre>${safeText}</pre></body></html>`;
      status.hidden = true;
      reader.removeAttribute("aria-busy");
    })
    .catch(() => {
      status.textContent = "The written brief could not be loaded in the page. Please try the link again.";
      reader.removeAttribute("aria-busy");
    });
}

function renderTodayAudio(container, date) {
  const entry = recordingForDay(date);
  const written = briefs.find(brief => brief.type === "Daily brief" && brief.date === date);
  container.innerHTML = `<p><time datetime="${date}">${formatDate(date)}</time>
    ${entry ? ` · <a class="play-today-brief" href="${escapeHtml(resolveContentUrl(entry.file))}"${weekPlayer ? ' aria-controls="audio-week-player"' : ""}>Listen to today’s brief (MP3)</a>` : " · No recording yet"}</p>
    ${["offline-fallback-full-text", "offline-fallback-humanized"].includes(entry?.narration_mode) ? '<p>Backup narration · offline synthetic voice</p>' : ""}
    ${entry ? audioDraftDetails(entry) : ""}
    ${written ? `<p><a class="read-today-brief" href="${escapeHtml(resolveContentUrl(written.file))}" aria-controls="brief-reader" aria-expanded="false">Read today’s brief</a> · ${inDepthLink(written)}</p>` : ""}`;
  container.querySelector(".play-today-brief")?.addEventListener("click", event => {
    if (!weekDays || !weekPlayer || event.defaultPrevented ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const todayButton = `[data-audio-day="${date}"]`;
    if (!weekDays.querySelector(todayButton)) {
      visibleAudioWeek = undefined;
      renderAudioWeek(date);
    }
    if (!weekDays.querySelector(`${todayButton}[aria-pressed="true"]`) ||
        !weekPlayer.querySelector("audio")) {
      selectAudioDay(date);
    }

    const player = weekPlayer.querySelector("audio");
    if (!player) return;
    event.preventDefault();
    player.play().catch(() => {
      player.focus({ preventScroll: true });
    });
    player.scrollIntoView({ block: "center" });
  });
  const readLink = container.querySelector(".read-today-brief");
  readLink?.addEventListener("click", event => openBriefReader(event, readLink, written));
}

document.querySelector("#brief-reader-close")?.addEventListener("click", () => {
  const reader = document.querySelector("#brief-reader");
  const frame = document.querySelector("#brief-reader-frame");
  if (reader) reader.hidden = true;
  document.querySelectorAll('[aria-controls="brief-reader"]').forEach(link => link.setAttribute("aria-expanded", "false"));
  if (frame) frame.srcdoc = "";
  document.querySelector(".read-today-brief, .read-highlighted-brief")?.focus({ preventScroll: true });
});

function renderAudioEditions() {
  const today = easternDate();
  const todayBrief = document.querySelector("#today-audio");
  if (todayBrief) renderTodayAudio(todayBrief, today);
  renderAudioWeek(today);

  const history = document.querySelector("#audio-editions");
  if (!history) return;
  const available = Array.from(audioEntries.values()).sort((a, b) => b.date.localeCompare(a.date));
  history.innerHTML = available.map(entry => `
    <article class="audio-entry">
      <time datetime="${escapeHtml(entry.date)}">${formatDate(entry.date)}</time>
      <h3>${escapeHtml(entry.title)}</h3>
      ${entry.provider === "ElevenLabs" ? '<p>AI narration · ElevenLabs</p>' : ["offline-fallback-full-text", "offline-fallback-humanized"].includes(entry.narration_mode) ? '<p>Backup narration · offline synthetic voice</p>' : ''}
      ${audioControls(entry.file, entry.title)}${audioDraftDetails(entry)}
      ${entry.written ? `<a href="${escapeHtml(resolveContentUrl(entry.written))}">Read matching brief and references</a>` : ""}
    </article>`).join("");
  document.querySelector("#audio-empty").hidden = available.length > 0;
}

weekDays?.addEventListener("click", event => {
  const button = event.target.closest("[data-audio-day]");
  if (button) selectAudioDay(button.dataset.audioDay);
});

async function openBrief(brief) {
  const request = new AbortController();
  currentBriefRequest = request;
  const address = escapeHtml(resolveContentUrl(brief.file));
  const audio = recordingPaths.get(brief.id);
  briefContent.innerHTML = `<article class="dialog-body brief-dialog-body">
    <p class="card-meta"><time datetime="${escapeHtml(brief.date)}">${formatDate(brief.date)}</time>
      <span>${escapeHtml(brief.type)}</span></p>
    <h2 id="brief-dialog-title">${escapeHtml(brief.title)}</h2>
    ${audio ? audioControls(audio, brief.title) + audioDraftDetails(audioEntries.get(brief.id) ?? {}) : ""}
    ${elevenLabsRecordings.has(brief.id) ? '<p>AI narration generated with ElevenLabs. Consult the written brief for references and review disclosures.</p>' : ["offline-fallback-full-text", "offline-fallback-humanized"].includes(audioEntries.get(brief.id)?.narration_mode) ? '<p>Backup narration generated locally from the approved AI-written brief. Consult the written brief for references and review disclosures.</p>' : ''}
    <pre class="brief-full-text" aria-busy="true">Loading brief…</pre>
    <a class="source-link" href="${address}" target="_blank" rel="noopener">Open original brief</a>
    ${inDepthLink(brief)}
  </article>`;
  const text = briefContent.querySelector(".brief-full-text");
  briefDialog.showModal();
  briefContent.scrollTop = 0;
  try {
    const response = await fetch(resolveContentUrl(brief.file), { signal: request.signal });
    if (!response.ok) throw new Error("Brief unavailable");
    text.textContent = await response.text();
  } catch {
    if (!request.signal.aborted) text.textContent = "The brief could not be loaded. Try opening the original brief.";
  } finally {
    text.removeAttribute("aria-busy");
  }
}

briefDialog?.addEventListener("close", () => currentBriefRequest?.abort());
briefGrid?.addEventListener("click", event => {
  const button = event.target.closest("[data-brief]");
  if (button) openBrief(briefs.find(brief => brief.id === button.dataset.brief));
});

function resetBriefPage() {
  visibleBriefs = briefPageSize;
  renderBriefs();
}

archiveSearch?.addEventListener("input", resetBriefPage);
briefFilter?.addEventListener("change", resetBriefPage);
moreBriefs?.addEventListener("click", () => {
  const previousCount = visibleBriefs;
  visibleBriefs += briefPageSize;
  renderBriefs();
  briefGrid.children[previousCount]?.querySelector("button").focus();
});

loadBriefsData().then(loadedBriefs => {
  setBriefs(loadedBriefs);
  renderBriefs();
  if (textsOnly) return [new Set(), null];
  return Promise.all([audioFiles, generatedBriefAudio]);
}).then(([archivedAudio, generatedAudio]) => {
  const written = new Map(briefs.map(brief => [brief.id, brief]));
  for (const [id, entry] of Object.entries(generatedAudio ?? {})) {
    const brief = written.get(id);
    const file = entry?.file;
    const date = entry?.date ?? brief?.date;
    if (typeof file === "string" && /^audio\/[\w-]+\.mp3$/.test(file) && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      recordingPaths.set(id, file);
      if (entry.provider === "ElevenLabs") elevenLabsRecordings.add(id);
      audioEntries.set(id, { ...entry, date, type: entry.type ?? brief?.type, title: entry.title ?? brief?.title, written: brief?.file });
    }
  }
  for (const brief of briefs) {
    if (!recordingPaths.has(brief.id) && archivedAudio.has(brief.audio)) {
      recordingPaths.set(brief.id, brief.audio);
      audioEntries.set(brief.id, { date: brief.date, type: brief.type, title: brief.title, file: brief.audio, written: brief.file });
    }
  }
  renderBriefs();
  renderAudioEditions();
});
