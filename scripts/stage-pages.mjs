import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { installEditorialSchedule } from "./editorial-schedule.mjs";
import { isReleased, readBriefIndex } from "./brief-release.mjs";
import { installArtworkBanners } from "./install-artwork-banners.mjs";
import { validateNaturalMedicine } from "./test-natural-medicine.mjs";
import { releasedBite } from "./research-bites-release.mjs";
import { validateView } from "./validate-view.mjs";
import { installListenLibrary, testListenCatalog } from "./install-listen-library.mjs";

const sourceDir = path.resolve("dist");
const releaseDir = path.resolve("pages-ready");
const generatedPath = /^audio\/[\w-]+-[a-f0-9]{16}\.mp3$/;

if (existsSync(releaseDir)) throw new Error("Use a fresh pages-ready directory");
const briefs = readBriefIndex(sourceDir);

const published = [];
const sourceBriefs = new Map();
for (const brief of briefs) {
  const source = readFileSync(path.join(sourceDir, brief.file));
  sourceBriefs.set(brief.id, { brief, hash: createHash("sha256").update(source).digest("hex") });
  if (!isReleased(brief, source.toString("utf8"))) continue;
  published.push(brief);
}

cpSync(sourceDir, releaseDir, {
  recursive: true,
  filter: file => file !== path.join(sourceDir, "briefs") &&
    file !== path.join(sourceDir, "audio", ".narration-progress") &&
    // Physical orthopedic source archive aliases are identical Git blobs; keep the
    // existing validated flat public files, avoiding doubled Pages payload.
    file !== path.join(sourceDir, "audio", "orthopedics"),
});
mkdirSync(path.join(releaseDir, "briefs"));
for (const brief of published) {
  cpSync(path.join(sourceDir, brief.file), path.join(releaseDir, brief.file));
  if (!brief.narration_file) continue;
  const expected = "briefs/" + brief.id + "-narration.txt";
  if (brief.narration_file !== expected || !/^briefs\/[\w-]+-narration\.txt$/.test(expected)) throw new Error("Unsafe narration path");
  const script = readFileSync(path.join(sourceDir, expected), "utf8").trim();
  const written = readFileSync(path.join(sourceDir, brief.file), "utf8");
  const blocks = [...written.matchAll(/^BEGIN AUDIO NARRATION\r?\n([\s\S]*?)\r?\nEND AUDIO NARRATION$/gm)];
  if (blocks.length !== 1 || blocks[0][1].trim() !== script) throw new Error("Narration mismatch: " + brief.id);
  cpSync(path.join(sourceDir, expected), path.join(releaseDir, expected));
}
writeFileSync(path.join(releaseDir, "briefs.js"), `window.BRIEFS = ${JSON.stringify(published, null, 2)};\n`);
writeFileSync(path.join(releaseDir, "briefs-index.json"), JSON.stringify(published, null, 2) + "\n");

