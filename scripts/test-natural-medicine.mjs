import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function validateNaturalMedicine(root, staged = false) {
 const read = route => readFileSync(path.join(root,route),"utf8");
 const project = new URL("https://example.invalid/all-med-research-summaries/");
 const entry = "prototype/natural-medicine/";
 const collection = entry+"food-as-medicine/";
 const links = (route, html) => {
   const base = new URL(html.match(/<base\b[^>]*href="([^"]+)"/i)?.[1] || "", new URL(route,project));
   return [...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1],base).href);
 };
 const verifyLink = (route, target) => assert.ok(links(route,read(route)).includes(new URL(target,project).href),route+" → "+target);
 verifyLink("prototype/index.html",entry);
 verifyLink("prototype/index.html",collection);
 verifyLink("navigation-test/in-progress.html",entry);
 verifyLink("site-map.html",entry);
 verifyLink("site-map.html",collection);
 verifyLink("discover.html",entry);
 assert.match(read("am-landing.js"),/item\('Natural Medicine \(in development\)','prototype\/natural-medicine\/'\)/);
 verifyLink(entry+"index.html",collection);
 verifyLink(collection+"index.html",entry);
 verifyLink(collection+"index.html","briefs/2026-12-29.txt");
 for (const [route,h1] of [[entry+"index.html","Natural Medicine"],[collection+"index.html","Food as Medicine and Hypertension"]]) {
   const html=read(route);
   assert.ok(html.includes("<h1>"+h1+"</h1>"),route);
   assert.match(html,/<meta name="robots" content="noindex">/);
   assert.match(html,/aria-label="All Medicine menu"/);
   assert.match(html,/aria-label="Site navigation"/);
   assert.doesNotMatch(html,/libfile_|BEGIN AUDIO NARRATION|Publication approval: AUTO-APPROVED|<audio\b/);
   assert.doesNotMatch(html,/href="[^"]+\.mp3/);
   if(staged) {
      assert.equal((html.match(/<figure class="artwork-banner">/g)||[]).length,1,route);
      assert.match(html,/data-am-accessibility="true"/);
      const menu=html.match(/<nav[^>]*aria-label="All Medicine menu"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      assert.doesNotMatch(menu,/<(?:a|summary)\b[^>]*>\s*(DISCOVER|Natural Medicine)\s*</i);
      const viewLinks=[...menu.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>VIEW<\/a>/gi)];
      assert.equal(viewLinks.length,1,route+" VIEW main-menu entry");
      assert.equal(new URL(viewLinks[0][1],new URL(route,project)).href,new URL("view.html",project).href);
      const footer=html.match(/<nav[^>]*aria-label="Site navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      assert.doesNotMatch(footer,/<(?:a|summary)\b[^>]*>\s*(VIEW|DISCOVER|Natural Medicine)\s*</i);
   }
 }
 const index=read(collection+"index.html");
 assert.match(index,/bibliographic source index, not a published All Medicine evidence review/);
 const registrations=[...index.matchAll(/https:\/\/clinicaltrials\.gov\/study\/(NCT\d+)/g)].map(m=>m[1]);
 assert.deepEqual(registrations,["NCT06257550","NCT05393232","NCT05121337","NCT05048836"]);
 assert.equal(new Set(registrations).size,4);
 for (const doi of ["10.1001/jamanetworkopen.2026.49504","10.1038/s41591-026-04319-4","10.1001/jama.2025.21112","10.1001/jamainternmed.2025.5287"]) assert.ok(index.includes("https://doi.org/"+doi));
 console.log("Natural Medicine: prototype navigation, four source identities, no private text/audio, and accessibility scope validated.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) validateNaturalMedicine(process.argv[2]||"dist",process.argv[3]==="staged");
