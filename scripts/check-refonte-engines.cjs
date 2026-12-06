"use strict";
const fs=require("node:fs"),path=require("node:path"),{spawn}=require("node:child_process");
const root=path.resolve(__dirname,".."),server=require("./refonte/server.cjs").createServer(root);
const records=[];
async function run(file,env){
 const code=await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[path.join(root,"scripts",file)],{cwd:root,stdio:"inherit",env:{...process.env,...env}});
  child.once("error",reject);child.once("exit",resolve);
 });
 records.push({file,exitCode:code});
}
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const base="http://127.0.0.1:"+server.address().port+"/dist/web";
 try{
  await run("visual-check-latex-web.cjs",{LATEX_BASE_URL:base,LATEX_EVIDENCE_DIR:"artifacts/refonte/engines/latex"});
  await run("visual-check-g4-tikz.cjs",{G4_BASE_URL:base,G4_EVIDENCE_DIR:"artifacts/refonte/engines/tikz"});
 }finally{await new Promise(resolve=>server.close(resolve));}
 fs.mkdirSync(path.join(root,"artifacts/refonte/engines"),{recursive:true});
 fs.writeFileSync(path.join(root,"artifacts/refonte/engines/report.json"),JSON.stringify({records,automaticAcceptance:false},null,2)+"\n");
 if(records.some(row=>row.exitCode!==0))process.exitCode=1;
})().catch(error=>{console.error(error.stack||error);process.exitCode=1;server.close();});
