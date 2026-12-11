const studies = (window.STUDIES ?? []).map(study => {
  const [general, sub] = window.SPECIALTY_TAGS?.[study.id] ?? [];
  return { ...study, generalSpecialty: study.generalSpecialty ?? general ?? study.category,
    subspecialty: study.subspecialty ?? sub ?? "Unclassified" };
});
const studySearchIndex = new Map(studies.map(study => [
  study.id,
  searchText(JSON.stringify(study) + " " + formatDate(study.date)),
]));
const publicationFilters = document.querySelector("#publication-filters");
const categoryFilter = document.querySelector("#category-filter");
const subspecialtyFilter = document.querySelector("#subspecialty-filter");
const settingFilter = document.querySelector("#setting-filter");
const typeFilter = document.querySelector("#type-filter");
const studyGrid = document.querySelector("#study-grid");
const morePublications = document.querySelector("#more-publications");
const studyDialog = document.querySelector("#study-dialog");
const studyContent = document.querySelector("#dialog-content");
const studyPageSize = 6;
let publicationAudio = new Set();
let visiblePublications = studyPageSize;

function studyType(type) {
  if (/guideline|guidance/i.test(type)) return "Guideline";
  if (/meta-analysis|systematic review/i.test(type)) return "Review / meta-analysis";
  if (/\brandomi[sz]ed\b/i.test(type) && !/non[- ]randomi[sz]ed/i.test(type)) return "Randomized";
  return "Other";
}

addFilterOptions(categoryFilter, studies.map(study => study.generalSpecialty));

function refreshSubspecialties() {
  const selection = subspecialtyFilter.value;
  const relevant = studies.filter(study => !categoryFilter.value || study.generalSpecialty === categoryFilter.value);
  subspecialtyFilter.replaceChildren(new Option("All subspecialties", ""));
  addFilterOptions(subspecialtyFilter, relevant.map(study => study.subspecialty));
  if (Array.from(subspecialtyFilter.options).some(option => option.value === selection)) {
    subspecialtyFilter.value = selection;
  }
}

refreshSubspecialties();
categoryFilter.addEventListener("change", refreshSubspecialties);

function articleSpecialty(study) {
  return `<p class="article-specialty">${escapeHtml(study.generalSpecialty)} › ${escapeHtml(study.subspecialty)}</p>`;
}
addFilterOptions(settingFilter, studies.map(study => study.setting));
addFilterOptions(typeFilter, studies.map(study => studyType(study.type)));
linkDialog(studyDialog);

function articleAudioPath(study) {
  const path = "audio/articles/" + study.id + ".mp3";
  return study.audio !== false && publicationAudio.has(path) ? path : null;
}

function publicationCard(study) {
  const audio = articleAudioPath(study);
  const pico = study.pico;
  return `<article class="card study-card">
    <div class="card-meta"><span class="${study.status === "Practice-changing" ? "highlight" : ""}">${escapeHtml(study.status)}</span>
      <time datetime="${escapeHtml(study.date)}">${formatDate(study.date)}</time></div>
    <h3>${escapeHtml(study.title)}</h3>
    ${articleSpecialty(study)}
    <p>${escapeHtml(study.bottomLine)}</p>
    ${pico ? `<p class="pico-preview"><strong>PICO-T</strong> · ${escapeHtml(pico.population)} · ${escapeHtml(pico.intervention)} vs ${escapeHtml(pico.control)}</p>` : ""}
    <div class="card-footer">
      <button class="card-action" type="button" data-study="${escapeHtml(study.id)}">Read review</button>
      ${audio ? `<a href="${escapeHtml(audio)}" download>Download MP3</a>` : ""}
    </div>
  </article>`;
}

function renderPublications() {
  const words = searchWords();
  const found = studies.filter(study => (
    (!categoryFilter.value || study.generalSpecialty === categoryFilter.value)
    && (!subspecialtyFilter.value || study.subspecialty === subspecialtyFilter.value)
    && (!settingFilter.value || study.setting === settingFilter.value)
    && (!typeFilter.value || studyType(study.type) === typeFilter.value)
    && words.every(word => studySearchIndex.get(study.id).includes(word))
  ));
  updateCount("#result-count", found.length, "publication");
  studyGrid.innerHTML = found.slice(0, visiblePublications).map(publicationCard).join("");
  document.querySelector("#empty").hidden = found.length > 0;
  morePublications.hidden = found.length <= visiblePublications;
}

