import { readFileSync } from "node:fs";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { pathToFileURL } from "node:url";

export const editorialStart = "2026-12-11";

export function isReleased(brief, text) {
  const lines = text.replaceAll("**", "").split(/\r?\n/);
  const opening = [brief.summary ?? "", ...lines.slice(0, 8)];
  if (opening.some(line => /^\s*(?:>\s*)?(?:research draft\b|publication approval:\s*HOLD\b)/i.test(line))) return false;
  if (brief.date < editorialStart) return true;
  if (lines.some(line => /^\s*(?:[>\-]\s*)?Publication approval:\s*HOLD\b/i.test(line))) return false;
  return lines.slice(-16).some(line => /^\s*(?:[>\-]\s*)?Publication approval:\s*AUTO-APPROVED\s*$/.test(line));
}

export function readBriefIndex(sourceDir) {
  const sandbox = { window: Object.create(null) };
  runInNewContext(readFileSync(path.join(sourceDir, "briefs.js"), "utf8"), sandbox, { timeout: 1000 });
  const briefs = sandbox.window.BRIEFS;
  if (!Array.isArray(briefs)) throw new Error("Brief index is missing");
  for (const brief of briefs) {
    if (!/^briefs\/[\w-]+\.(?:md|txt)$/.test(brief.file) || !/^\d{4}-\d{2}-\d{2}$/.test(brief.date)) {
      throw new Error(`Invalid brief metadata: ${brief.id}`);
    }
  }
  return briefs;
}

export function fullNarrationSources(sourceDir) {
  return readBriefIndex(sourceDir).filter(brief =>
    brief.type === "Daily brief" &&
    brief.id === brief.date && brief.date >= editorialStart &&
    brief.file === `briefs/${brief.date}.txt` &&
    isReleased(brief, readFileSync(path.join(sourceDir, brief.file), "utf8"))
  ).map(brief => brief.id).sort();
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify(fullNarrationSources(path.resolve(process.argv[2] ?? "dist"))));
}
