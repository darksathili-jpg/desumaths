"use strict";
const path=require("node:path"),{spawn}=require("node:child_process"),{chromium}=require("playwright");
const root=path.resolve(__dirname,"../..");
(async()=>{
 const child=spawn(process.execPath,["scripts/p7/preview.cjs"],{cwd:path.join(root,"dist/apercu-p7"),env:{...process.env,DESUMATHS_PREVIEW_PORT:"18765"},stdio:["ignore","pipe","pipe"]});
 let browser;
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error("P7_PREVIEW_SERVER_TIMEOUT")),10000);
   child.stdout.once("data",()=>{clearTimeout(timer);resolve();});
   child.once("error",reject);child.once("exit",code=>{if(code)reject(new Error("P7_PREVIEW_SERVER_EXIT_"+code));});
  });
  const url="http://127.0.0.1:18765/dist/web/apercu-p7.html";
  browser=await chromium.launch({channel:"chrome",headless:true});
  const page=await browser.newPage();await page.goto(url,{waitUntil:"load"});
  const count=await page.locator("li:not([hidden])").count();if(!count)throw new Error("P7_PACKAGED_PREVIEW_EMPTY");
  await page.locator("#p7-search").fill("Equationsdegre1.html");await page.locator("li:not([hidden]) a").click();
  await page.waitForSelector('main[data-p7-contract="reference"]');
  await page.locator("#reponse-eleve").fill("erreur");await page.locator("#verifier-reponse").click();
  if(!await page.locator("#retour-reponse").evaluate(e=>e.classList.contains("avertissement")))throw new Error("P7_PACKAGED_PREVIEW_NOT_FUNCTIONAL");
  console.log("P7_PACKAGED_PREVIEW_OK="+JSON.stringify({exerciseRoutes:count,realNavigation:true,realValidator:true}));
 }finally{if(browser)await browser.close();child.kill();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
