"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{chromium}=require("playwright");
const url="https://darksathili-jpg.github.io/desumaths/2nde/Equations/Equationsdegre1/Equationsdegre1.html";
const out=path.resolve(__dirname,"../../artifacts/refonte/p7/reference");
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true}),records=[];
 try{
  for(const width of [390,1280]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
   await context.addInitScript(()=>{let state=7919;Math.random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};});
   const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
   const response=await page.goto(url,{waitUntil:"load",timeout:60000});
   if(!response?.ok())throw new Error("REFERENCE_HTTP_"+response?.status());
   const html=await response.text();
   await page.waitForFunction(()=>window.MathJax?.typesetPromise,{timeout:20000});
   await page.evaluate(async()=>{await MathJax.startup.promise;await MathJax.typesetPromise();});
   for(const id of ["solutions","correction"])await page.locator("#"+id).click();
   await page.evaluate(async()=>{await MathJax.typesetPromise();window.scrollTo(0,0);});
   const headings=await page.locator("main h2").allTextContents();
   if(JSON.stringify(headings)!==JSON.stringify(["À toi de jouer","Vérifier ma réponse","Comprendre la méthode"]))throw new Error("REFERENCE_CONTRACT_CHANGED");
   const metrics=await page.evaluate(()=>({
    statement:document.querySelector(".exercice-feuille").getBoundingClientRect().toJSON(),
    aids:document.querySelector(".exercice-aides").getBoundingClientRect().toJSON(),
    background:getComputedStyle(document.body).backgroundColor,
    font:getComputedStyle(document.body).fontFamily,
    headings:[...document.querySelectorAll("main h2")].map(e=>({text:e.textContent,font:getComputedStyle(e).fontFamily,size:getComputedStyle(e).fontSize})),
    validation:!!document.getElementById("verifier-reponse")
   }));
   const bytes=await page.screenshot({path:path.join(out,"reference-"+width+".jpg"),fullPage:true,type:"jpeg",quality:65});
   console.log("P7_REFERENCE_IMAGE_"+width+"="+bytes.toString("base64"));
   records.push({url,width,http:response.status(),htmlSha256:crypto.createHash("sha256").update(html).digest("hex"),headings,metrics,errors});
   await context.close();
  }
 }finally{await browser.close();}
 fs.writeFileSync(path.join(out,"reference.json"),JSON.stringify({capturedAt:new Date().toISOString(),records},null,2));
 console.log("P7_REFERENCE_CAPTURE="+JSON.stringify(records.map(r=>({url:r.url,width:r.width,htmlSha256:r.htmlSha256,errors:r.errors}))));
 if(records.some(r=>r.errors.length))process.exitCode=1;
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