const audioIndexPath = path.join(releaseDir, "audio", "index.json");
const chapterAudioPath = path.join(releaseDir, "audio", "in-depth-index.json");
const chapterAudio = existsSync(chapterAudioPath) ? JSON.parse(readFileSync(chapterAudioPath, "utf8")) : {};
const specialtyAudioPath = path.join(releaseDir, "audio", "specialty-kokoro-index.json");
const specialtyAudio = existsSync(specialtyAudioPath) ? JSON.parse(readFileSync(specialtyAudioPath, "utf8")) : {};
if (existsSync(specialtyAudioPath)) unlinkSync(specialtyAudioPath);
const recorded = {
  ...Object.fromEntries(Object.entries(specialtyAudio).filter(([id]) => /^departmental-\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(id))),
  ...JSON.parse(readFileSync(audioIndexPath, "utf8")),
  ...Object.fromEntries(Object.entries(chapterAudio).filter(([id]) => /^in-depth-\d{4}-\d{2}-\d{2}$/.test(id))),
};
if (existsSync(chapterAudioPath)) unlinkSync(chapterAudioPath);
const writtenIds = new Set(published.map(brief => brief.id));
const biteQueue = [];
const releaseAudio = Object.fromEntries(Object.entries(recorded).flatMap(([id, item]) => {
  const chapterDate = id.match(/^in-depth-(\d{4}-\d{2}-\d{2})$/)?.[1];
  if (chapterDate) {
    const scriptPath = path.join(releaseDir, "in-depth", chapterDate + "-narration.txt");
    const chapterPath = path.join(releaseDir, "in-depth", chapterDate + ".html");
    if (item.date !== chapterDate || item.type !== "In-Depth" || item.provider !== "Kokoro" ||
        item.publication_status !== "approved" || !generatedPath.test(item.file) ||
        !item.file.startsWith("audio/" + id + "-") ||
        !existsSync(scriptPath) || !existsSync(chapterPath)) return [];
    const asset = path.join(releaseDir, item.file);
    if (!existsSync(asset)) return [];
    const hash = bytes => createHash("sha256").update(bytes).digest("hex");
    const script = readFileSync(scriptPath);
    if (hash(script) !== item.source_sha256 || hash(readFileSync(asset)) !== item.audio_sha256 ||
        !/^Publication approval: AUTO-APPROVED\s*$/m.test(script.toString("utf8"))) return [];
    return [[id, item]];
  }
  const source = sourceBriefs.get(id);
  if (!source || item.source_sha256 !== source.hash || !generatedPath.test(item.file)
      || !existsSync(path.join(releaseDir, item.file))) return [];
  if (source.brief.type === "Research Bite" || /^research-bite-/.test(id)) {
    const bite = releasedBite(releaseDir,id,source.brief,item,writtenIds.has(id));
    if (!bite) return [];
    biteQueue.push(bite);
  }
  if (item.provider === "Kokoro" && /^departmental-/.test(id)) {
    const checksum = bytes => createHash("sha256").update(bytes).digest("hex");
    const script = source.brief.narration_file;
    if (!writtenIds.has(id) || !script || item.publication_status !== "approved" ||
        !existsSync(path.join(releaseDir, script)) ||
        checksum(readFileSync(path.join(releaseDir, script))) !== item.script_sha256 ||
        checksum(readFileSync(path.join(releaseDir, item.file))) !== item.audio_sha256 ||
        !item.file.startsWith("audio/" + id + "-kokoro-")) return [];
  }
  const draft = item.publication_status === "draft" && item.provider === "ElevenLabs"
    && /^V[0-4]$/.test(item.verification?.level) && item.verification?.review_date
    && item.verification?.source_access && item.verification?.reviewer
    && Array.isArray(item.verification.references);
  if (!writtenIds.has(id) && !draft) return [];
  const { date, type, title, department, specialty, department_id } = source.brief;
  return [[id, { ...item, date, type, title, department, specialty, department_id }]];
}));
const backupIndexPath = path.join(releaseDir, "audio", "backup-index.json");
const backups = existsSync(backupIndexPath) ? JSON.parse(readFileSync(backupIndexPath, "utf8")) : {};
const releaseBackups = Object.fromEntries(Object.entries(backups).flatMap(([id, item]) => {
  const source = sourceBriefs.get(id);
  if (!source || !writtenIds.has(id) || !((source.brief.type === "Daily brief" && source.brief.id === source.brief.date) || /^(?:specialty|department(?:al)?|am-ser)\b/i.test(source.brief.type || "") || /^(?:specialty|department(?:al)?|am-ser)[-_]/i.test(id)) || item.provider !== "eSpeak NG (offline fallback)" ||
      item.publication_status !== "approved" || item.source_sha256 !== source.hash ||
      !/^audio\/[\w-]+-fallback-[a-f0-9]{16}\.mp3$/.test(item.file) ||
      !existsSync(path.join(releaseDir, item.file)) ||
      createHash("sha256").update(readFileSync(path.join(releaseDir, item.file))).digest("hex") !== item.audio_sha256) return [];
  const { date, type, title, department, specialty, department_id, file: written } = source.brief;
  return [[id, { ...item, date, type, title, department, specialty, department_id, written }]];
}));
writeFileSync(backupIndexPath, JSON.stringify(releaseBackups, null, 2) + "\n");
const releasedPaths = new Set([...Object.values(releaseAudio), ...Object.values(releaseBackups)].map(item => item.file));
for (const name of readdirSync(path.join(releaseDir, "audio"))) {
  const file = `audio/${name}`;
  if (generatedPath.test(file) && !releasedPaths.has(file)) unlinkSync(path.join(releaseDir, file));
}
writeFileSync(audioIndexPath, JSON.stringify(releaseAudio, null, 2) + "\n");
writeFileSync(path.join(releaseDir,"audio","research-bites-queue.json"),JSON.stringify(biteQueue.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)),null,2)+"\n");

