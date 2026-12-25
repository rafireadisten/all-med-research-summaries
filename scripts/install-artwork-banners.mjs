import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

// The access screen and the embedded player have no editorial header.
const excludedPages = new Set(["developer-access/index.html", "prototype/radio.html"]);
const bannerMarkup = /<figure class="artwork-banner">[\s\S]*?<\/figure>/g;
const headerMarkup = /<header\b[^>]*class=["'][^"']*\bsite-header\b[^"']*["'][^>]*>[\s\S]*?<\/header>/i;
const menuMarkup = /<dialog\b[^>]*id=["']site-menu["'][^>]*>[\s\S]*?<\/dialog>/i;
const footerMarkup = /<nav\b[^>]*aria-label=["']Site navigation["'][^>]*>[\s\S]*?<\/nav>/i;
const assetMarkup = /<link\b[^>]*href=["'][^"']*\bartwork\.css(?:\?[^"']*)?["'][^>]*>\s*|<script\b[^>]*src=["'][^"']*\bartwork\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>\s*/gi;
const relativeLinks = (markup, prefix) => markup.replace(/\saria-current="page"/g, "")
  .replace(/href="(?![a-z][a-z0-9+.-]*:|\/|#)(?:\.\/)?([^"]+)"/gi, (_, url) => 'href="' + prefix + '/' + url + '"');

export function installArtworkBanners(releaseDir) {
  const home = path.join(releaseDir, "index.html");
  const homeHtml = readFileSync(home, "utf8");
  const template = homeHtml.match(bannerMarkup);
  const header = homeHtml.match(headerMarkup)?.[0];
  const menu = homeHtml.match(menuMarkup)?.[0];
  const footer = homeHtml.match(footerMarkup)?.[0];
  if (template?.length !== 1 || !header || !menu || !footer) throw new Error("Homepage shell incomplete");

  const hash = createHash("sha256");
  for (const asset of ["artwork.js", "artwork.css", "regional-scenery.js", "styles.css", "site.js"]) {
    hash.update(readFileSync(path.join(releaseDir, asset)));
  }
  const version = hash.digest("hex").slice(0, 12);
  const modulePath = path.join(releaseDir, "artwork.js");
  const module = readFileSync(modulePath, "utf8");
  writeFileSync(modulePath, module.replace(/"\.\/regional-scenery\.js(?:\?[^"]*)?"/, `"./regional-scenery.js?v=${version}"`));

  let installed = 0, upgraded = 0;
  for (const entry of readdirSync(releaseDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const file = path.join(entry.parentPath ?? entry.path, entry.name);
    const route = path.relative(releaseDir, file).split(path.sep).join("/");
    if (excludedPages.has(route)) continue;

    let html = readFileSync(file, "utf8").replace(bannerMarkup, "").replace(assetMarkup, "");
    const baseHref = html.match(/<base\b[^>]*href=["']([^"']+)["']/i)?.[1] ?? ".";
    const baseDir = path.resolve(path.dirname(file), baseHref);
    const prefix = path.relative(baseDir, releaseDir).split(path.sep).join("/") || ".";
    const assets = '<link rel="stylesheet" href="' + prefix + '/artwork.css?v=' + version + '">\n'
      + '<script type="module" src="' + prefix + '/artwork.js?v=' + version + '"></script>';
    const figure = template[0].replace('src="assets/', 'src="' + prefix + '/assets/');
    if (!html.match(headerMarkup)) {
      // Preserve the original editorial header, title, local navigation and content.
      const brand = relativeLinks(header, prefix).replace(/<a class="header-link"[^>]*>[\s\S]*?<\/a>/, '<span class="header-link">Open Medicine</span>');
      html = html.replace(/<body\b[^>]*>/i, match => match + "\n" + brand + "\n");
      html = html.replace(/<body\b([^>]*)>/i, (match, attrs) => /\bclass=["']/i.test(attrs)
        ? match.replace(/class=(["'])/, "$&am-legacy-shell ")
        : '<body' + attrs + ' class="am-legacy-shell">');
      upgraded++;
    }
    if (!menuMarkup.test(html)) {
      html = html.replace(headerMarkup, match => match + "\n" + relativeLinks(menu, prefix));
    }
    // Prototype pages were skipped by the older navigation generator.
    if (route.startsWith("prototype/")) {
      html = html.replace(menuMarkup, relativeLinks(menu, prefix));
      if (footerMarkup.test(html)) html = html.replace(footerMarkup, relativeLinks(footer, prefix));
    }
    if (!footerMarkup.test(html)) {
      html = html.replace(/<\/body>/i, relativeLinks(footer, prefix) + "\n</body>");
    }
    if (!/<link\b[^>]*href=["'][^"']*\bstyles\.css(?:\?[^"']*)?["']/i.test(html)) {
      html = html.replace(/<head\b[^>]*>/i, match => match + '<link rel="stylesheet" href="' + prefix + '/styles.css?v=' + version + '">');
    }
    if (!/<script\b[^>]*src=["'][^"']*\bsite\.js(?:\?[^"']*)?["']/i.test(html)) {
      html = html.replace(/<\/head>/i, '<script src="' + prefix + '/site.js?v=' + version + '" defer></script>\n</head>');
    }
    html = html.replace(headerMarkup, match => match + "\n" + figure)
      .replace(/<\/head>/i, assets + "\n</head>");
    const bannerAt = html.indexOf('<figure class="artwork-banner">');
    const titleAt = html.search(/<h1\b/i);
    if (html.match(bannerMarkup)?.length !== 1 || !html.includes(assets) || !headerMarkup.test(html)
        || !menuMarkup.test(html) || (titleAt !== -1 && titleAt < bannerAt)
        || !/aria-controls="site-menu"/.test(html)) {
      throw new Error("Universal page shell regression on " + route);
    }
    writeFileSync(file, html);
    installed++;
  }
  console.log(`Installed universal page banners on ${installed} public HTML pages; upgraded ${upgraded} legacy headers.`);
}
