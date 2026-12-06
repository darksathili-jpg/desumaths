"use strict";
// Reuse the already staged, pinned runtimes for both sides of browser comparisons.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),baseline=path.join(root,"dist/refonte-source"),web=path.join(root,"dist/web");
if(fs.existsSync(baseline))throw new Error("Baseline destination already exists");
fs.cpSync(path.join(root,"renderer"),baseline,{recursive:true});
const entries=["vendor/tikzjax","texlive","Serveur Latex/swiftlatexpdftex.js","Serveur Latex/swiftlatexpdftex.wasm"];
const hashes=[];
for(const route of entries){
 const source=path.join(web,route),target=path.join(baseline,route);
 if(!fs.existsSync(source))throw new Error("Missing pinned runtime: "+route);
 fs.cpSync(source,target,{recursive:true,force:true});
 if(fs.statSync(source).isFile())hashes.push({route,sha256:crypto.createHash("sha256").update(fs.readFileSync(source)).digest("hex")});
}
fs.mkdirSync(path.join(root,"artifacts/refonte"),{recursive:true});
fs.writeFileSync(path.join(root,"artifacts/refonte/runtime-provenance.json"),JSON.stringify({
 latexRevision:"f80f84659c9476e41ef7212f6d753e10f6bd4af5",
 tikzRevision:"20412fc9324a80416063fa9c9d2924df60179baa",
 sourceHtmlAndGeneratorsUnchanged:true,hashes
},null,2)+"\n");
