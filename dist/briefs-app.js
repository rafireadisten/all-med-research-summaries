const briefs = (window.BRIEFS ?? []).slice().sort((a, b) => b.date.localeCompare(a.date));
const briefSearchIndex = new Map(briefs.map(brief => [
  brief.id,
  searchText(JSON.stringify(brief) + " " + formatDate(brief.date)),
]));
const briefFilter = document.querySelector("#brief-type");
const briefGrid = document.querySelector("#brief-grid");
const moreBriefs = document.querySelector("#more-briefs");
const briefDialog = document.querySelector("#brief-dialog");
const briefContent = document.querySelector("#brief-dialog-content");
const recordingPaths = new Map();
const elevenLabsRecordings = new Set();
const briefPageSize = 6;
let visibleBriefs = briefPageSize;
let currentBriefRequest;

addFilterOptions(briefFilter, briefs.map(brief => brief.type));
linkDialog(briefDialog);

function briefCard(brief) {
  const audio = recordingPaths.get(brief.id);
  return `<article class="card brief-card">
    <div class="card-meta"><time datetime="${escapeHtml(brief.date)}">${formatDate(brief.date)}</time>
      <span>${escapeHtml(brief.type)}</span></div>
    <h3>${escapeHtml(brief.title)}</h3>
    <p>${escapeHtml(brief.summary)}</p>
    <div class="card-footer">
      <button class="card-action" type="button" data-brief="${escapeHtml(brief.id)}">Read brief</button>
      ${audio ? `<a href="${escapeHtml(audio)}" download>Download MP3</a>` : ""}
    </div>
  </article>`;
}

function renderBriefs() {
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

function renderAudioEditions() {
  const available = briefs.filter(brief => recordingPaths.has(brief.id));
  document.querySelector("#audio-editions").innerHTML = available.map(brief => `
    <article class="audio-entry">
      <time datetime="${escapeHtml(brief.date)}">${formatDate(brief.date)}</time>
      <h3>${escapeHtml(brief.title)}</h3>
      ${elevenLabsRecordings.has(brief.id) ? '<p>AI narration · ElevenLabs</p>' : ''}
      ${audioControls(recordingPaths.get(brief.id), brief.title)}
      <a href="${escapeHtml(brief.file)}" target="_blank" rel="noopener">Read matching brief and references</a>
    </article>`).join("");
  document.querySelector("#audio-empty").hidden = available.length > 0;
}

async function openBrief(brief) {
  const request = new AbortController();
  currentBriefRequest = request;
  const address = escapeHtml(brief.file);
  const audio = recordingPaths.get(brief.id);
  briefContent.innerHTML = `<article class="dialog-body brief-dialog-body">
    <p class="card-meta"><time datetime="${escapeHtml(brief.date)}">${formatDate(brief.date)}</time>
      <span>${escapeHtml(brief.type)}</span></p>
    <h2 id="brief-dialog-title">${escapeHtml(brief.title)}</h2>
    ${audio ? audioControls(audio, brief.title) : ""}
    ${elevenLabsRecordings.has(brief.id) ? '<p>AI narration generated with ElevenLabs. Consult the written brief for references and review disclosures.</p>' : ''}
    <pre class="brief-full-text" aria-busy="true">Loading brief…</pre>
    <a class="source-link" href="${address}" target="_blank" rel="noopener">Open original brief</a>
  </article>`;
  const text = briefContent.querySelector(".brief-full-text");
  briefDialog.showModal();
  briefContent.scrollTop = 0;
  try {
    const response = await fetch(brief.file, { signal: request.signal });
    if (!response.ok) throw new Error("Brief unavailable");
    text.textContent = await response.text();
  } catch {
    if (!request.signal.aborted) text.textContent = "The brief could not be loaded. Try opening the original brief.";
  } finally {
    text.removeAttribute("aria-busy");
  }
}

briefDialog.addEventListener("close", () => currentBriefRequest?.abort());
briefGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-brief]");
  if (button) openBrief(briefs.find(brief => brief.id === button.dataset.brief));
});

function resetBriefPage() {
  visibleBriefs = briefPageSize;
  renderBriefs();
}

archiveSearch.addEventListener("input", resetBriefPage);
briefFilter.addEventListener("change", resetBriefPage);
moreBriefs.addEventListener("click", () => {
  const previousCount = visibleBriefs;
  visibleBriefs += briefPageSize;
  renderBriefs();
  briefGrid.children[previousCount]?.querySelector("button").focus();
});

renderBriefs();
Promise.all([audioFiles, generatedBriefAudio]).then(([archivedAudio, generatedAudio]) => {
  for (const brief of briefs) {
    const file = generatedAudio?.[brief.id]?.file;
    if (typeof file === "string" && /^audio\/[\w-]+\.mp3$/.test(file)) {
      recordingPaths.set(brief.id, file);
      elevenLabsRecordings.add(brief.id);
    } else if (archivedAudio.has(brief.audio)) {
      recordingPaths.set(brief.id, brief.audio);
    }
  }
  renderBriefs();
  renderAudioEditions();
});
