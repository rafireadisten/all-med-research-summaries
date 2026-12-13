(() => {
  const trackContainer = document.querySelector("#tracks");
  const radioFrame = document.querySelector("#player");
  if (!trackContainer || !radioFrame) return;

  const style = document.createElement("style");
  style.textContent = `
    .music-category-bar{display:flex;gap:.5rem;margin:1.25rem 0 .5rem;overflow-x:auto;scrollbar-width:thin}
    .music-category-button{flex:0 0 auto;min-height:2.5rem;padding:.45rem .8rem;border:1px solid var(--line);background:var(--elevated);color:var(--muted);font-weight:700}
    .music-category-button[aria-selected="true"]{border-color:var(--accent);color:var(--text);background:var(--surface)}
    .community-music-share{margin:1rem 0;padding:1rem;border-left:3px solid var(--accent);background:var(--surface)}
    .community-music-share p{margin:.35rem 0;color:var(--muted)}
    .music-upload-panel{margin:1.25rem 0;padding:1rem;background:var(--surface)}
    .music-upload-panel form{display:grid;grid-template-columns:minmax(0,1fr) minmax(10rem,.35fr) auto;align-items:end;gap:.75rem;margin-top:.75rem}
    .music-upload-panel input[type="file"]{width:100%;min-height:2.625rem;padding:.25rem;border:1px solid var(--line);background:var(--background);color:var(--text)}
    .music-upload-panel input[type="file"]::file-selector-button{min-height:2.1rem;margin-right:.65rem;border:0;background:var(--elevated);color:var(--text);font:inherit;font-weight:700}
    .music-upload-status{margin-top:.65rem;color:var(--muted)}
    @media(max-width:42rem){.music-upload-panel form{grid-template-columns:1fr}.music-upload-panel .button{width:100%}}
  `;
  document.head.append(style);

  const main = trackContainer.closest("main");
  const introParagraph = main?.querySelector(".track-list")?.previousElementSibling;

  const categoryBar = document.createElement("div");
  categoryBar.className = "music-category-bar";
  categoryBar.setAttribute("role", "tablist");
  categoryBar.setAttribute("aria-label", "Music playlist categories");

  const communityCallout = document.createElement("aside");
  communityCallout.className = "community-music-share";
  communityCallout.setAttribute("aria-label", "Community file sharing announcement");
  communityCallout.innerHTML = `
    <strong>Community file sharing</strong>
    <p>Upload public-domain, licensed, or permission-cleared recordings through GitHub. GitHub community submissions should include the track file and source/credit details for review.</p>
    <a class="join-link" href="https://github.com/rafireadisten/all-med-research-summaries/upload/main/dist/prototype/community" target="_blank" rel="noopener">Open GitHub community upload</a>
  `;

  const uploadPanel = document.createElement("section");
  uploadPanel.className = "music-upload-panel";
  uploadPanel.setAttribute("aria-labelledby", "music-upload-title");
  uploadPanel.innerHTML = `
    <h2 id="music-upload-title">Add music to this session</h2>
    <p>Uploaded files play directly in this browser session and are not written to this static site.</p>
    <form>
      <label class="field" for="prototype-music-files"><span>Music files</span><input id="prototype-music-files" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" multiple required></label>
      <label class="field" for="prototype-music-category"><span>Playlist category</span><select id="prototype-music-category"><option value="Uploaded">Uploaded</option><option value="Community">Community</option><option value="Meditation">Meditation</option><option value="Classical">Classical</option><option value="Jazz">Jazz</option><option value="Winter Holiday Jazz">Winter Holiday Jazz</option></select></label>
      <button class="button button-primary" type="submit">Add to player</button>
    </form>
    <p class="music-upload-status" role="status" aria-live="polite"></p>
  `;

  trackContainer.parentElement.insertBefore(communityCallout, trackContainer);
  trackContainer.parentElement.insertBefore(categoryBar, trackContainer);
  trackContainer.parentElement.insertBefore(uploadPanel, trackContainer.nextSibling);

  const categoryNames = () => {
    const names = new Set(["All"]);
    trackContainer.querySelectorAll("h2").forEach(heading => names.add(heading.textContent.trim()));
    names.add("Uploaded");
    names.add("Community");
    return Array.from(names);
  };

  let activeCategory = "All";

  function applyCategory(category) {
    activeCategory = category;
    radioFrame.contentWindow?.postMessage({type:"allmed-music-genre",genre:category},location.origin);
    categoryBar.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-selected", String(button.dataset.category === category));
      button.tabIndex = button.dataset.category === category ? 0 : -1;
    });

    let visibleGroup = null;
    trackContainer.querySelectorAll(":scope > *").forEach(element => {
      if (element.matches("h2")) {
        visibleGroup = element.textContent.trim();
        element.hidden = category !== "All" && visibleGroup !== category;
      } else {
        element.hidden = category !== "All" && visibleGroup !== category;
      }
    });
  }

  function renderCategories() {
    categoryBar.innerHTML = categoryNames().map(category => `
      <button type="button" role="tab" class="music-category-button" data-category="${category.replace(/"/g, "&quot;")}" aria-selected="false">${category}</button>
    `).join("");
    applyCategory(activeCategory);
  }

  categoryBar.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (button) applyCategory(button.dataset.category);
  });

  renderCategories();
  radioFrame.addEventListener('load',()=>radioFrame.contentWindow?.postMessage({type:'allmed-music-genre',genre:activeCategory},location.origin));

  uploadPanel.querySelector("form").addEventListener("submit", event => {
    event.preventEvent?.();
    event.preventDefault();
    const fileInput = uploadPanel.querySelector("input[type='file']");
    const categorySelect = uploadPanel.querySelector("select");
    const status = uploadPanel.querySelector(".music-upload-status");
    const files = Array.from(fileInput.files ?? []);
    if (!files.length) return;

    let count = 0;
    for (const file of files) {
      if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|flac)$/i.test(file.name)) continue;
      const url = URL.createObjectURL(file);
      const title = file.name.replace(/\.[^.]+$/, "");
      const category = categorySelect.value;

      let heading = Array.from(trackContainer.querySelectorAll("h2")).find(item => item.textContent.trim() === category);
      if (!heading) {
        heading = document.createElement("h2");
        heading.textContent = category;
        trackContainer.append(heading);
      }
      const button = document.createElement("button");
      button.type = "button";
      button.style.textAlign = "left";
      button.innerHTML = `<strong>${title.replace(/[&<>]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character])}</strong><small>Uploaded for this browser session · ${file.size < 1048576 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1048576).toFixed(1)} MB`}</small>`;
      const trackIndex = document.querySelectorAll(".track-list button").length;
      button.addEventListener("click", () => {
        radioFrame.contentWindow.postMessage({ type: "allmed-music-uploaded-select", track: { title, group: category, style: "Uploaded recording", file: url } }, location.origin);
      });
      trackContainer.append(button);

      radioFrame.contentWindow.postMessage({ type: "allmed-music-uploaded-add", track: { title, group: category, style: "Uploaded recording", file: url } }, location.origin);
      count += 1;
    }

    if (count) {
      activeCategory = categorySelect.value;
      renderCategories();
      applyCategory(activeCategory);
      status.textContent = `${count} ${count === 1 ? "track" : "tracks"} added to this browser session.`;
    } else {
      status.textContent = "No supported audio files were added.";
    }
    uploadPanel.querySelector("form").reset();
  });
})();
