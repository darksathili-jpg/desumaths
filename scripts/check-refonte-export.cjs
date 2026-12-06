"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),web=path.join(root,"dist/web");
const manifest=JSON.parse(fs.readFileSync(path.join(web,"refonte-manifest.json"),"utf8"));
const sha=data=>crypto.createHash("sha256").update(data).digest("hex");
const overlays=new Set(["Serveur Latex/swiftlatexpdftex.js","Serveur Latex/swiftlatexpdftex.wasm"]);
const mismatches=[],runtimeChanges=[];
for(const row of manifest.pages) {
 const actual=sha(fs.readFileSync(path.join(web,row.route)));
 if(actual!==row.outputSha256)mismatches.push(row.route);
 if(sha(fs.readFileSync(path.join(root,"renderer",row.route)))!==row.sourceSha256)mismatches.push("source:"+row.route);
}
for(const row of manifest.resources) {
 const actual=sha(fs.readFileSync(path.join(web,row.route)));
 if(overlays.has(row.route))runtimeChanges.push({route:row.route,sourceSha256:row.sha256,outputSha256:actual});
 else if(actual!==row.sha256)mismatches.push(row.route);
}
for(const alias of manifest.assetAliases||[]){
 if(sha(fs.readFileSync(path.join(web,alias.target)))!==alias.outputSha256)mismatches.push(alias.target);
 if(sha(fs.readFileSync(path.join(root,"renderer",alias.source)))!==alias.sourceSha256)mismatches.push("source:"+alias.source);
}
fs.mkdirSync(path.join(root,"artifacts/refonte"),{recursive:true});
fs.writeFileSync(path.join(root,"artifacts/refonte/export-audit.json"),JSON.stringify({
 pages:manifest.pages.length,resources:manifest.resources.length,mismatches,runtimeChanges
},null,2)+"\n");
if(mismatches.length)throw new Error("Export differs from migration manifest: "+mismatches.join(","));
console.log(JSON.stringify({pages:manifest.pages.length,resources:manifest.resources.length,mismatches:0,runtimeChanges}));
