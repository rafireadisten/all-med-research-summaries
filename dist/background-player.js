/* AM Player v2: shared, site-wide Background Music Player. */
(() => {
  "use strict";
  const script = document.currentScript;
  if (!script || window.top !== window.self || document.querySelector("iframe.am-background-player")) return;
  const radio = new URL("prototype/radio.html?v=monthly-mix-1&mini=1", script.src);
  if (/(?:\/monthly\.html|\/monthly(?:\/|$))/.test(location.pathname)) {
    radio.searchParams.set("monthlyMix", "1");
  }
  const existing = Array.from(document.querySelectorAll("iframe[src]")).find(frame => {
    try {
      const src = new URL(frame.src, document.baseURI);
      return src.origin === radio.origin && src.pathname === radio.pathname;
    } catch { return false; }
  });
  const frame = existing || document.createElement("iframe");
  frame.classList.add("am-background-player");
  frame.title = "Background Music Player";
  frame.setAttribute("allow", "autoplay");
  const style = document.createElement("style");
  style.textContent = `
    iframe.am-background-player {
      position: fixed !important; right: max(12px, env(safe-area-inset-right)) !important;
      bottom: calc(var(--am-music-footer, 0px) + max(10px, env(safe-area-inset-bottom))) !important;
      width: min(340px, calc(100vw - 24px)) !important; height: 68px;
      max-height: max(48px, calc(100dvh - var(--am-music-footer, 0px) - 24px)) !important;
      border: 0 !important; border-radius: 6px !important;
      background: transparent !important; color-scheme: dark; z-index: 8 !important;
      display: block !important; margin: 0 !important;
    }
    .am-music-space { display:block; height:76px; pointer-events:none; }
    @media print { iframe.am-background-player, .am-music-space { display:none !important; } }
  `;
  document.head.append(style);
  const footer = document.querySelector(".bottom-nav");
  function measureFooter() {
    const height = footer && getComputedStyle(footer).position === "fixed"
      ? Math.ceil(footer.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty("--am-music-footer", height + "px");
  }
  function requestSize() {
    frame.contentWindow?.postMessage({type:"allmed-radio-request-size"}, radio.origin);
  }
  addEventListener("message", event => {
    if (event.origin !== radio.origin || event.source !== frame.contentWindow ||
        event.data?.type !== "allmed-radio-size" || !Number.isFinite(event.data.height)) return;
    frame.style.height = Math.max(48, Math.min(600, Math.ceil(event.data.height))) + "px";
  });
  frame.addEventListener("load", requestSize);
  if (!existing) {
    frame.src = radio.href;
    document.body.append(frame);
  } else {
    // Keep the existing DOM node and its media context; do not recreate or move it.
    requestSize();
  }
  const spacer = document.createElement("div");
  spacer.className = "am-music-space";
  spacer.setAttribute("aria-hidden", "true");
  document.body.append(spacer);
  measureFooter();
  addEventListener("resize", measureFooter);
  if (footer && typeof ResizeObserver === "function") new ResizeObserver(measureFooter).observe(footer);
})();
