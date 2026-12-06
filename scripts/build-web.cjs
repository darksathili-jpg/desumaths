"use strict";
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const {inventory} = require("./refonte.cjs");
const {tokenize, escapeHtml} = require("./refonte/engine.cjs");
const src = path.resolve(__dirname, "../renderer"), dest = path.resolve(__dirname, "../dist/web");
const sha = data => crypto.createHash("sha256").update(data).digest("hex");
if (!fs.existsSync(path.join(src,"index.html")) || !fs.existsSync(path.join(src,"Menus/rendu-menu.js")))
  throw new Error("BLOQUE : sources renderer absentes.");
const {report, outputs} = inventory();
fs.rmSync(dest,{recursive:true,force:true});
fs.mkdirSync(dest,{recursive:true});
fs.cpSync(src,dest,{recursive:true,force:true});
for (const row of report.pages) fs.writeFileSync(path.join(dest,row.route),outputs.get(row.route));
// PWA metadata is recorded as a separate reversible edit after the presentation edits.
const index = report.pages.find(row => row.route === "index.html");
const indexPath = path.join(dest,"index.html");
let html = fs.readFileSync(indexPath,"utf8");
const position = tokenize(html).find(t => t.name === "head" && t.closing).start;
if (!/rel=["']manifest["']/.test(html)) {
  const addition = '    <link rel="manifest" href="manifest.webmanifest">\n    <meta name="theme-color" content="#FAF6EE">\n    <meta name="apple-mobile-web-app-capable" content="yes">\n';
  index.buildEdits = [{start:position,end:position,old:"",replacement:addition}];
  html = html.slice(0,position) + addition + html.slice(position);
  fs.writeFileSync(indexPath,html);
  index.outputSha256 = sha(Buffer.from(html));
}
fs.copyFileSync(path.resolve(__dirname,"../web/manifest.webmanifest"),path.join(dest,"manifest.webmanifest"));
fs.writeFileSync(path.join(dest,".nojekyll"),"");
const links = report.pages.map(row => {
  const source = outputs.get(row.route).toString("utf8"), tags = tokenize(source);
  const title = tags.find(t => t.name === "title" && !t.closing), close = tags.find(t => t.name === "title" && t.closing);
  const label = title && close ? source.slice(title.end,close.start).replace(/</g,"&lt;").replace(/>/g,"&gt;") : escapeHtml(row.route);
  return '<li><a class="review-link" href="' + row.route.split("/").map(encodeURIComponent).join("/") + '">' + label + "</a></li>";
}).join("\n");
const review = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vérification de la refonte — Desumaths</title><link rel="stylesheet" href="StylesIndex.css"><style>main{max-width:1100px;margin:auto;padding:30px 20px}li{margin:12px 0;overflow-wrap:anywhere}a:focus-visible{outline:3px solid #cf2b3f;outline-offset:3px}</style></head><body><main><a href="index.html">Accueil Desumaths</a><h1>Vérification de la refonte</h1><p>Parcourir les exercices et les activités pour préparer la recette finale.</p><ol>' + links + "</ol></main></body></html>";
fs.writeFileSync(path.join(dest,"verification-refonte.html"),review);
const p7dashboard=require("./p7/preview-build.cjs").dashboard(report);
fs.writeFileSync(path.join(dest,"apercu-p7.html"),p7dashboard);
report.generatedPages = [{route:"apercu-p7.html",sha256:sha(Buffer.from(p7dashboard)),state:"NON_TESTE"},{route:"verification-refonte.html",sha256:sha(Buffer.from(review)),state:"NON_TESTE"}];
report.generatedResources = ["manifest.webmanifest",".nojekyll"].map(route => ({route,sha256:sha(fs.readFileSync(path.join(dest,route)))}));
// Explicit, reviewed aliases repair existing menu URLs without renaming any source PDF.
const aliases = JSON.parse(fs.readFileSync(path.join(__dirname,"refonte/asset-aliases.json"),"utf8")).aliases;
report.assetAliases = [];
for (const alias of aliases) {
  for (const route of [alias.source,alias.target])
    if (!route || route.startsWith("/") || route.includes("\\") || route.split("/").some(part=>!part||part==="."||part===".."))
      throw new Error("INVALID_ASSET_ALIAS");
  const original=path.join(src,alias.source),target=path.join(dest,alias.target);
  if (!fs.lstatSync(original).isFile()) throw new Error("ALIAS_SOURCE_NOT_REGULAR");
  const bytes=fs.readFileSync(original),digest=sha(bytes);
  if (fs.existsSync(target)) {
    if (sha(fs.readFileSync(target))!==digest) throw new Error("ALIAS_DESTINATION_CONFLICT:"+alias.target);
  } else {
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(original,target,fs.constants.COPYFILE_EXCL);
  }
  report.assetAliases.push({...alias,sourceSha256:digest,outputSha256:digest});
}
report.restorationScope = "renderer sources before optional TeX runtime staging";
fs.writeFileSync(path.join(dest,"refonte-manifest.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({output:dest,...report.summary,sourceFilesUntouched:true,automaticAcceptance:false}));