const chapterIndexPath = path.join(releaseDir, "in-depth", "index.html");
for (const item of Object.values(releaseAudio).filter(item => item.type === "In-Depth")) {
  const chapter = path.join(releaseDir, "in-depth", item.date + ".html");
  const media = "../" + item.file;
  const html = readFileSync(chapter, "utf8");
  const player = '<section id="narration" aria-label="In-Depth narration">' +
    '<audio controls preload="none" aria-label="In-Depth narration" src="' + media + '"></audio>' +
    '<p><a download href="' + media + '">Download narration (MP3)</a></p></section>';
  writeFileSync(chapter, html.replace(/ · (?:GPT-narrated MP3 not available|Narration pending)/i, "")
    .replace("</header>", player + "</header>"));
  const index = readFileSync(chapterIndexPath, "utf8");
  const row = new RegExp('(<li class="chapter" id="' + item.date + '">[^]*?)(</li>)');
  writeFileSync(chapterIndexPath, index.replace(row, (_, before, close) =>
    before + ' · <a href="' + item.date + '.html#narration">Listen</a> · <a download href="' +
    media + '">MP3</a>' + close));
}

// Version the filtered index so caches cannot serve the unchecked archive list.
const index = readFileSync(path.join(releaseDir, "briefs.js"));
const fingerprint = createHash("sha256").update(index).digest("hex").slice(0, 12);
for (const page of ["index.html", "archive.html", "texts.html", "prototype/index.html", "listen.html", "read.html", "recently.html", "today.html", "specialty-weekly.html", "weekly-playlist.html", "all-specialties-playlist.html"].filter(page => existsSync(path.join(releaseDir, page)))) {
  const htmlFile = path.join(releaseDir, page);
  writeFileSync(htmlFile, readFileSync(htmlFile, "utf8").replace(/src="briefs\.js(?:\?v=[\w-]+)?"/, `src="briefs.js?v=${fingerprint}"`));
}
for (const name of ["weekly-playlist", "playlists", "research-bites-playlist"]) {
  const version = createHash("sha256").update(readFileSync(path.join(releaseDir, name + ".js"))).digest("hex").slice(0, 12);
  const page = path.join(releaseDir, name + ".html");
  writeFileSync(page, readFileSync(page, "utf8").replace(new RegExp('src="' + name + '\\.js(?:\\?v=[\\w-]+)?"'), `src="${name}.js?v=${version}"`));
}
console.log(`Prepared ${published.length} public briefs and ${Object.keys(releaseAudio).length} matching generated recordings.`);

