const archiveSearch = document.querySelector("#archive-search");
const isLocalPreview = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
const githubMainBase = "https://raw.githubusercontent.com/rafireadisten/all-med-research-summaries/main/dist/";

function resolveContentUrl(path) {
  if (!path || !isLocalPreview || /^[a-z]+:/i.test(path)) return path;
  return githubMainBase + String(path).replace(/^\/+/, "");
}

function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return String(value ?? "").replace(/[&<>"]/g, character => entities[character]);
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

function formatDate(date) {
  return dateFormatter.format(new Date(date + "T12:00:00Z"));
}

function searchText(value) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{Diacritic}/gu, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ").trim();
}

function searchWords() {
  return searchText(archiveSearch.value).split(" ").filter(Boolean);
}

function updateCount(selector, count, noun) {
  const label = count + " " + noun + (count === 1 ? "" : "s");
  const sectionCount = document.querySelector(selector);
  sectionCount.textContent = label;
  sectionCount.dataset.count = count;
  document.querySelector("#search-" + noun + "-count").textContent = label;
  document.querySelector("#search-results").hidden = !archiveSearch.value.trim();
}

function addFilterOptions(select, values) {
  const options = Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  select.append(...options.map(value => new Option(value, value)));
}

function linkDialog(dialog) {
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    dialog.querySelectorAll("audio").forEach(audio => audio.pause());
  });
}

async function readJson(path) {
  try {
    const response = await fetch(resolveContentUrl(path), { cache: "no-cache" });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

const audioCatalog = readJson("audio/available.json");
const audioFiles = audioCatalog.then(catalog => new Set(catalog?.files ?? []));
const generatedBriefAudio = audioCatalog.then(catalog => {
  return catalog?.generatedBriefIndex ? readJson("audio/index.json") : null;
});

function audioControls(path, label) {
  const resolvedPath = resolveContentUrl(path);
  return `<div class="audio-controls">
    <audio controls preload="none" src="${escapeHtml(resolvedPath)}" aria-label="${escapeHtml(label)}"></audio>
    <a href="${escapeHtml(resolvedPath)}" download>Download MP3</a>
  </div>`;
}

document.querySelector("#search-form")?.addEventListener("submit", event => {
  event.preventDefault();
  const briefsFound = Number(document.querySelector("#brief-count").dataset.count);
  const publicationsFound = Number(document.querySelector("#result-count")?.dataset.count);
  const showPublications = !briefsFound && publicationsFound;
  window.location.hash = showPublications ? "#evidence" : "#briefs";
  document.querySelector(showPublications ? "#publication-title" : "#brief-archive-title")
    .focus({ preventScroll: true });
});

document.querySelector("#clear-search")?.addEventListener("click", () => {
  archiveSearch.value = "";
  archiveSearch.dispatchEvent(new Event("input"));
  archiveSearch.focus();
});

const navLinks = Array.from(document.querySelectorAll('.bottom-nav a[href^="#"]'));
const navSections = navLinks.map(link => document.querySelector(link.hash));

function highlightNavigation() {
  const active = navSections.findLastIndex(section => section.getBoundingClientRect().top <= 110);
  navLinks.forEach((link, index) => {
    if (index === Math.max(0, active)) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

let navigationFrame = 0;
function queueNavigationUpdate() {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => {
    highlightNavigation();
    navigationFrame = 0;
  });
}

window.addEventListener("scroll", queueNavigationUpdate, { passive: true });
window.addEventListener("resize", queueNavigationUpdate);
document.querySelector('.bottom-nav a[href="#site-search"]')?.addEventListener("click", () => {
  archiveSearch.focus({ preventScroll: true });
});
highlightNavigation();

const menuButton = document.querySelector('.site-header button[aria-controls="site-menu"]');
const siteMenu = document.querySelector("#site-menu");
if (menuButton && siteMenu) {
  menuButton.addEventListener("click", () => {
    siteMenu.showModal();
    menuButton.setAttribute("aria-expanded", "true");
  });
  siteMenu.addEventListener("click", event => {
    const target = event.target;
    if (target.closest(".dialog-close, nav a")) {
      siteMenu.close();
    } else if (target === siteMenu) {
      const bounds = siteMenu.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX >= bounds.right ||
          event.clientY < bounds.top || event.clientY >= bounds.bottom) siteMenu.close();
    }
  });
  siteMenu.addEventListener("close", () => {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.focus({ preventScroll: true });
  });
}

for (const nav of document.querySelectorAll('nav[aria-label="All Medicine menu"], nav[aria-label="Site navigation"]')) {
  const links = Array.from(nav.querySelectorAll("a"));
  let previous = links.find(link => link.textContent.trim() === "Audio");
  for (const [label, path] of [["Playlists", "playlists.html"], ["Backup", "backup.html"]]) {
    let anchor = links.find(link => link.textContent.trim() === label);
    if (!anchor) {
      anchor = document.createElement("a");
      anchor.href = new URL(path, document.currentScript.src).href;
      anchor.textContent = label;
      if (previous) previous.after(anchor);
      else nav.append(anchor);
    }
    previous = anchor;
  }
}