function picoBox(study) {
  const pico = study.pico;
  if (!pico) return `<div class="pico-box"><strong>Evidence type</strong><p>${escapeHtml(study.evidenceType)}</p></div>`;
  return `<div class="pico-box"><strong>PICO-T</strong><dl>
    <dt>Population</dt><dd>${escapeHtml(pico.population)}</dd>
    <dt>Intervention</dt><dd>${escapeHtml(pico.intervention)}</dd>
    <dt>Comparator</dt><dd>${escapeHtml(pico.control)}</dd>
    <dt>Outcomes</dt><dd>${escapeHtml(pico.outcomes)}</dd>
    <dt>Trial type</dt><dd>${escapeHtml(pico.trialType)}</dd>
  </dl></div>`;
}

function scoreBox(study) {
  if (typeof study.clinicalScore !== "number") return "";
  return `<div class="score-box"><strong>Evidence ranking</strong>
    <span><b>Clinical influence</b> · ${study.clinicalScore.toFixed(1)}/10 · ${escapeHtml(study.clinicalRationale)}</span>
    <span><b>Citations</b> · ${escapeHtml(study.citationCount)} (${escapeHtml(study.citationSource)}, as of ${escapeHtml(study.citationAsOf)})</span>
    <span><b>Citation score</b> · ${study.citationScore.toFixed(1)}/10, age-normalized</span>
    <span><b>Overall rank</b> · ${study.overallScore.toFixed(1)}/10 (75% clinical influence, 25% citation score)</span>
  </div>`;
}

function openStudy(study) {
  const audio = articleAudioPath(study);
  const correctionLink = study.correctionUrl
    ? `<a class="source-link" href="${escapeHtml(study.correctionUrl)}" target="_blank" rel="noopener">Official correction</a>` : "";
  studyContent.innerHTML = `<article class="dialog-body">
    <p class="card-meta"><span>${escapeHtml(study.status)}</span>
      <span>${escapeHtml(study.journal)}</span>
      <time datetime="${escapeHtml(study.date)}">${formatDate(study.date)}</time></p>
    <h2 id="dialog-title">${escapeHtml(study.title)}</h2>
    ${articleSpecialty(study)}
    <p>${escapeHtml(study.bottomLine)}</p>
    ${audio ? audioControls(audio, study.title) : ""}
    ${study.verification ? `<p class="card-meta">${escapeHtml(study.verification)}</p>` : ""}
    ${study.summaryFile ? `<p><a href="${escapeHtml(study.summaryFile)}">Read or download individual summary text</a></p>` : ""}
    ${picoBox(study)}
    ${scoreBox(study)}
    <h4>What to do differently</h4><p>${escapeHtml(study.action)}</p>
    <h4>Key limitations</h4><p>${escapeHtml(study.limits)}</p>
    <div class="card-footer"><a class="source-link" href="${escapeHtml(study.url)}" target="_blank" rel="noopener">${escapeHtml(study.sourceLabel ?? "Original publication")}</a>
      ${correctionLink}</div>
  </article>`;
  studyDialog.showModal();
  studyContent.scrollTop = 0;
}

studyGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-study]");
  if (button) openStudy(studies.find(study => study.id === button.dataset.study));
});

function resetStudyPage() {
  visiblePublications = studyPageSize;
  renderPublications();
}

archiveSearch.addEventListener("input", resetStudyPage);
publicationFilters.addEventListener("submit", event => event.preventDefault());
publicationFilters.addEventListener("change", resetStudyPage);
publicationFilters.addEventListener("reset", () => requestAnimationFrame(() => {
  refreshSubspecialties();
  resetStudyPage();
}));
morePublications.addEventListener("click", () => {
  const previousCount = visiblePublications;
  visiblePublications += studyPageSize;
  renderPublications();
  studyGrid.children[previousCount]?.querySelector("button").focus();
});

renderPublications();
audioFiles.then(files => {
  publicationAudio = files;
  renderPublications();
});