// Activate registered music only when the exact supplied MP3 exists in the release.
const prototypeDir = path.join(releaseDir, "prototype");
const incomingMusic = path.join(prototypeDir, "music", "incoming-2026-12-13.json");
if (existsSync(incomingMusic)) {
  const tracks = JSON.parse(readFileSync(incomingMusic, "utf8"));
  const ready = tracks.filter(t => {
    if (!/^\.\/music\/media\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.mp3$/.test(t.file)) throw new Error("Invalid music media path");
    const asset = path.join(prototypeDir, t.file);
    // Accept a batch upload of standardized filenames directly to music/media.
    // Preserve canonical genre paths and never replace a conflicting canonical file.
    const upload = path.join(prototypeDir, "music", "media", path.basename(asset));
    const matches = file => existsSync(file) && createHash("sha256").update(readFileSync(file)).digest("hex") === t.sha256;
    if (!existsSync(asset) && upload !== asset && matches(upload)) {
      mkdirSync(path.dirname(asset), { recursive: true });
      cpSync(upload, asset);
    }
    const valid = matches(asset);
    if (!valid) console.warn("Music not activated: " + t.id + " — " + (existsSync(asset) || existsSync(upload) ? "checksum mismatch" : "MP3 missing") + " — upload " + path.basename(asset) + " to dist/prototype/music/media/");
    return valid;
  });
  const manifest = path.join(prototypeDir, "music", "imported.js");
  const updated = readFileSync(manifest, "utf8") + "\nwindow.ALLMED_IMPORTED_TRACKS.push(..." + JSON.stringify(ready.map(({sha256,...t})=>t)) + ");\n";
  writeFileSync(manifest, updated);
  const musicVersion = createHash("sha256").update(updated).update(readFileSync(path.join(prototypeDir,"radio.html"))).update(readFileSync(path.join(prototypeDir,"music/catalog.js"))).digest("hex").slice(0,12);
  for (const page of ["radio.html","music.html"]) {
    const file=path.join(prototypeDir,page);
    writeFileSync(file,readFileSync(file,"utf8").replace(/src="music\/imported\.js(?:\?[^"]*)?"/, 'src="music/imported.js?v='+musicVersion+'"').replace(/src="music\/catalog\.js(?:\?[^"]*)?"/,'src="music/catalog.js?v='+musicVersion+'"'));
  }
  for (const page of ["index.html","music.html"]) {
    const file=path.join(prototypeDir,page);
    writeFileSync(file,readFileSync(file,"utf8").replace(/radio\.html\?v=[\w-]+/g,"radio.html?v=layout-2-"+musicVersion));
  }
  console.log("Verified new music tracks: "+ready.length+"/"+tracks.length);
}

// Generate the audio library only from the released and verified registry assets.
validateView(releaseDir);
testListenCatalog();
installListenLibrary(releaseDir,published,releaseAudio,releaseBackups);

// Standard Background Music Player on every published HTML page except its own iframe.
// Include the player and radio content in the version used by shared embeds.
const backgroundVersion = createHash("sha256")
  .update(readFileSync(path.join(releaseDir, "background-player.js")))
  .update(readFileSync(path.join(prototypeDir, "radio.html")))
  .digest("hex").slice(0, 12);
function installBackgroundPlayer(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) { installBackgroundPlayer(file); continue; }
    if (!item.name.endsWith(".html") || file === path.join(releaseDir, "prototype", "radio.html")) continue;
    const html = readFileSync(file, "utf8");
    const backgroundSrc = /(<script\b[^>]*\bsrc=["'][^"']*background-player\.js)(?:\?[^"']*)?(["'])/gi;
    if (backgroundSrc.test(html)) {
      writeFileSync(file, html.replace(backgroundSrc, `$1?v=${backgroundVersion}$2`));
      continue;
    }
    const baseHref = html.match(/<base\b[^>]*href=["']([^"']+)["']/i)?.[1];
    const baseDir = baseHref ? path.resolve(path.dirname(file), baseHref) : path.dirname(file);
    const scriptPath = path.relative(baseDir, path.join(releaseDir, "background-player.js")).split(path.sep).join("/");
    if (!/<\/body>/i.test(html)) throw new Error("Missing body close: " + file);
    writeFileSync(file, html.replace(/<\/body>/i, '<script src="' + scriptPath + '?v=' + backgroundVersion + '"></script>\n</body>'));
  }
}
installBackgroundPlayer(releaseDir);

