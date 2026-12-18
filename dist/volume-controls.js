/* Shared independent media volume controls. Keep the native playback pipeline. */
(function (global) {
  "use strict";
  const clamp = value => Math.round(Math.max(0, Math.min(1, value)) * 100) / 100;
  function read(key) { try { return global.localStorage.getItem(key); } catch { return null; } }
  function write(key, value) { try { global.localStorage.setItem(key, String(value)); } catch {} }
  function supportsVolume(media) {
    try {
      const previous = media.volume;
      const probe = previous === 0.5 ? 0.25 : 0.5;
      media.volume = probe;
      const supported = Math.abs(media.volume - probe) < 0.001;
      media.volume = previous;
      return supported;
    } catch { return false; }
  }
  function bind(media, ui, options) {
    const {key, label, initial = 1} = options;
    const raw = read(key);
    let level = raw !== null && raw.trim() !== "" && Number.isFinite(Number(raw)) ? clamp(Number(raw)) : initial;
    const old = read(key + "-last");
    let last = old !== null && Number(old) > 0 && Number.isFinite(Number(old)) ? clamp(Number(old)) : (level || initial || 1);
    let supported = options.supported ?? supportsVolume(global.document.createElement("audio"));
    function persist() {
      write(key, level); write(key + "-last", last); write(key + "-muted", media.muted);
    }
    function render() {
      const silent = media.muted || (supported && media.volume === 0);
      ui.range.value = supported ? String(media.volume) : String(level);
      ui.range.disabled = ui.down.disabled = ui.up.disabled = !supported;
      if (supported) {
        ui.down.disabled = media.volume <= 0;
        ui.up.disabled = media.volume >= 1;
      }
      ui.range.setAttribute("aria-valuetext", supported ? Math.round(media.volume * 100) + "%" : "Device volume");
      ui.output.textContent = silent ? "Muted" : supported ? Math.round(media.volume * 100) + "%" : "Device";
      ui.mute.textContent = silent ? "Unmute" : "Mute";
      ui.mute.setAttribute("aria-label", (silent ? "Unmute " : "Mute ") + label);
      ui.mute.setAttribute("aria-pressed", String(silent));
      ui.hint.hidden = supported;
      ui.hint.textContent = supported ? "" : "Use device volume buttons; independent level adjustment is unavailable in this browser.";
    }
    function apply() {
      if (supported) {
        try {
          media.volume = level;
          if (Math.abs(media.volume - level) > 0.001) supported = false;
        } catch { supported = false; }
      }
      render(); persist();
    }
    function set(value) {
      if (!supported || !Number.isFinite(value)) return;
      level = clamp(value);
      if (level > 0) last = level;
      media.muted = false;
      apply();
    }
    media.muted = read(key + "-muted") === "true";
    apply();
    ui.range.addEventListener("input", () => set(Number(ui.range.value)));
    ui.down.addEventListener("click", () => set(media.volume - 0.05));
    ui.up.addEventListener("click", () => set(media.volume + 0.05));
    ui.mute.addEventListener("click", () => {
      if (media.muted || (supported && media.volume === 0)) {
        media.muted = false;
        if (supported && level === 0) level = last || initial || 1;
      } else media.muted = true;
      apply();
    });
    media.addEventListener("volumechange", () => {
      if (supported) {
        level = clamp(media.volume);
        if (level > 0) last = level;
      }
      render(); persist();
    });
    return {set, render};
  }
  function mountNarration() {
    const doc = global.document, bound = new WeakSet();
    const style = doc.createElement("style");
    style.textContent = ".am-narration-volume{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;width:min(100%,28rem);font:inherit;font-size:12px;color:var(--muted,#adb7b4);margin:4px 0 8px}.am-narration-volume button{min-height:36px;min-width:36px;padding:4px 8px;background:var(--elevated,#202424);color:var(--text,#f5f6f3);border:1px solid transparent;border-radius:4px;cursor:pointer}.am-narration-volume button:disabled{opacity:.45;cursor:default}.am-narration-volume input{accent-color:var(--accent,#a7e3ce);flex:1;min-width:55px;min-height:36px;margin:0}.am-narration-volume output{min-width:42px;text-align:right;font-variant-numeric:tabular-nums}.am-narration-volume small{flex-basis:100%}.am-narration-volume :focus-visible{outline:2px solid var(--accent,#a7e3ce);outline-offset:2px}audio[hidden]+.am-narration-volume,.am-narration-volume [hidden]{display:none!important}@media(pointer:coarse){.am-narration-volume button,.am-narration-volume input{min-height:44px}.am-narration-volume button{min-width:44px}}";
    doc.head.append(style);
    const supported = supportsVolume(doc.createElement("audio"));
    function attach(audio) {
      if (bound.has(audio)) return;
      bound.add(audio);
      const row = doc.createElement("div");
      row.className = "am-narration-volume";
      row.setAttribute("role","group");
      row.setAttribute("aria-label","Narration volume");
      row.innerHTML = '<span>Narration</span><button type="button" data-mute>Mute</button><button type="button" data-down aria-label="Decrease narration volume by five percent">−</button><input type="range" min="0" max="1" step="0.01" aria-label="Narration volume"><button type="button" data-up aria-label="Increase narration volume by five percent">+</button><output></output><small hidden></small>';
      audio.after(row);
      bind(audio,{range:row.querySelector("input"),down:row.querySelector("[data-down]"),up:row.querySelector("[data-up]"),mute:row.querySelector("[data-mute]"),output:row.querySelector("output"),hint:row.querySelector("small")},{key:"allmed-narration-volume",label:"narration",initial:1,supported});
    }
    function scan(node) {
      if (node.nodeType !== 1) return;
      if (node.matches("audio[controls]")) attach(node);
      node.querySelectorAll("audio[controls]").forEach(attach);
    }
    doc.querySelectorAll("audio[controls]").forEach(attach);
    new global.MutationObserver(records => records.forEach(record => {
      if (record.type === "attributes") scan(record.target);
      else record.addedNodes.forEach(scan);
    })).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:["controls"]});
  }
  global.AMVolume = {bind, supportsVolume, mountNarration};
})(window);
