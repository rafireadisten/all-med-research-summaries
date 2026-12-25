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


/* Shared font controls for embedded text reviews. */
(() => {
  const key = "am-reader-font-size";
  const clamp = n => Math.max(12, Math.min(32, Math.round(Number(n) || 16)));
  let size = 16;
  try { size = clamp(localStorage.getItem(key)); } catch {}
  const controls = new Map();
  let sequence = 0;
  function apply(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body || !doc.body.querySelector("pre")) return;
      const root = doc.documentElement;
      root.style.setProperty("font-size", size + "px", "important");
      doc.body.style.setProperty("font-size", size + "px", "important");
      doc.body.querySelectorAll("pre").forEach(pre => {
        pre.style.setProperty("font-size", "inherit", "important");
        pre.style.whiteSpace = "pre-wrap";
        pre.style.overflowWrap = "anywhere";
        pre.style.maxWidth = "100%";
      });
    } catch { /* Cross-origin frames cannot be styled. */ }
  }
  function change(value) {
    size = clamp(value);
    try { localStorage.setItem(key, String(size)); } catch {}
    for (const [frame, control] of controls) {
      control.range.value = String(size);
      control.output.textContent = size + " px";
      apply(frame);
    }
  }
  function mount(frame) {
    if (controls.has(frame)) return;
    const title = frame.title || "";
    const src = frame.getAttribute("src") || "";
    if (!frame.matches("#brief-reader-frame, [data-review-reader]") &&
        !/brief|review|written|reading/i.test(title) &&
        !/\.txt(?:[?#]|$)/i.test(src)) return;
    const wrapper = document.createElement("div");
    wrapper.className = "am-reader-font";
    wrapper.style.cssText = "margin:0.5rem 0;color:inherit;font:inherit";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.textContent = "Font adjustment";
    toggle.style.cssText = "background:none;border:0;color:inherit;text-decoration:underline;padding:0.4rem 0;font:inherit;cursor:pointer";
    const panel = document.createElement("div");
    panel.id = "am-font-panel-" + (++sequence);
    panel.hidden = true;
    panel.style.cssText = "margin:0.5rem 0;padding:0.75rem;border:1px solid currentColor";
    toggle.setAttribute("aria-controls", panel.id);
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute("aria-expanded", String(!panel.hidden));
    });
    const label = document.createElement("label");
    label.textContent = "Font size ";
    const range = document.createElement("input");
    range.type = "range"; range.min = "12"; range.max = "32"; range.step = "1";
    range.value = String(size);
    range.style.cssText = "width:min(100%, 16rem);vertical-align:middle";
    const output = document.createElement("output");
    output.textContent = size + " px";
    output.setAttribute("aria-live", "polite");
    label.append(range, " ", output);
    range.addEventListener("input", () => change(range.value));
    const buttons = document.createElement("div");
    buttons.style.cssText = "display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.5rem";
    for (const [name, accessible, action] of [
      ["A−", "Decrease font size", () => change(size - 1)],
      ["A+", "Increase font size", () => change(size + 1)],
      ["Reset", "Reset font size", () => change(16)]
    ]) {
      const button = document.createElement("button");
      button.type = "button"; button.textContent = name;
      button.setAttribute("aria-label", accessible);
      button.style.cssText = "font:inherit;color:inherit;background:transparent;border:1px solid currentColor;padding:0.35rem 0.7rem;cursor:pointer";
      button.addEventListener("click", action);
      buttons.append(button);
    }
    panel.append(label, buttons);
    wrapper.append(toggle, panel);
    frame.before(wrapper);
    const onLoad = () => apply(frame);
    controls.set(frame, {range, output, wrapper, onLoad});
    frame.addEventListener("load", onLoad);
    apply(frame);
  }
  function scan() {
    for (const [frame, control] of controls) {
      if (!frame.isConnected) {
        frame.removeEventListener("load", control.onLoad);
        control.wrapper.remove();
        controls.delete(frame);
      }
    }
    document.querySelectorAll("iframe").forEach(mount);
  }
  scan();
  new MutationObserver(scan).observe(document.body, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ["src", "title", "data-review-reader"]
  });
})();