// Install the shared public shell on legacy pages before normalizing navigation.
// Keep authentication and embedded radio surfaces isolated.
const themeVersion = createHash("sha256").update(readFileSync(path.join(releaseDir, "styles.css"))).digest("hex").slice(0, 12);
const shellExclusions = new Set(["developer-access/index.html", "prototype/radio.html"]);
const shellHome = readFileSync(path.join(releaseDir,"index.html"),"utf8");
const shellHeader = shellHome.match(/<header class="site-header"[^>]*>[\s\S]*?<\/header>/i)?.[0];
const shellDrawer = shellHome.match(/<dialog id="site-menu"[\s\S]*?<\/dialog>/i)?.[0];
const shellFooter = shellHome.match(/<nav class="bottom-nav"[^>]*>[\s\S]*?<\/nav>/i)?.[0];
if(!shellHeader||!shellDrawer||!shellFooter) throw Error("Missing homepage shell");
for(const entry of readdirSync(releaseDir,{recursive:true,withFileTypes:true})){
 if(!entry.isFile()||!entry.name.endsWith(".html"))continue;
 const file=path.join(entry.parentPath??entry.path,entry.name);
 const route=path.relative(releaseDir,file).split(path.sep).join("/");
 if(shellExclusions.has(route))continue;
 let html=readFileSync(file,"utf8").replace(/<body\b/i, "<body data-am-page");
 const base=html.match(/<base\b[^>]*href=["']([^"']+)["']/i)?.[1]??".";
 const prefix=path.relative(path.resolve(path.dirname(file),base),releaseDir).split(path.sep).join("/")||".";
 const relative=markup=>markup.replace(/href="(?!https?:|#)([^"]+)"/g,(_,url)=>'href="'+prefix+'/'+url+'"').replace(/ aria-current="page"/g,"");
 if(!html.includes('id="site-menu"')&&!html.includes('aria-label="All Medicine menu"')){
  html=html.replace(/<body\b[^>]*>/i,m=>m.replace(/<body\b/i,"<body data-am-legacy")+relative(shellHeader)+relative(shellDrawer));
  html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="'+prefix+'/styles.css"><script defer src="'+prefix+'/site.js"></script></head>');
 }
 if(!html.includes('aria-label="Site navigation"'))html=html.replace(/<\/body>/i,relative(shellFooter)+"</body>");
 writeFileSync(file,html);
}

// Shared navigation for standard legacy pages, leaving their content and player scripts intact.
const amCategories = ["HOME","TODAY","RECENTLY","LISTEN","READ","VIEW","ABOUT"];
const amPaths = ["index.html","today.html","recently.html","listen.html","read.html","view.html","about.html"];
const amSubs = {"LISTEN":[["All Articles Listed","listen-articles.html"]],"READ":[["Daily Text","read.html#daily"],["In-Depth Reviews","in-depth/index.html"],["Weekly Publication","read.html#weekly"],["Readable Library","texts.html"],["Specialty Weekly","specialty-weekly.html?mode=read"],["Monthly Reviews","navigation-test/monthly-text.html"],["Archived Text","archive.html#briefs"]],"ABOUT":[["About","about.html"],["Site Map","site-map.html"],["How","how.html"],["Join","join.html"]]};
const listenTree = [
 ["TODAY","today.html"],["RECENTLY","recently.html"],["All Articles Listed","listen-articles.html"],
 ["Briefs and Reviews",[
  ["Daily Articles",[["Daily Briefs","listen.html#daily"],["Daily In-Depth","listen.html#depth"]]],
  ["Specialty Reviews","specialty-weekly.html"],
  ["Weekly + Monthly Reviews",[["Weekly Specialty Reviews","specialty-weekly.html"],["Monthly Specialty Reviews","listen-monthly-specialty.html"]]]
 ]],
 ["Playlists",[
  ["All Specialties Playlist","all-specialties-playlist.html"],["Research Bites Playlist","research-bites-playlist.html"],
  ["Briefs in Week Playlist","weekly-playlist.html"],["Specialty Weekly Playlist","all-specialties-playlist.html#department-playlists"],
  ["Monthly Reviews Playlist","listen-monthly-playlist.html"],["Music Library Playlist","prototype/music.html"]
 ]],
 ["Featured Issues","listen.html#featured"],["In-Depth Articles","in-depth/index.html"],
 ["View and Graphic Articles","view.html"],["Archived Audio","archive.html#archive-audio"]
];
function renderListenTree(entries,link) {
 return entries.map(([label,target])=>Array.isArray(target)
  ? '<details class="am-nav-group"><summary>'+label+'</summary><div class="am-nav-sub">'+renderListenTree(target,link)+'</div></details>'
  : link(label,target,-1)).join("");
}

