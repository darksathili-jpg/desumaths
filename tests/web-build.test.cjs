"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const crypto=require("node:crypto"),{execFileSync}=require("node:child_process");
const {restore,analyze}=require("../scripts/refonte/engine.cjs");
const root=path.resolve(__dirname,".."),output=path.join(root,"dist/web"),source=path.join(root,"renderer");
execFileSync(process.execPath,[path.join(root,"scripts/build-web.cjs")],{stdio:"pipe"});
const manifest=JSON.parse(fs.readFileSync(path.join(output,"refonte-manifest.json"),"utf8"));
const read=route=>fs.readFileSync(path.join(output,route),"utf8");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
test("web build retains original styles, menu engines and every non-HTML tracked resource",()=>{
 for(const item of manifest.resources) {
  assert.deepEqual(fs.readFileSync(path.join(output,item.route)),fs.readFileSync(path.join(source,item.route)),item.route);
  assert.equal(sha(fs.readFileSync(path.join(output,item.route))),item.sha256,item.route);
 }
});
test("PWA metadata retains relative start URL and scope",()=>{
 const m=JSON.parse(read("manifest.webmanifest"));
 assert.equal(m.start_url,"./index.html");assert.equal(m.scope,"./");assert.match(read("index.html"),/rel="manifest"/);
});
test("web export excludes privileged Electron modules",()=>{
 for(const file of ["main.cjs","preload.cjs","texlive.cjs"])assert.equal(fs.existsSync(path.join(output,"electron",file)),false);
});
test("manifest covers exactly all tracked HTML sources and never implies acceptance",()=>{
 const files=execFileSync("git",["ls-files","-z","--","renderer"],{cwd:root,encoding:"utf8"}).split("\0").filter(p=>/\.html$/i.test(p)).map(p=>p.slice(9)).sort();
 assert.deepEqual(manifest.pages.map(p=>p.route).sort(),files);
 assert.equal(manifest.automaticAcceptance,false);assert.equal(manifest.summary.conforming,0);
 assert.ok(manifest.pages.every(p=>["NON_TESTE","EXCEPTION"].includes(p.state)));
});
test("every page including PWA metadata restores to its exact historical source",()=>{
 for(const row of manifest.pages) {
  const built=read(row.route),original=fs.readFileSync(path.join(source,row.route),"utf8");
  assert.equal(sha(Buffer.from(built)),row.outputSha256,row.route);
  const beforeMetadata=restore(built,row.buildEdits||[]);
  assert.equal(restore(beforeMetadata,row.edits||[]),original,row.route);
 }
});
test("historical exercises reuse the product-equation layout and share one runtime",()=>{
 const pages=manifest.pages.filter(p=>p.family==="legacy"&&p.changed);
 assert.ok(pages.length>0);
 for(const row of pages) {
  const h=read(row.route);
  assert.match(h,/class="exercice-layout refonte-legacy/);
  assert.match(h,/class="exercice-feuille refonte-enonce"/);
  assert.match(h,/class="panneau-reponse refonte-solution"/);
  assert.match(h,/class="panneau-reponse refonte-correction"/);
  assert.match(h,/Styleexos-desumaths\.css/);assert.match(h,/Styleexos-r14\.css/);
  assert.equal((h.match(/components\/refonte\/runtime\.js/g)||[]).length,1);
 }
});
test("new shared resources resolve without changing historical route names or DOM IDs",()=>{
 for(const row of manifest.pages.filter(p=>p.changed)) {
  const built=analyze(read(row.route),row.route),original=analyze(fs.readFileSync(path.join(source,row.route),"utf8"),row.route);
  assert.deepEqual(built.ids,original.ids,row.route);
  for(const reference of built.resources.filter(r=>r.value.includes("components/refonte/")||r.value.includes("StylesIndex.css")||r.value.includes("Styleexos-r14.css"))) {
   assert.ok(fs.existsSync(path.resolve(path.dirname(path.join(output,row.route)),reference.value)),row.route+" "+reference.value);
  }
 }
});
test("review page preserves a navigable link to every inventoried page",()=>{
 const review=read("verification-refonte.html");assert.match(review,/Vérification de la refonte/);
 assert.equal((review.match(/class="review-link"/g)||[]).length,manifest.pages.length);
 for(const row of manifest.pages)assert.ok(review.includes('href="'+row.route.split("/").map(encodeURIComponent).join("/")+'"'),row.route);
});
test("dependency repairs retain their original bytes for restoration",()=>{
 const repaired=manifest.pages.flatMap(p=>p.dependencyChanges||[]);
 assert.ok(repaired.some(c=>c.kind==="mathjax-loading-order"));
 assert.ok(repaired.some(c=>c.kind==="obsolete-polyfill"));
 for(const row of manifest.pages.filter(p=>p.changed)) {
  const info=analyze(read(row.route),row.route);
  assert.ok(!info.resources.some(r=>/^https:\/\/polyfill\.io\//.test(r.value)),row.route);
 }
});
test("native layouts and Primitives retain their original mathematical markup and generators",()=>{
 for(const row of manifest.pages.filter(p=>/^native/.test(p.family))) {
  const old=fs.readFileSync(path.join(source,row.route),"utf8");
  assert.equal(restore(restore(read(row.route),row.buildEdits||[]),row.edits),old,row.route);
 }
 const primitive=read("Tale Spe/Primitives/Primitives/Primitives.html");
 assert.match(primitive,/id="enonce" class="formule-enonce"/);
 assert.match(primitive,/#enonce mjx-container:not\(\[display="true"\]\)\{display:inline-block!important/);
 assert.match(primitive,/ScriptPrimitives\.js/);
});
test("transformation introduces no literal newline escape into HTML markup",()=>{
 for(const row of manifest.pages.filter(p=>p.changed))assert.ok(!read(row.route).includes("\\n</body>"),row.route);
});
test("degree-three exercise keeps its correct title in the visible heading",()=>{
 const h=read("1ST/Fonctions/Fonctions degre 3/Forme developpe/Degre3FormeDeveloppe.html");
 assert.ok(h.includes("<h1>Fonctions de degré 3 (forme développée)</h1>"));
 assert.doesNotMatch(h,/Focntions/i);
});

test("recovered menu PDF URLs are byte-identical aliases and never rename historical assets",()=>{
 for(const alias of manifest.assetAliases) {
  assert.deepEqual(fs.readFileSync(path.join(output,alias.target)),fs.readFileSync(path.join(source,alias.source)),alias.target);
  assert.equal(sha(fs.readFileSync(path.join(output,alias.target))),alias.outputSha256);
  assert.ok(fs.existsSync(path.join(output,alias.source)),alias.source);
 }
 assert.equal(manifest.assetAliases.length,JSON.parse(fs.readFileSync(path.join(root,"scripts/refonte/asset-aliases.json"),"utf8")).aliases.length);
});
