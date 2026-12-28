import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

// The access screen and the embedded player have no editorial header.
const excludedPages = new Set(["developer-access/index.html", "prototype/radio.html"]);
const bannerMarkup = /<figure class="artwork-banner">[\s\S]*?<\/figure>/g;
const stylesheet = '<link rel="stylesheet" href="artwork.css">';
const script = '<script type="module" src="artwork.js"></script>';

export function installArtworkBanners(releaseDir) {
  const home = path.join(releaseDir, "index.html");
  const template = readFileSync(home, "utf8").match(bannerMarkup);
  if (template?.length !== 1) throw new Error("Expected one artwork banner on the homepage");

  // Version the dependencies too, since imported modules have separate cache entries.
  const hash = createHash("sha256");
  for (const asset of ["artwork.js", "artwork.css", "regional-scenery.js", "accessibility.js", "page-framework.js"]) {
    hash.update(readFileSync(path.join(releaseDir, asset)));
  }
  const version = hash.digest("hex").slice(0, 12);
  const modulePath = path.join(releaseDir, "artwork.js");
  const module = readFileSync(modulePath, "utf8");
  writeFileSync(modulePath, module.replace('"./regional-scenery.js"', `"./regional-scenery.js?v=${version}"`));

  let installed = 0;
  for (const entry of readdirSync(releaseDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const file = path.join(entry.parentPath, entry.name);
    const route = path.relative(releaseDir, file).split(path.sep).join("/");
    if (excludedPages.has(route)) continue;

    const html = readFileSync(file, "utf8");
    const baseHref = html.match(/<base\b[^>]*href=["']([^"']+)["']/i)?.[1] ?? ".";
    const baseDir = path.resolve(path.dirname(file), baseHref);
    const prefix = path.relative(baseDir, releaseDir).split(path.sep).join("/") || ".";
    const assets = stylesheet.replace('"artwork.css"', `"${prefix}/artwork.css?v=${version}"`) + "\n"
      + script.replace('"artwork.js"', `"${prefix}/artwork.js?v=${version}"`);

    let staged;
    if (file === home) {
      staged = html.replace(`${stylesheet}\n  ${script}`, assets);
    } else {
      const figure = template[0].replace('src="assets/', `src="${prefix}/assets/`);
      const main = html.search(/<main\b/i);
      if (main === -1) throw new Error(`Missing main element on ${route}`);
      const headerEnd = html.slice(0, main).match(/<\/header>/i);
      const position = headerEnd ? headerEnd.index + headerEnd[0].length : main;
      staged = (html.slice(0, position) + "\n" + figure + "\n" + html.slice(position))
        .replace(/<\/head>/i, `${assets}\n</head>`);
    }

    const framework = '<script defer data-am-framework="true" src="' + prefix + '/page-framework.js?v=' + version + '"></script>';
    const accessibility = '<script defer data-am-accessibility="true" src="' + prefix + '/accessibility.js?v=' + version + '"></script>';
    staged = staged.replace(/<\/head>/i, framework + "\n" + accessibility + "\n</head>");
    if (staged.split(framework).length !== 2 || staged.split(accessibility).length !== 2) throw new Error("Accessibility module missing or duplicated on " + route);

    if (staged.match(bannerMarkup)?.length !== 1 || !staged.includes(assets)) {
      throw new Error(`Expected one versioned artwork banner on ${route}`);
    }
    writeFileSync(file, staged);
    installed++;
  }
  console.log(`Installed artwork banners on ${installed} public HTML pages.`);
}