function installNavigation(dir) {
 for (const entry of readdirSync(dir,{withFileTypes:true})) {
  const file=path.join(dir,entry.name);
  if(entry.isDirectory()){installNavigation(file);continue;}
  if(!entry.name.endsWith(".html"))continue;
  let html=readFileSync(file,"utf8");
  if(shellExclusions.has(path.relative(releaseDir,file).split(path.sep).join("/")))continue;
  if(!html.includes('aria-label="All Medicine menu"')&&!html.includes('aria-label="Site navigation"'))continue;
  const baseHref=html.match(/<base\b[^>]*href=["']([^"']+)["']/i)?.[1];
  const baseDir=baseHref ? path.resolve(path.dirname(file),baseHref) : path.dirname(file);
  const prefix=path.relative(baseDir,releaseDir).split(path.sep).join("/")||".";
  const relative=path.relative(releaseDir,file).split(path.sep).join("/");
  const active=/^listen-(?:articles|monthly-specialty|monthly-playlist)(?:-\d+)?\.html$/.test(relative)||relative==="specialty-weekly.html"?amCategories.indexOf("LISTEN"):amPaths.indexOf(relative);
  const link=(label,p,i)=>'<a href="'+prefix+'/'+p+'"'+(i===active&&i>=0?' aria-current="page"':'')+'>'+label+'</a>';
  const footer=amCategories.map((c,i)=>c==="VIEW"?"":link(c,amPaths[i],i)).join("");
  const drawer=amCategories.map((c,i)=>amSubs[c]?'<details class="am-nav-group" name="am-drawer"><summary>'+c+'</summary><div class="am-nav-sub">'+link(c==="LISTEN"?"ALL Listen":c==="READ"?"ALL Readable":c==="ABOUT"?"Overview":"All "+c.toLowerCase(),amPaths[i],i)+(c==="LISTEN"?renderListenTree(listenTree,link):amSubs[c].filter(([t,p])=>p!==amPaths[i]).map(([t,p])=>link(t,p,-1)).join(""))+(c==="ABOUT"?'<details class="am-nav-group"><summary>Developer</summary><div class="am-nav-sub">'+link("Developer Overview","navigation-test/developer.html",-1)+link("Prototype / In Progress","prototype/#prototype-features",-1)+link("Change Log","navigation-test/changelog.html",-1)+'</div></details>':"")+'</div></details>':'<div class="am-nav-group">'+link(c,amPaths[i],i)+'</div>').join("");
  html=html.replace(/(<nav\b[^>]*aria-label="All Medicine menu"[^>]*>)[\s\S]*?(<\/nav>)/i,(_,a,b)=>a+drawer+b).replace(/(<nav\b[^>]*aria-label="Site navigation"[^>]*>)[\s\S]*?(<\/nav>)/i,(_,a,b)=>a+footer+b).replace(/site\.js(?:\?[^"']*)?/g,"site.js?v=nav08").replace(/styles\.css(?:\?[^"']*)?/g,"styles.css?v="+themeVersion);
  writeFileSync(file,html);
 }
}
installNavigation(releaseDir);
const listenLanding=path.join(releaseDir,"listen.html");
const listenDirectory='<section class="content-section" id="listen-directory" aria-labelledby="listen-directory-title"><h2 id="listen-directory-title">Browse listening</h2><nav aria-label="Listen directory" class="am-listen-directory">'+renderListenTree(listenTree,(label,target)=>'<a href="'+target+'">'+label+'</a>')+'</nav></section>';
let listenHtml=readFileSync(listenLanding,"utf8");
listenHtml=listenHtml.replace(/(<main\b[^>]*>\s*<header\b[^>]*>[\s\S]*?<\/header>)/i,(_,intro)=>intro+listenDirectory);
if(!listenHtml.includes('id="listen-directory"'))throw Error("Missing Listen directory");
writeFileSync(listenLanding,listenHtml);
function checkListenTargets(entries) {
 for(const [label,target] of entries) {
  if(Array.isArray(target)) { checkListenTargets(target); continue; }
  const [route,anchor]=target.split("#");
  const file=path.join(releaseDir,route.split("?")[0]);
  if(!existsSync(file))throw Error("Missing LISTEN destination: "+label+" "+target);
  if(anchor&&!readFileSync(file,"utf8").includes('id="'+anchor+'"'))throw Error("Missing LISTEN anchor: "+target);
 }
}
checkListenTargets(listenTree);
for(const [label] of listenTree)if(!listenHtml.includes(">"+label+"<"))throw Error("Missing LISTEN directory item: "+label);


// Invalidate landing script caches after specialty UI changes.
const landingVersion = createHash("sha256").update(readFileSync(path.join(releaseDir,"am-landing.js"))).digest("hex").slice(0,12);
for(const page of ["listen.html","read.html","recently.html","today.html","view.html","discover.html"]) {
 const file=path.join(releaseDir,page); if(!existsSync(file))continue;
 writeFileSync(file,readFileSync(file,"utf8").replace(/src="am-landing\.js(?:\?[^"]*)?"/g,`src="am-landing.js?v=${landingVersion}"`));
}

// Version specialty calendar assets and verify shared public navigation targets.
const specialtyPage = path.join(releaseDir,"specialty-weekly.html");
const departmentPlaylistVersion=createHash("sha256").update(readFileSync(path.join(releaseDir,"department-playlists.js"))).digest("hex").slice(0,12);
for(const file of [specialtyPage,path.join(releaseDir,"all-specialties-playlist.html")]){
 writeFileSync(file,readFileSync(file,"utf8").replace(/src="department-playlists\.js(?:\?[^"]*)?"/g,'src="department-playlists.js?v='+departmentPlaylistVersion+'"'));
}
const specialtyVersion = createHash("sha256").update(readFileSync(path.join(releaseDir,"specialty-weekly.js"))).update(readFileSync(path.join(releaseDir,"specialty-weekly.css"))).digest("hex").slice(0,12);
writeFileSync(specialtyPage,readFileSync(specialtyPage,"utf8").replace(/(specialty-weekly\.(?:js|css))(?:\?[^"]*)?"/g, "$1?v="+specialtyVersion+'"'));
for(const p of ["index.html","listen.html","read.html","recently.html","site-map.html","specialty-weekly.html"]) {
 const html=readFileSync(path.join(releaseDir,p),"utf8");
 for(const target of ["specialty-weekly.html","specialty-weekly.html?mode=read","research-bites-playlist.html","listen-articles.html","listen-monthly-specialty.html","listen-monthly-playlist.html"]) if(!html.includes('href="./'+target+'"')) throw new Error("Missing shared specialty navigation on "+p+": "+target);
}


// RECENTLY: independently version the scoped assets and verify date-window/media model.
const recentAssets = ["recently.css","recently.mjs"];
const recentPage = path.join(releaseDir,"recently.html");
let recentHtml = readFileSync(recentPage,"utf8");
for(const asset of recentAssets){
 const version=createHash("sha256").update(readFileSync(path.join(releaseDir,asset))).digest("hex").slice(0,12);
 recentHtml=recentHtml.replace(new RegExp(asset.replace(".","\\.")+"(?:\\?[^\"']*)?([\"'])","g"),asset+"?v="+version+"$1");
}
writeFileSync(recentPage,recentHtml);
const {recentModel,easternDay,startOfWindow}=await import("../dist/recently.mjs");
if(easternDay(new Date("2026-12-20T04:59:00Z"))!=="2026-12-19"||startOfWindow("2026-12-20",7)!=="2026-12-14")throw new Error("RECENTLY date window regression");
const fixture=recentModel(
 [{id:"2026-12-20",date:"2026-12-20",type:"Daily brief",title:"Daily",file:"briefs/2026-12-20.txt"},{id:"2026-12-14",date:"2026-12-14",type:"Daily brief",title:"Earlier",file:"briefs/2026-12-14.txt"}],
 {"2026-12-20":{file:"audio/daily.mp3"},"departmental-2026-12-18-urology":{file:"audio/specialty.mp3",publication_status:"draft",verification:{level:"V1"}},"departmental-2026-12-17-nephrology":{file:"audio/older.mp3"},"2026-12-21":{file:"audio/future.mp3"}},
 {"2026-12-19":{file:"audio/backup.mp3"}},
 [{date:"2026-12-15",title:"Chapter",url:"in-depth/2026-12-15.html"}],"2026-12-20");
if(fixture.daily.map(x=>x.id).join(",")!=="2026-12-20,2026-12-19"||fixture.specialty.length!==1||fixture.specialty[0].w||fixture.specialty[0].p.verification.level!=="V1"||fixture.feed.length!==6||fixture.feed.some(x=>x.date>"2026-12-20"))throw new Error("RECENTLY publication model regression");
for(const id of ["recent-daily","recent-specialty","recent-feed","recent-monthly"])if(!recentHtml.includes('id="'+id+'"'))throw new Error("Missing RECENTLY section "+id);
console.log("RECENTLY date windows, backup inclusion, draft labeling and section targets verified.");

// VIEW is an approved top-level drawer destination; keep six footer entries and DISCOVER in development.
for(const p of ["index.html","listen.html","read.html","recently.html","today.html","about.html","how.html","site-map.html","view.html","discover.html"]){
 const html=readFileSync(path.join(releaseDir,p),"utf8");
 for(const label of ["All Medicine menu","Site navigation"]){
  const nav=html.match(new RegExp('<nav\\b[^>]*aria-label="'+label+'"[^>]*>([\\s\\S]*?)<\\/nav>','i'))?.[1];
  if(!nav||/<(?:a|summary)\b[^>]*>\s*DISCOVER\s*</i.test(nav))throw new Error("Primary navigation regression: "+p+" "+label);
  const views=[...nav.matchAll(/<a\b[^>]*href="\.\/view\.html"[^>]*>VIEW<\/a>/gi)];
  if(views.length!==(label==="All Medicine menu"?1:0))throw new Error("VIEW navigation regression: "+p+" "+label);
  if(label==="All Medicine menu"&&(views[0][0].includes('aria-current="page"')!==(p==="view.html")))throw new Error("VIEW current-page regression: "+p);
 }
}

installEditorialSchedule(releaseDir);
// TODAY reads refreshed, release-filtered JSON and the same canonical schedule as the calendar.
const todayPage=path.join(releaseDir,"today.html");
let todayHtml=readFileSync(todayPage,"utf8");
for(const asset of ["today.js","editorial-schedule-model.js"]){
 const version=createHash("sha256").update(readFileSync(path.join(releaseDir,asset))).digest("hex").slice(0,12);
 todayHtml=todayHtml.replace(new RegExp('src="'+asset.replace(".","\\.")+'(?:\\?[^"]*)?"'),'src="'+asset+'?v='+version+'"');
}
if(!todayHtml.includes('src="today.js?v=')||!todayHtml.includes('src="editorial-schedule-model.js?v='))throw Error("Today cache version regression");
writeFileSync(todayPage,todayHtml);

installArtworkBanners(releaseDir);
// Invalidate stale copies of the former independent reader-font controller.
const sharedSiteVersion = createHash("sha256").update(readFileSync(path.join(releaseDir,"site.js"))).digest("hex").slice(0,12);
for (const entry of readdirSync(releaseDir,{recursive:true,withFileTypes:true})) {
 if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
 const file=path.join(entry.parentPath ?? entry.path,entry.name);
 const html=readFileSync(file,"utf8");
 const staged=html.replace(/(src=["'][^"']*\bsite\.js)(?:\?[^"']*)?(["'])/gi,(_,src,quote)=>src+"?v="+sharedSiteVersion+quote);
 if(staged!==html)writeFileSync(file,staged);
}

validateNaturalMedicine(releaseDir,true);
const viewPage=path.join(releaseDir,"view.html");
let viewHtml=readFileSync(viewPage,"utf8");
for(const asset of ["view/view.js","view/view.css"]){
 const version=createHash("sha256").update(readFileSync(path.join(releaseDir,asset))).digest("hex").slice(0,12);
 viewHtml=viewHtml.replace(asset,asset+"?v="+version);
}
writeFileSync(viewPage,viewHtml);
