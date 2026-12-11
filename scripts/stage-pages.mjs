import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";

const editorialStart = "2026-12-11";
const sourceDir = path.resolve("dist");
const releaseDir = path.resolve("pages-ready");
const generatedPath = /^audio\/[\w-]+-[a-f0-9]{16}\.mp3$/;

function isReleased(brief, text) {
  const lines = text.replaceAll("**", "").split(/\r?\n/);
  const opening = [brief.summary ?? "", ...lines.slice(0, 8)];
  if (opening.some(line => /^\s*(?:>\s*)?(?:research draft\b|publication approval:\s*HOLD\b)/i.test(line))) return false;
  if (brief.date < editorialStart) return true;
  return lines.slice(-16).some(line => /^\s*(?:[>\-]\s*)?Publication approval:\s*AUTO-APPROVED\s*$/.test(line));
}

if (existsSync(releaseDir)) throw new Error("Use a fresh pages-ready directory");
const sandbox = { window: Object.create(null) };
runInNewContext(readFileSync(path.join(sourceDir, "briefs.js"), "utf8"), sandbox, { timeout: 1000 });
const briefs = sandbox.window.BRIEFS;
if (!Array.isArray(briefs)) throw new Error("Brief index is missing");

const published = [];
const sourceBriefs = new Map();
for (const brief of briefs) {
  if (!/^briefs\/[\w-]+\.(?:md|txt)$/.test(brief.file) || !/^\d{4}-\d{2}-\d{2}$/.test(brief.date)) {
    throw new Error(`Invalid brief metadata: ${brief.id}`);
  }
  const source = readFileSync(path.join(sourceDir, brief.file));
  sourceBriefs.set(brief.id, { brief, hash: createHash("sha256").update(source).digest("hex") });
  if (!isReleased(brief, source.toString("utf8"))) continue;
  published.push(brief);
}

cpSync(sourceDir, releaseDir, {
  recursive: true,
  filter: file => file !== path.join(sourceDir, "briefs"),
});
mkdirSync(path.join(releaseDir, "briefs"));
for (const brief of published) cpSync(path.join(sourceDir, brief.file), path.join(releaseDir, brief.file));
writeFileSync(path.join(releaseDir, "briefs.js"), `window.BRIEFS = ${JSON.stringify(published, null, 2)};\n`);

const audioIndexPath = path.join(releaseDir, "audio", "index.json");
const recorded = JSON.parse(readFileSync(audioIndexPath, "utf8"));
const writtenIds = new Set(published.map(brief => brief.id));
const releaseAudio = Object.fromEntries(Object.entries(recorded).flatMap(([id, item]) => {
  const source = sourceBriefs.get(id);
  if (!source || item.source_sha256 !== source.hash || !generatedPath.test(item.file)
      || !existsSync(path.join(releaseDir, item.file))) return [];
  const draft = item.publication_status === "draft" && item.provider === "ElevenLabs"
    && /^V[0-4]$/.test(item.verification?.level) && item.verification?.review_date
    && item.verification?.source_access && item.verification?.reviewer
    && Array.isArray(item.verification.references);
  if (!writtenIds.has(id) && !draft) return [];
  const { date, type, title } = source.brief;
  return [[id, { ...item, date, type, title }]];
}));
const releasedPaths = new Set(Object.values(releaseAudio).map(item => item.file));
for (const name of readdirSync(path.join(releaseDir, "audio"))) {
  const file = `audio/${name}`;
  if (generatedPath.test(file) && !releasedPaths.has(file)) unlinkSync(path.join(releaseDir, file));
}
writeFileSync(audioIndexPath, JSON.stringify(releaseAudio, null, 2) + "\n");

// Version the filtered index so caches cannot serve the unchecked archive list.
const index = readFileSync(path.join(releaseDir, "briefs.js"));
const fingerprint = createHash("sha256").update(index).digest("hex").slice(0, 12);
for (const page of ["index.html", "archive.html"]) {
  const htmlFile = path.join(releaseDir, page);
  writeFileSync(htmlFile, readFileSync(htmlFile, "utf8").replace(/src="briefs\.js(?:\?v=[\w-]+)?"/, `src="briefs.js?v=${fingerprint}"`));
}
console.log(`Prepared ${published.length} public briefs and ${Object.keys(releaseAudio).length} matching generated recordings.`);
