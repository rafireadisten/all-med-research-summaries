import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? ".");
const edition = process.argv[3] ?? "2026-12";
if (!/^\d{4}-\d{2}$/.test(edition)) throw new Error("Invalid monthly edition");
const writtenPath = path.join(root, "dist", "briefs", `monthly-${edition}.txt`);
const narrationPath = path.join(root, "dist", "monthly", edition, "narration.txt");
const written = readFileSync(writtenPath, "utf8").trim();
const narration = readFileSync(narrationPath, "utf8").trim();
const sourceHash = createHash("sha256").update(readFileSync(writtenPath)).digest("hex");

const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const linkify = value => escape(value).replace(/https:\/\/[^\s<]+/g, url => {
  const clean = url.replace(/[.,;:]$/, "");
  const suffix = url.slice(clean.length);
  return `<a href="${clean}" target="_blank" rel="noopener">${clean}</a>${suffix}`;
});

function renderDocument(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let paragraph = [];
  const flush = () => {
    if (!paragraph.length) return;
    out.push(`<p>${linkify(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  lines.forEach((line, index) => {
    if (!line.trim()) { flush(); return; }
    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    if (heading) {
      flush();
      const level = heading[1].length;
      const id = heading[2].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      out.push(`<h${level} id="${id}">${escape(heading[2])}</h${level}>`);
      return;
    }
    if (index === 0) { out.push(`<h1>${escape(line)}</h1>`); return; }
    if (/^(Edition record|Issued|Coverage):/.test(line)) {
      flush(); out.push(`<p class="card-meta">${escape(line)}</p>`); return;
    }
    paragraph.push(line);
  });
  flush();
  return out.join("\n");
}

const transcript = narration.split(/\n\n+/).map(p => `<p>${escape(p.replaceAll("\n", " "))}</p>`).join("\n");
const title = written.split(/\r?\n/, 1)[0];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Verified December 2026 All Medicine Monthly Research Review covering December 1 through 17.">
<title>${escape(title)} | All Medicine</title><link rel="stylesheet" href="../../styles.css">
<style>.monthly-edition{max-width:58rem}.monthly-edition h2{margin-top:3rem}.monthly-edition h3{margin-top:2rem}.monthly-status{padding:1rem 0;border:0;border-radius:0}.monthly-status audio{display:block;width:100%;margin:.75rem 0}.transcript p{max-width:76ch}.card-meta{color:var(--muted,#58666b)}</style></head>
<body><a class="skip-link" href="#review">Skip to review</a><main class="page-width monthly-edition" id="review">
<h1>${escape(title)}</h1>\n<p><a href="../../monthly.html">Monthly editions</a> · <a href="../../texts.html">Texts</a> · <a href="../../archive.html">Archive</a></p>
<section id="monthly-audio" class="monthly-status" aria-live="polite" aria-labelledby="monthly-audio-title">
<h2 id="monthly-audio-title">Monthly narration</h2>
<p id="monthly-audio-state">Narration is being generated and verified. It will appear here only after the final MP3 passes duration validation.</p>
</section>
<details><summary>Narration transcript</summary><div class="transcript">${transcript}</div></details>
<article>${renderDocument(written).replace(/^<h1>[^\n]*<\/h1>\n?/, "")}</article>
</main><script>
(() => {
  const editionId = "monthly-${edition}";
  const sourceHash = "${sourceHash}";
  const state = document.querySelector("#monthly-audio-state");
  fetch("../../audio/index.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : Promise.reject()).then(index => {
    const item = index[editionId];
    if (!item || item.source_sha256 !== sourceHash || item.provider !== "ElevenLabs" || item.publication_status !== "reviewed" || item.narration_mode !== "monthly-composite" || !(item.duration_seconds > 0 && item.duration_seconds < 3000) || !/^audio\\/[\\w-]+-[a-f0-9]{16}\\.mp3$/.test(item.file)) return;
    const src = "../../" + item.file;
    const minutes = Math.floor(item.duration_seconds / 60);
    const seconds = Math.round(item.duration_seconds % 60).toString().padStart(2, "0");
    state.textContent = "Verified ElevenLabs narration · " + minutes + ":" + seconds + " · final duration below 50 minutes.";
    const audio = document.createElement("audio"); audio.controls = true; audio.preload = "metadata"; audio.src = src; audio.setAttribute("aria-label", "${escape(title)} narration");
    const download = document.createElement("p");
    const link = document.createElement("a"); link.href = src; link.download = ""; link.textContent = "Download verified monthly narration (MP3)"; download.append(link);
    state.after(audio, download);
  }).catch(() => {});
})();
</script><script src="../../background-player.js?v=2"></script></body></html>`;

const output = path.join(root, "dist", "monthly", edition, "index.html");
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, html);
console.log(`Built ${path.relative(root, output)} from verified text ${sourceHash.slice(0, 12)}.`);
