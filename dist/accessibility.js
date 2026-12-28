/* All Medicine accessibility preferences. No external dependencies. */
(() => {
  if (window.__amAccessibilityMounted) return;
  window.__amAccessibilityMounted = true;
  const key = "am-accessibility-v1";
  const defaults = { page: 100, reader: 16, spacing: false, underline: false, motion: false, contrast: false, pointillism: true, narrator: false };
  const clamp = (n, min, max, fallback) => Number.isFinite(Number(n)) && n !== null && n !== "" ? Math.max(min, Math.min(max, Math.round(Number(n)))) : fallback;
  function normalize(p = {}) {
    return { page: clamp(p.page, 100, 200, 100), reader: clamp(p.reader, 12, 32, 16),
      spacing: p.spacing === true, underline: p.underline === true, motion: p.motion === true, contrast: p.contrast === true, pointillism: p.pointillism !== false, narrator: p.narrator === true };
  }
  let prefs = {...defaults};
  try {
    const saved = localStorage.getItem(key);
    prefs = normalize(saved ? JSON.parse(saved) : {reader: localStorage.getItem("am-reader-font-size") ?? localStorage.getItem("allmed-reader-font")});
  } catch {}
  const root = document.documentElement;
  const originalRootSize = parseFloat(getComputedStyle(root).fontSize) || 16;
  const frames = new Map();
  const widgets = [];
  let sequence = 0;
  const make = (tag, text, parent) => { const n = document.createElement(tag); if (text) n.textContent = text; if (parent) parent.append(n); return n; };
  const css = make("style", "", document.head);
  css.textContent = [
    ".am-a11y{font-family:Arial,Helvetica,sans-serif;color:inherit;min-width:0}",
    ".am-a11y-toggle{font:inherit;font-size:.875rem;color:inherit;background:transparent;border:0;text-decoration:underline;text-underline-offset:.2em;cursor:pointer;min-height:44px;padding:.25rem .4rem}",
    ".am-a11y-panel{padding:.75rem 0;border-block:1px solid var(--line,currentColor);margin:.25rem 0 .75rem;max-width:100%;overflow-wrap:anywhere}",
    ".am-a11y-panel[hidden]{display:none!important}",
    ".am-a11y-save-close{display:block;min-height:44px;padding:.35rem 0;margin:.35rem 0 0 auto;font:inherit;font-size:.8125rem;background:transparent;border:0;color:var(--accent,currentColor);text-decoration:underline;text-underline-offset:.2em;cursor:pointer;text-align:end}",
    ".am-a11y-row{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem .75rem;margin:.5rem 0}",
    ".am-a11y-row input[type=range]{width:min(100%,16rem);min-width:0}",
    ".am-a11y-row button{font:inherit;color:inherit;background:transparent;border:1px solid currentColor;padding:.35rem .6rem;min-height:44px;cursor:pointer}",
    ".am-a11y :focus-visible{outline:2px solid currentColor;outline-offset:3px}",
    ".am-a11y-global{display:block;width:100%;max-width:100%;margin:.35rem 0 .75rem;text-align:start}",
    ".am-a11y-global>.am-a11y-toggle{color:var(--accent,currentColor);padding-inline:0}",
    "html.am-a11y-enlarged{--page-gutter:clamp(.75rem,4vw,2rem)}",
    "html.am-a11y-enlarged :is(h1,h2,h3,p,li,a,button){overflow-wrap:anywhere}",
    "html.am-a11y-enlarged .header-inner{flex-wrap:wrap}",
    "html.am-a11y-enlarged .am-a11y-row label{max-width:100%}",
    ".am-a11y-reader{margin:.4rem 0}",
    "html.am-a11y-spacing :is(main,article,.brief-dialog-body) :is(p,li,pre,td){line-height:1.85!important;letter-spacing:.035em;word-spacing:.08em}",
    "html.am-a11y-underline a{text-decoration:underline!important;text-underline-offset:.2em}",
    "html.am-a11y-motion *,html.am-a11y-motion *::before,html.am-a11y-motion *::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}",
    "html.am-a11y-contrast{--text:#fff;--muted:#eee;--accent:#bfffe8;--line:#aaa;color:#fff}",
    "html.am-a11y-contrast :is(main,article) a{color:#bfffe8}",
    "html.am-a11y-contrast :is(main,article) :is(time,small,figcaption,.card-meta){color:#eee}",
    "html.am-a11y-pointillism .artwork-banner > img{filter:blur(4px) saturate(1.28) contrast(.88) brightness(1.05)}",
    "html.am-a11y-pointillism .artwork-banner{position:relative}",
    "html.am-a11y-pointillism .artwork-banner:has(> img:not([hidden]))::after{content:'';position:absolute;inset:0 0 auto;height:clamp(13rem,30vw,29rem);pointer-events:none;background-image:radial-gradient(circle at 4px 4px,rgba(255,255,255,.85) 2.5px,transparent 4px),radial-gradient(circle at 6px 5px,rgba(0,0,0,.65) 2px,transparent 3.5px);background-size:9px 9px,13px 11px;opacity:.48;mix-blend-mode:soft-light;mask-image:linear-gradient(to right,transparent 0,#000 clamp(.75rem,2.5vw,1.75rem))}",
    ".am-a11y-art-effect-note{display:none}",
    "html.am-a11y-pointillism .artwork-banner:has(> img:not([hidden])) .am-a11y-art-effect-note{display:inline}",
    "@media print{html.am-a11y-pointillism .artwork-banner::after{display:none}}",
    ".am-a11y-global.am-a11y-fallback{width:min(72rem,calc(100% - 2rem));margin-inline:auto}"
  ].join("\n");
  function applyFrame(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc?.body?.querySelector("pre")) return;
      doc.documentElement.style.setProperty("font-size", prefs.reader + "px", "important");
      doc.body.style.setProperty("font-size", prefs.reader + "px", "important");
      for (const pre of doc.body.querySelectorAll("pre")) {
        pre.style.setProperty("font-size", "inherit", "important");
        pre.style.whiteSpace = "pre-wrap";
        pre.style.overflowWrap = "anywhere";
        pre.style.maxWidth = "100%";
        pre.style.lineHeight = prefs.spacing ? "1.85" : "1.65";
        pre.style.letterSpacing = prefs.spacing ? ".035em" : "";
        pre.style.wordSpacing = prefs.spacing ? ".08em" : "";
        pre.style.color = prefs.contrast ? "#fff" : "";
      }
    } catch {}
  }
  let narratorSync=()=>{};
  function render() {
    root.style.setProperty("font-size", originalRootSize * prefs.page / 100 + "px", "important");
    root.classList.toggle("am-a11y-enlarged", prefs.page > 100);
    for (const k of ["spacing","underline","motion","contrast","pointillism"]) root.classList.toggle("am-a11y-"+k,prefs[k]);
    for (const w of widgets) {
      if (w.range) { w.range.value = String(prefs[w.key]); w.output.textContent = prefs[w.key] + w.unit; }
      else w.input.checked = prefs[w.key];
    }
    for (const frame of frames.keys()) applyFrame(frame);
    narratorSync();
  }
  function update(patch) {
    prefs = normalize({...prefs,...patch});
    try { localStorage.setItem(key, JSON.stringify(prefs)); localStorage.setItem("am-reader-font-size", String(prefs.reader)); } catch {}
    render();
  }
  function panel(parent, label, type) {
    const wrapper = make("div","",parent); wrapper.className = "am-a11y am-a11y-"+type;
    const toggle = make("button",label,wrapper); toggle.type="button"; toggle.className="am-a11y-toggle";
    const body = make("div","",wrapper); body.className="am-a11y-panel"; body.hidden=true; body.id="am-a11y-panel-"+(++sequence);
    toggle.setAttribute("aria-controls",body.id); toggle.setAttribute("aria-expanded","false");
    toggle.addEventListener("click",()=>{body.hidden=!body.hidden;toggle.setAttribute("aria-expanded",String(!body.hidden));});
    return {wrapper, body, toggle};
  }
  function addSaveClose(disclosure) {
    const close=make("button","Save and close window",disclosure.body);
    close.type="button";close.className="am-a11y-save-close";
    close.onclick=()=>{update({});disclosure.body.hidden=true;disclosure.toggle.setAttribute("aria-expanded","false");disclosure.toggle.focus({preventScroll:true});};
  }
  function rangeControl(parent, k, label, min, max, step, unit) {
    const row=make("div","",parent); row.className="am-a11y-row";
    const l=make("label",label+" ",row);
    const range=make("input","",l); range.type="range";range.min=min;range.max=max;range.step=step;
    const output=make("output","",row); output.setAttribute("aria-live","polite");
    range.addEventListener("input",()=>update({[k]:Number(range.value)}));
    for (const [text,delta,desc] of [["A−",-step,"Decrease"],["A+",step,"Increase"]]) {
      const b=make("button",text,row);b.type="button";b.setAttribute("aria-label",desc+" "+label.toLowerCase());b.onclick=()=>update({[k]:prefs[k]+delta});
    }
    widgets.push({key:k,range,output,unit});
  }
  const global=panel(null,"Accessibility","global");
  rangeControl(global.body,"page","Page text size",100,200,10,"%");
  rangeControl(global.body,"reader","Written review font size",12,32,1," px");
  for (const [k,label] of [["spacing","Increased reading spacing"],["underline","Underline links"],["motion","Reduce interface motion"],["contrast","Enhanced text contrast"],["pointillism","Art Pointillism (soft-focus banner effect)"]]) {
    const row=make("div","",global.body);row.className="am-a11y-row";const l=make("label","",row);
    const input=make("input","",l);input.type="checkbox";l.append(" "+label);
    input.addEventListener("change",()=>update({[k]:input.checked}));widgets.push({key:k,input});
  }
  // Browser-native, user-initiated speech; never changes clinical or music audio.
  const narratorRow=make("div","",global.body);narratorRow.className="am-a11y-row";
  const narratorLabel=make("label","",narratorRow);
  const narratorInput=make("input","",narratorLabel);narratorInput.type="checkbox";narratorLabel.append(" Page Narrator");
  const narratorAvailable=typeof window.speechSynthesis!=="undefined"&&typeof window.SpeechSynthesisUtterance==="function";
  narratorInput.disabled=!narratorAvailable;widgets.push({key:"narrator",input:narratorInput});
  const narratorControls=make("div","",global.body);narratorControls.className="am-a11y-row";
  const readIntro=make("button","Read page introduction",narratorControls);readIntro.type="button";
  const stopIntro=make("button","Stop reading",narratorControls);stopIntro.type="button";
  const narratorStatus=make("p","",global.body);narratorStatus.setAttribute("role","status");
  let activeSpeech=null;
  function stopNarrator(){
    if(activeSpeech){activeSpeech=null;window.speechSynthesis.cancel();narratorStatus.textContent="Reading stopped.";}
  }
  function speakIntroduction(){
    if(!prefs.narrator||!narratorAvailable)return;
    const intro=document.querySelector(".am-page-intro");
    const title=intro?.querySelector("h1")?.textContent?.trim()||document.querySelector("main h1")?.textContent?.trim()||document.title;
    const description=document.querySelector("[data-page-description]")?.textContent?.trim()||"";
    const supertitle=intro?.querySelector(".am-page-supertitle")?.textContent?.trim()||"";
    const text=[supertitle,title,description].filter(Boolean).join(". ");
    stopNarrator();
    const utterance=new window.SpeechSynthesisUtterance(text);
    activeSpeech=utterance;utterance.lang=document.documentElement.lang||"en-US";
    utterance.onend=()=>{if(activeSpeech===utterance){activeSpeech=null;narratorStatus.textContent="Reading complete.";}};
    utterance.onerror=()=>{if(activeSpeech===utterance){activeSpeech=null;narratorStatus.textContent="Read aloud unavailable. Try again or use your device’s screen reader.";}};
    narratorStatus.textContent="Reading page introduction…";
    try{window.speechSynthesis.speak(utterance);}catch{activeSpeech=null;narratorStatus.textContent="Read aloud unavailable.";}
  }
  narratorSync=()=>{narratorControls.hidden=!prefs.narrator||!narratorAvailable;if(!prefs.narrator)stopNarrator();};
  narratorInput.onchange=()=>{update({narrator:narratorInput.checked});if(prefs.narrator)speakIntroduction();};
  readIntro.onclick=speakIntroduction;stopIntro.onclick=stopNarrator;
  if(!narratorAvailable)narratorStatus.textContent="Page Narrator is not supported by this browser.";
  addEventListener("pagehide",stopNarrator);
  const reset=make("button","Reset accessibility settings",global.body);reset.type="button";reset.className="am-a11y-toggle";reset.onclick=()=>update(defaults);
  addSaveClose(global);
  // Keep the disclosure in the introduction, never in the navigation or banner.
  // Dynamic landing pages may replace their main content after an index loads.
  function introductionAnchor() {
    const main = document.querySelector("main");
    const explicit = document.querySelector("[data-page-description]") ||
      main?.querySelector(".hero-description,.ser-intro");
    if (explicit) return explicit;
    const editorialHeader = document.querySelector("body > header:not(.site-header)");
    const title = main?.querySelector(":scope > h1,:scope > header h1,:scope > section.hero h1")
      || editorialHeader?.querySelector("h1")
      || main?.querySelector(":scope > h2");
    if (!title) return null;
    let anchor = title;
    for (let next = title.nextElementSibling; next; next = next.nextElementSibling) {
      if (next === global.wrapper) continue;
      if (!next.matches("p")) break;
      if (!next.textContent.trim() || next.matches("[role=status],[aria-live],.recent-meta,.card-meta,time") ||
          next.querySelector("time,button,input,select")) break;
      // A paragraph containing only navigation links is not a description.
      if (next.querySelector("a") && !Array.from(next.childNodes).some(node => node.nodeType === 3 && /[\p{L}\p{N}]{3}/u.test(node.textContent))) break;
      anchor = next;
    }
    return anchor;
  }
  function placeGlobal() {
    const anchor = introductionAnchor();
    const main = document.querySelector("main");
    global.wrapper.classList.toggle("am-a11y-fallback", !anchor && !main);
    if (anchor) {
      if (anchor.nextElementSibling !== global.wrapper) anchor.after(global.wrapper);
    } else if (main) {
      if (main.firstElementChild !== global.wrapper) main.prepend(global.wrapper);
    } else {
      const artwork=document.querySelector("body > .artwork-banner");
      const header=document.querySelector(".site-header") || document.querySelector("body > header");
      const fallback=artwork||header;
      if (fallback) { if(fallback.nextElementSibling!==global.wrapper)fallback.after(global.wrapper); }
      else if(document.body.firstElementChild!==global.wrapper)document.body.prepend(global.wrapper);
    }
  }
  const artCaption = document.querySelector(".artwork-banner figcaption");
  if (artCaption) make("span", "Display effect: impressionist soft focus and stipple (turn off in Accessibility).", artCaption).className = "am-a11y-art-effect-note";
  placeGlobal();
  function mount(frame) {
    if(frames.has(frame))return;
    const title=frame.title||"",src=frame.getAttribute("src")||"";
    if(!frame.matches("#brief-reader-frame,[data-review-reader]")&&!/brief|review|written|reading/i.test(title)&&!/\.txt(?:[?#]|$)/i.test(src))return;
    const local=panel(null,"Font adjustment","reader");
    rangeControl(local.body,"reader","Written review font size",12,32,1," px");
    const reset=make("button","Reset font size",local.body);reset.type="button";reset.className="am-a11y-toggle";reset.onclick=()=>update({reader:16});
    addSaveClose(local);
    frame.before(local.wrapper);
    const load=()=>applyFrame(frame);
    frame.addEventListener("load",load);
    frames.set(frame,{wrapper:local.wrapper,load});
    render();
  }
  function scan() {
    placeGlobal();
    for(const [frame,w] of frames) if(!frame.isConnected){frame.removeEventListener("load",w.load);w.wrapper.remove();frames.delete(frame);}
    for(let i=widgets.length-1;i>=0;i--)if(!(widgets[i].range||widgets[i].input).isConnected)widgets.splice(i,1);
    document.querySelectorAll("iframe").forEach(mount);
  }
  render();scan();
  new MutationObserver(scan).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["src","title","data-review-reader"]});
  addEventListener("storage",event=>{if(event.key===key){try{prefs=normalize(event.newValue?JSON.parse(event.newValue):defaults);render()}catch{}}});
})();
