"use strict";
const fs=require("node:fs"),path=require("node:path");
async function structural(page,row,width){
 if(!row.pedagogy?.exercise)return {applicable:false};
 const result=await page.evaluate(()=>{
  const api=window.DesumathsPedagogy,state=api?.inspect(),q=s=>document.querySelector(s),visible=e=>e&&e.getClientRects().length&&!e.hidden;
  const root=q("main[data-p7-contract]");
  const headings=root?[...root.querySelectorAll("h2")].filter(visible).map(n=>n.textContent.trim()):[];
  const statement=root?.querySelector(".p7-statement,.exercice-feuille"),aids=root?.querySelector(".exercice-aides");
  const box=e=>e?{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}:null;
  const ids=[...document.querySelectorAll("[id]")].map(e=>e.id);
  return {state,root:!!root,headings,statement:box(statement),aids:box(aids),
    duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),
    statementVisible:visible(q("#enonce")),titleWeight:parseInt(getComputedStyle(root.querySelector("h1")).fontWeight),graphics:[...root.querySelectorAll("canvas,svg")].filter(visible).length,
    visibleValidation:visible(q("#p7-response"))||visible(q("#reponse-eleve")),
    fakeValidation:[...root.querySelectorAll("button")].filter(b=>visible(b)&&/^valider|^vérifier$/i.test(b.textContent.trim())).length>0&&!visible(q("#p7-response"))&&!visible(q("#reponse-eleve"))};
 });
 const errors=[];
 if(!result.root||!result.state)errors.push("P7_SHARED_COMPONENTS_MISSING");
 if(!result.statementVisible)errors.push("P7_STATEMENT_HIDDEN");
 if(result.duplicateIds.length)errors.push("P7_DUPLICATE_ID");
 if(result.fakeValidation)errors.push("P7_FAKE_VALIDATION");
 if(result.titleWeight<700)errors.push("P7_TITLE_TYPOGRAPHY");
 if(!row.pedagogy.incomplete&&JSON.stringify(result.headings)!==JSON.stringify(["À toi de jouer","Vérifier ma réponse",...(row.pedagogy.hasMethod?["Comprendre la méthode"]:[])]))errors.push("P7_PANEL_HEADINGS:"+result.headings.join("|"));
 if(result.aids&&result.statement){
  if(width>900&&!["figure","tableau"].includes(row.pedagogy.family)&&result.aids.x<result.statement.x+result.statement.width-2)errors.push("P7_DESKTOP_COLUMNS");
  if(width<=900&&result.aids.y<result.statement.y+result.statement.height-2)errors.push("P7_MOBILE_STACK");
 }
 const toggleEvidence=[];
 for(const [buttonId,targetId] of [["solutions","solution"],["correction","correctiond"]]){
  const button=page.locator("#"+buttonId),target=page.locator("#"+targetId);
  if(!await button.count()||!await button.isVisible()||!await target.count())continue;
  await button.click();
  await page.waitForFunction(id=>{const e=document.getElementById(id);return e.hidden||getComputedStyle(e).display==="none";},targetId,{timeout:2000}).catch(()=>{});
  const hidden=!await target.isVisible();
  await button.click();
  await page.waitForFunction(id=>{const e=document.getElementById(id);return !e.hidden&&getComputedStyle(e).display!=="none";},targetId,{timeout:2000}).catch(()=>{});
  const shown=await target.isVisible(),expanded=await button.getAttribute("aria-expanded");
  toggleEvidence.push({buttonId,hidden,shown,expanded});
  if(!hidden||!shown||expanded!=="true")errors.push("P7_TOGGLE_BEHAVIOR:"+buttonId);
 }
 if(result.state?.historicalAnswerIncomplete){
  if(!await page.locator(".p7-source-reservation").isVisible()||await page.locator(".p7-answer-form").isVisible())errors.push("P7_SOURCE_RESERVATION_NOT_EXPLAINED");
 }
 let validation={status:result.state?.validatorStatus};
 if(result.state?.validatorStatus==="native-exact-equation"){
  const good=await page.evaluate(()=>{
   const value=DesumathsValidators.expected("finite-set",DesumathsPedagogy.mathSources(document.getElementById("solution")));
   return value?.length===1?DesumathsValidators.sample("scalar",value[0]):null;
  });
  if(!good){
   const diagnostic=await page.evaluate(()=>({sources:DesumathsPedagogy.mathSources(document.getElementById("solution")),html:document.getElementById("solution").innerHTML.slice(0,200)}));
   errors.push("P7_NATIVE_EXPECTED_UNAVAILABLE:"+JSON.stringify(diagnostic));
  }
  else{
   await page.locator("#reponse-eleve").fill(good);await page.locator("#verifier-reponse").click();
   validation.good=await page.locator("#retour-reponse").evaluate(e=>e.classList.contains("succes"));
   await page.locator("#reponse-eleve").fill("999999");await page.locator("#verifier-reponse").click();
   validation.wrong=await page.locator("#retour-reponse").evaluate(e=>e.classList.contains("erreur"));
   if(!validation.good||!validation.wrong)errors.push("P7_NATIVE_VALIDATOR_BEHAVIOR:"+JSON.stringify({good,validation}));
   await page.locator("#reponse-eleve").fill("");
   await page.locator("#retour-reponse").evaluate(e=>{e.textContent="";e.className="retour-verification";});
  }
 }
 if(result.state?.validatorStatus==="implemented"){
  const samples=await page.evaluate(()=>{
   const v=DesumathsValidators,state=DesumathsPedagogy.inspect(),expected=v.expected(state.validation,DesumathsPedagogy.mathSources(document.getElementById("solution")));
   return {good:v.sample(state.validation,expected),kind:state.validation,form:state.responseForm};
  });
  const input=page.locator("#p7-response");
  await input.fill("<img src=x onerror=alert(1)>");await page.locator(".p7-answer-form button").click();
  validation.invalid=await page.locator("#p7-feedback").getAttribute("data-result");
  await input.fill(samples.good);await input.press("Enter");
  validation.good=await page.locator("#p7-feedback").getAttribute("data-result");
  const wrong=samples.kind==="finite-set"?"{999999}":samples.kind==="tuple"?"(999999;999999)":samples.kind==="intervals"?"[999998;999999]":"999999";
  await input.fill(wrong);await page.locator(".p7-answer-form button").click();
  validation.wrong=await page.locator("#p7-feedback").getAttribute("data-result");
  if(validation.invalid!=="invalid"||!["correct","equivalent-form-required"].includes(validation.good)||validation.wrong!=="incorrect")errors.push("P7_VALIDATOR_BEHAVIOR:"+JSON.stringify(validation));
  await input.fill("");
  await page.evaluate(()=>{const f=document.getElementById("p7-feedback");f.textContent="";f.removeAttribute("data-result");});
 }
 return {applicable:true,...result,validation,toggleEvidence,errors};
}
const projectionCaptured=new Set();
async function theme(page,row,theme,options={}){
 if(!row.pedagogy?.exercise)return null;
 const result=await page.evaluate(()=>{
  const rgb=s=>s.match(/[\d.]+/g)?.slice(0,3).map(Number);
  const luminance=c=>{const a=c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
  const contrast=(a,b)=>{a=luminance(a);b=luminance(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
  const bg=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n).backgroundColor;if(s!=="rgba(0, 0, 0, 0)"&&s!=="transparent")return rgb(s);}return [255,255,255];};
  const nodes=[...document.querySelectorAll("main[data-p7-contract] h2,main[data-p7-contract] .libelle-reponse,main[data-p7-contract] .aide-saisie,main[data-p7-contract] button")].filter(e=>e.getClientRects().length&&!e.hidden);
  return nodes.map(e=>({label:e.textContent.trim().slice(0,60),contrast:contrast(rgb(getComputedStyle(e).color),bg(e)),font:parseFloat(getComputedStyle(e).fontSize),height:e.getBoundingClientRect().height}));
 });
 const errors=result.filter(r=>r.contrast<4.5).map(r=>"P7_UI_CONTRAST:"+theme+":"+r.label+":"+r.contrast.toFixed(2));
 let projectionEvidence=null,figureKeyboardEvidence=null,projectionCapture=null;
 const checkbox=page.locator(".refonte-projection input");
 if(await checkbox.count()!==1)errors.push("P7_PROJECTION_SETTING_MISSING");
 else{
  await checkbox.check();
  await page.waitForFunction(()=>parseFloat(getComputedStyle(document.getElementById("enonce")).fontSize)>=21,null,{timeout:2000}).catch(()=>{});
  const projection=await page.evaluate(()=>({
   active:document.documentElement.dataset.projection,
   font:parseFloat(getComputedStyle(document.getElementById("enonce")).fontSize),
   overflow:document.documentElement.scrollWidth>innerWidth+2,
   figures:[...document.querySelectorAll(".p7-figure-region canvas")].filter(e=>e.getClientRects().length).map(e=>({id:e.id,scale:e.getBoundingClientRect().width/e.width,contained:e.parentElement.scrollWidth>=e.getBoundingClientRect().width-2}))
  }));
  projectionEvidence=projection;
  const key=row.pedagogy.family+"-"+options.width+"-"+theme;
  if(options.captureProjection&&!projectionCaptured.has(key)){
   projectionCaptured.add(key);
   projectionCapture="projection-"+key+".jpg";
   await page.evaluate(()=>window.scrollTo({top:0,left:0,behavior:"instant"}));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const bytes=await page.screenshot({path:path.join(options.out,projectionCapture),fullPage:true,type:"jpeg",quality:45});
   console.log("P7_PROJECTION_META="+JSON.stringify({key,route:row.route,width:options.width,theme,metrics:projection}));
   if(theme==="cahier"||theme==="sombre"&&options.width===1280)console.log("P7_PROJECTION_IMAGE_"+key+"="+bytes.toString("base64"));
  }
  if(projection.active!=="true"||projection.font<21||projection.overflow||projection.figures.some(f=>f.scale<1.79||!f.contained))errors.push("P7_PROJECTION_METRICS:"+theme+":"+JSON.stringify(projection));
  for(const region of await page.locator(".p7-figure-region").all()){
   if(!await region.isVisible()||!await region.evaluate(e=>e.scrollWidth>e.clientWidth+2))continue;
   await region.evaluate(e=>{e.scrollLeft=0;e.focus();});
   await page.keyboard.press("ArrowRight");
   await page.waitForFunction(e=>e.scrollLeft>0,await region.elementHandle(),{timeout:2000}).catch(()=>{});
   figureKeyboardEvidence=await region.evaluate(e=>({scrollLeft:e.scrollLeft,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,focused:document.activeElement===e}));
   const scrolled=figureKeyboardEvidence.scrollLeft>0;
   if(!scrolled)errors.push("P7_PROJECTED_FIGURE_KEYBOARD");
   await region.evaluate(e=>{e.scrollLeft=0;e.blur();});
   break;
  }
  await checkbox.uncheck();
 }
 return {theme,ui:result,projection:projectionEvidence,projectionCapture,figureKeyboard:figureKeyboardEvidence,errors};
}
async function sheets(browser,root,manifest,records){
 const out=path.join(root,"artifacts/refonte/planches");fs.mkdirSync(out,{recursive:true});
 const rows=manifest.pages.filter(r=>r.pedagogy?.exercise);
 const index=[];
 const escape=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
 const page=await context.newPage();
 for(const width of [390,1280])for(let n=0;n<rows.length;n+=8){
  const group=rows.slice(n,n+8),name="planche-"+width+"-"+String(n/8+1).padStart(2,"0");
  const cards=group.map(row=>{
   const record=records.find(r=>r.route===row.route&&r.width===width);
   if(!record?.beforeEvidence||!record.evidence?.length)throw new Error("P7_SHEET_MISSING_ROUTE:"+row.route);
   const images=[record.beforeEvidence,...record.evidence];
   return '<section><h2>'+escape(row.route)+'</h2><div class="grid">'+images.map((image,i)=>{
    const bytes=fs.readFileSync(path.join(root,"artifacts/refonte/batch",image));
    return '<figure><figcaption>'+["Source historique","Cahier","Clair","Sombre"][i]+'</figcaption><div class="capture" tabindex="0" role="region" aria-label="Capture de '+escape(row.route)+'"><a href="../batch/'+image+'"><img alt="'+escape(row.route)+'" src="data:image/jpeg;base64,'+bytes.toString("base64")+'"></a></div></figure>';
   }).join("")+'</div></section>';
  }).join("");
  const html='<!doctype html><meta charset="utf-8"><title>'+name+'</title><style>body{margin:0;padding:16px;background:#eee;font:14px Arial;color:#16223e}h1{font-size:24px}h2{font-size:15px;overflow-wrap:anywhere}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}figure{margin:0;background:white}figcaption{padding:8px;font-weight:bold}.capture{height:420px;overflow:auto}img{display:block;width:100%;height:auto}section{break-inside:avoid;margin-bottom:20px}</style><h1>P7 · '+width+' px · Source et trois apparences</h1>'+cards;
  fs.writeFileSync(path.join(out,name+".html"),html);
  await page.setContent(html);
  await page.screenshot({path:path.join(out,name+".jpg"),fullPage:true,type:"jpeg",quality:65});
  await page.addStyleTag({content:"body{zoom:.5}"});
  await page.setViewportSize({width:640,height:900});
  const proof=await page.locator("body").screenshot({type:"jpeg",quality:25});
  console.log("P7_SHEET_META="+JSON.stringify({name,width,routes:group.map(r=>r.route)}));
  console.log("P7_SHEET_IMAGE_"+name+"="+proof.toString("base64"));
  await page.setViewportSize({width:1280,height:900});
  index.push({name,width,routes:group.map(r=>r.route)});
 }
 const html='<!doctype html><meta charset="utf-8"><title>Planches comparatives P7</title><style>body{font:18px Arial;max-width:1000px;margin:30px auto}a{display:block;margin:12px}img{max-width:220px;vertical-align:top}</style><h1>Planches comparatives de tous les exercices</h1><p>Chaque planche compare la source aux trois apparences. Les captures HTML se parcourent au clavier ou à la molette ; cliquer sur une image ouvre la capture complète.</p>'+index.map(r=>'<a href="'+r.name+'.html"><img alt="" src="'+r.name+'.jpg"> '+r.name+' · '+r.routes.length+' exercices</a>').join("");
 fs.writeFileSync(path.join(out,"index.html"),html);
 fs.writeFileSync(path.join(out,"coverage.json"),JSON.stringify({exerciseRoutes:rows.length,widths:[390,1280],appearances:["cahier","clair","sombre"],sheets:index},null,2));
 await context.close();
 console.log("P7_SHEETS_SUMMARY="+JSON.stringify({routes:rows.length,sheets:index.length}));
}
module.exports={structural,theme,sheets};
