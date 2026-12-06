"use strict";
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const crypto = require("node:crypto");
const {chromium} = require("playwright");
const p7=require("./p7/browser.cjs");
const {analyze} = require("./refonte/engine.cjs");
const ROOT = path.resolve(__dirname, ".."), output = path.join(ROOT, "dist/web");
const manifest = JSON.parse(fs.readFileSync(path.join(output, "refonte-manifest.json"), "utf8"));
const all = process.argv.includes("--all");
const out = path.join(ROOT, "artifacts/refonte", all ? "batch" : "samples");
fs.mkdirSync(out, {recursive: true});
const hash = text => crypto.createHash("sha256").update(text).digest("hex").slice(0, 16);
const changed = manifest.pages.filter(row => row.changed);
const groups = new Map();
for (const row of changed) {
  const info = analyze(fs.readFileSync(path.join(ROOT, "renderer", row.route), "utf8"), row.route);
  const key = JSON.stringify([info.family, info.ids, info.graphics, info.tags.filter(t => !t.closing).map(t => t.name)]);
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(row);
}
const rows = all ? changed : [...groups.values()].map(group => group[0]);
const server = require("./refonte/server.cjs").createServer(ROOT);
async function snapshot(page) {
  return page.evaluate(() => {
    const regions = {};
    for (const id of ["enonce", "enonce2", "solution", "correctiond", "titre-menu", "themes", "sections"]) {
      const node = document.getElementById(id);
      if (!node) continue;
      const clone = node.cloneNode(true);
      const tex = [...node.querySelectorAll('script[type^="math/tex"]')].map(e => e.textContent);
      const math = window.MathJax;
      if(typeof math?.startup?.document?.getMathItemsWithin==="function"){
        tex.push(...math.startup.document.getMathItemsWithin([node]).map(item=>item.math));
      }else if (math?.startup?.document?.math) {
        for (const item of math.startup.document.math)
          if (node.contains(item.typesetRoot)) tex.push(item.math);
      }
      clone.querySelectorAll('script,.MathJax,.MathJax_Display,mjx-container,.MJX_Assistive_MathML').forEach(e => e.remove());
      regions[id] = {text: clone.textContent.replace(/\s+/g, " ").trim(), tex};
    }
    const canvases=[...document.querySelectorAll("canvas")].map((e,index)=>{
      let pixels;try{pixels=e.toDataURL();}catch{pixels="TAINTED";}
      return {id:e.id||index,width:e.width,height:e.height,pixels};
    });
    if(canvases.length)regions.__canvases=canvases;
    return regions;
  });
}
async function settle(page) {
  await page.waitForLoadState("load", {timeout: 20000}).catch(() => {});
  await page.evaluate(async () => {
    const math = window.MathJax;
    const typeset = async () => {
      if (math?.Hub?.Queue) await new Promise(resolve => math.Hub.Queue(["Typeset", math.Hub, document.body], resolve));
      else if (math?.typesetPromise) { await math.startup?.promise; await math.typesetPromise(); }
    };
    await Promise.race([typeset(), new Promise(resolve => setTimeout(resolve, 12000))]);
  });
}
async function screenshot(page, options) {
  const figures=await page.locator("[data-tikz-example]").count();
  if(figures)await page.waitForFunction(expected=>document.querySelectorAll(".g4-figure svg.tikzjax").length>=expected,figures,{timeout:170000});
  await page.waitForFunction(() => {
    const message=document.getElementById("MathJax_Message");
    return !message || getComputedStyle(message).display==="none" || !message.textContent.trim();
  }, null, {timeout:12000});
  await page.evaluate(() => window.scrollTo({top:0,left:0,behavior:"instant"}));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.screenshot(options);
}
async function inspect(browser, base, row, width, seed) {
  const context = await browser.newContext({viewport:{width,height:900}, reducedMotion:"reduce"});
  await context.addInitScript(seed => {
    let state = seed >>> 0;
    Math.random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
    try { localStorage.removeItem("desumaths.apparence"); } catch {}
  }, seed);
  const page = await context.newPage();
  const record = {route: row.route, family: row.family, width, seed, errors:[], baselineErrors:[], baselineFailedRequests:[], newErrors:[], failedRequests:[], evidence:[], themes:[], state:"NON_TESTE"};
  let currentErrors = record.baselineErrors, phase = "baseline";
  const requestPhase = new WeakMap();
  page.on("request", request => requestPhase.set(request, phase));
  page.on("pageerror", e => currentErrors.push(e.message));
  page.on("console", message => { if (message.type() === "error") currentErrors.push(message.text()); });
  page.on("requestfailed", request => {
    const error = request.failure()?.errorText;
    if (error === "net::ERR_ABORTED") return;
    (requestPhase.get(request) === "baseline" ? record.baselineFailedRequests : record.failedRequests)
      .push({url:request.url(),error});
  });
  const route = row.route.split("/").map(encodeURIComponent).join("/");
  async function visit(prefix) {
    await page.goto(base + prefix + route, {waitUntil:"domcontentloaded",timeout:30000});
    if (phase === "migrated") {
      await page.waitForLoadState("load", {timeout:20000}).catch(() => {});
      const beforeManualTypeset = await snapshot(page);
      const needsMath = /\\\\[a-zA-Z]|\$/.test(JSON.stringify(beforeManualTypeset));
      if (needsMath) {
        try {
          await page.waitForFunction(() => document.querySelectorAll("mjx-container,.MathJax").length > 0, null, {timeout:12000});
        } catch { record.newErrors.push("AUTOMATIC_MATH_RENDERING_UNAVAILABLE"); }
      }
      record.automaticMathRendered = await page.locator("mjx-container,.MathJax").count();
    }
    await settle(page);
    const initial = await snapshot(page);
    async function reveal() {
      for (const id of ["solutions", "correction"]) {
        const button = page.locator("#" + id);
        if (await button.count() && await button.isVisible()) { await button.click(); await settle(page); }
      }
    }
    await reveal();
    const revealed = await snapshot(page);
    const restart = page.locator("#recommencer");
    let restarted = null, restartVisibility = null;
    if (await restart.count() && await restart.isVisible()) {
      // Normalize only the typesetting lifecycle of the source witness too;
      // its original generator and correction still produce every compared expression.
      await page.evaluate(()=>{
        if(typeof window.MathJax?.typesetClear==="function")
          window.MathJax.typesetClear(["enonce","enonce2","solution","correctiond"].map(id=>document.getElementById(id)).filter(Boolean));
      });
      await restart.click(); await settle(page);
      restarted = await snapshot(page);
      restartVisibility = await page.evaluate(() => ["solution","correctiond"].map(id => {
        const e=document.getElementById(id);
        return e ? {id,hidden:e.hidden,display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility} : null;
      }));
      await reveal();
    }
    if(all&&phase==="baseline"&&row.pedagogy?.exercise){
      record.beforeEvidence=hash(row.route)+"-"+width+"-"+seed+"-before.jpg";
      await screenshot(page,{path:path.join(out,record.beforeEvidence),fullPage:true,type:"jpeg",quality:55});
    }
    return {initial, revealed, restarted, restartVisibility};
  }
  try {
    const baseline = await visit("/dist/refonte-source/");
    record.baselineMathRendered = await page.locator("mjx-container,.MathJax").count();
    currentErrors = record.errors; phase = "migrated";
    const migrated = await visit("/dist/web/");
    if (JSON.stringify(baseline) !== JSON.stringify(migrated))
      record.newErrors.push("SEEDED_CONTENT_DIFFERENCE");
    record.contentEqual = JSON.stringify(baseline) === JSON.stringify(migrated);
    record.p7=await p7.structural(page,row,width);
    record.newErrors.push(...(record.p7.errors||[]));
    record.newErrors.push(...record.errors.filter(e => !record.baselineErrors.includes(e)));
    const localLinks = await page.locator("a[href],link[href],script[src],img[src]").evaluateAll(nodes =>
      nodes.map(node => node.href || node.src).filter(url => url && new URL(url, location.href).origin === location.origin));
    record.missingLinks = [...new Set(localLinks)].filter(url => {
      const file = path.resolve(ROOT, "." + decodeURIComponent(new URL(url).pathname));
      return !fs.existsSync(file);
    });
    if (record.missingLinks.length) record.newErrors.push("MISSING_LOCAL_LINK:" + record.missingLinks.join(","));
    const mathRequired = /\\\\[a-zA-Z]|\$/.test(JSON.stringify(migrated)); // diagnostic only
    record.mathRendered = await page.locator("mjx-container,.MathJax").count();
    record.mathRequired = mathRequired;
    if (mathRequired && record.mathRendered === 0) record.newErrors.push("MATH_RENDERING_UNAVAILABLE");
    const scrollers=page.locator(".refonte-scrollable");
    record.keyboardScrollTested=false;
    for(let i=0;i<await scrollers.count();i++){
      const region=scrollers.nth(i);
      if(!await region.isVisible() || !await region.evaluate(e=>e.scrollWidth>e.clientWidth+2))continue;
      await region.evaluate(e=>{e.scrollLeft=0;e.focus();});
      await page.keyboard.press("ArrowRight");
      try { await page.waitForFunction(e=>e.scrollLeft>0,await region.elementHandle(),{timeout:2000}); }
      catch { record.newErrors.push("MATH_KEYBOARD_SCROLL_UNAVAILABLE"); }
      record.keyboardScrollEvidence=await region.evaluate(e=>({
        tag:e.tagName,id:e.id,overflowX:getComputedStyle(e).overflowX,
        scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollLeft:e.scrollLeft,
        focused:document.activeElement===e
      }));
      await region.evaluate(e=>{e.scrollLeft=0;e.blur();});
      record.keyboardScrollTested=true;break;
    }
    const selector = page.locator(".refonte-theme select");
    if (await selector.count() !== 1) record.newErrors.push("THEME_SELECTOR_MISSING");
    else {
      for (const theme of ["cahier", "clair", "sombre"]) {
        await selector.selectOption(theme);
        const metrics = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          viewport: innerWidth, scroll: document.documentElement.scrollWidth,
          columns: document.querySelector(".exercice-colonnes") ? getComputedStyle(document.querySelector(".exercice-colonnes")).gridTemplateColumns : null,
          legacyHeadingBottom: document.querySelector(".refonte-legacy .dm-heading")?.getBoundingClientRect().bottom ?? null,
          statementTop: document.querySelector(".refonte-legacy .refonte-enonce")?.getBoundingClientRect().top ?? null
        }));
        if (metrics.theme !== theme) record.newErrors.push("THEME_NOT_APPLIED:" + theme);
        if (metrics.legacyHeadingBottom !== null && metrics.statementTop !== null && metrics.legacyHeadingBottom > metrics.statementTop + 2) record.newErrors.push("TITLE_AFTER_STATEMENT:" + theme);
        if (metrics.scroll > width + 2) record.newErrors.push("PAGE_OVERFLOW:" + theme + ":" + metrics.scroll);
        const name = hash(row.route) + "-" + width + "-" + seed + "-" + theme + ".jpg";
        await screenshot(page,{path:path.join(out,name),fullPage:true,type:"jpeg",quality:55});
        record.evidence.push(name); record.themes.push(metrics);
        const p7Theme=await p7.theme(page,row,theme,{out,width,seed,captureProjection:!all});
        if(p7Theme){(record.p7.themes ||= []).push(p7Theme);record.newErrors.push(...p7Theme.errors);}
      }
      // A new document must restore the explicit preference.
      await page.reload({waitUntil:"domcontentloaded"});
      await settle(page);
      // The initialization script deliberately isolates seeds and storage between documents;
      // persistence is checked without this script in a separate context below.
    }
    record.state = record.newErrors.length ? "REGRESSION" :
      (record.errors.length || record.failedRequests.length ? "EXCEPTION_DEPENDANCE_OU_SOURCE" : "CONTROLES_AUTOMATIQUES_OK");
  } catch (error) {
    record.state = "EXCEPTION_NAVIGATEUR"; record.newErrors.push(error.message);
    await page.screenshot({path:path.join(out,hash(row.route)+"-"+width+"-"+seed+"-failure.jpg"),fullPage:true,type:"jpeg",quality:55}).catch(() => {});
  } finally { await context.close(); }
  fs.writeFileSync(path.join(out,hash(row.route)+"-"+width+"-"+seed+".json"), JSON.stringify(record,null,2)+"\n");
  console.log(JSON.stringify({route:record.route,width,seed,state:record.state,newErrors:record.newErrors,errors:record.errors,baselineErrors:record.baselineErrors,failedRequests:record.failedRequests,keyboardScrollEvidence:record.keyboardScrollEvidence}));
  return record;
}
(async () => {
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({channel:"chrome",headless:true});
  const records = [];
  const browserVersion = browser.version();
  try {
    const tasks = rows.flatMap(row => [390,1280].flatMap(width => (all ? [7919] : [7919,15838]).map(seed => ({row,width,seed}))));
    let index = 0;
    await Promise.all(Array.from({length:4},async () => {
      while (index < tasks.length) { const task = tasks[index++]; records.push(await inspect(browser,base,task.row,task.width,task.seed)); }
    }));
    const context = await browser.newContext({viewport:{width:1280,height:900},reducedMotion:"reduce"});
    const page = await context.newPage();
    await page.goto(base+"/dist/web/index.html",{waitUntil:"domcontentloaded"});
    await settle(page);
    await page.locator(".refonte-theme select").selectOption("sombre");
    await page.reload({waitUntil:"domcontentloaded"});
    if (await page.locator(".refonte-theme select").inputValue() !== "sombre") throw new Error("THEME_PERSISTENCE_FAILURE");
    await page.locator(".refonte-projection input").check();
    await page.reload({waitUntil:"domcontentloaded"});
    if(!await page.locator(".refonte-projection input").isChecked())throw new Error("P7_PROJECTION_PERSISTENCE_FAILURE");
    await page.locator(".refonte-projection input").uncheck();
    await page.goto(base+"/dist/web/2nde/Equations/Equationsdegre1/Equationsdegre1.html",{waitUntil:"load"});
    await settle(page);
    for(const id of ["solutions","correction"]){await page.locator("#"+id).click();await settle(page);}
    // This click deliberately uses only the production lifecycle handler.
    await page.locator("#recommencer").click();await settle(page);
    const nativeExpected=await page.evaluate(()=>{
      const v=DesumathsValidators,e=v.expected("finite-set",DesumathsPedagogy.mathSources(document.getElementById("solution")));
      return e?.length===1?v.sample("scalar",e[0]):null;
    });
    if(nativeExpected===null)throw new Error("P7_NATIVE_RESTART_EXPECTED_UNAVAILABLE");
    await page.locator("#reponse-eleve").fill(nativeExpected);
    await page.locator("#verifier-reponse").click();
    if(!await page.locator("#retour-reponse").evaluate(e=>e.classList.contains("succes")))throw new Error("P7_NATIVE_RESTART_CURRENT_ANSWER");
    await page.locator("#recommencer").click();await settle(page);
    if(await page.locator("#reponse-eleve").inputValue()||await page.locator("#retour-reponse").textContent())throw new Error("P7_NATIVE_RESTART_INPUT_NOT_RESET");
    console.log("P7_NATIVE_RESTART_OK="+JSON.stringify({currentAnswerAccepted:true,inputAndFeedbackReset:true}));
    await page.goto(base+"/dist/web/apercu-p7.html",{waitUntil:"load"});
    const count=await page.locator("li:not([hidden])").count();
    if(count!==manifest.pages.filter(r=>r.pedagogy?.exercise).length)throw new Error("P7_PREVIEW_EXERCISE_COUNT");
    await page.locator("#p7-search").fill("Equationsdegre1.html");
    if(await page.locator("li:not([hidden])").count()!==1)throw new Error("P7_PREVIEW_FILTER");
    await page.locator("li:not([hidden]) a").click();
    await page.waitForSelector('main[data-p7-contract="reference"]');
    await page.goBack({waitUntil:"load"});
    await page.locator("#p7-search").fill("");
    await page.locator("#p7-only-exercises").uncheck();
    if(await page.locator("li:not([hidden])").count()!==manifest.pages.length)throw new Error("P7_PREVIEW_FULL_INVENTORY");
    if (!all) {
      await context.addInitScript(() => {
        let state=7919;
        Math.random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
      });
      const representative = [...new Map(changed.map(row=>[row.family,row])).values()];
      for(const route of ["2nde/Equations/Equations produits/Equationsproduits.html","Serveur Latex/latex_javascript.html","1ST/Suites/Suites arithmetiques/Calcul de raison/Suites arithmetique calcul de raison.html"]){
        const row=changed.find(row=>row.route===route);
        if(row&&!representative.some(r=>r.route===route))representative.push(row);
      }
      for(let index=0;index<representative.length;index++){
        const row=representative[index];
        console.log("REFONTE_REVIEW_META="+JSON.stringify({index,route:row.route,family:row.family}));
        for(const [width,name] of [[1280,"DESKTOP"],[390,"MOBILE"]]){
          await page.setViewportSize({width,height:800});
          await page.goto(base+"/dist/web/"+row.route.split("/").map(encodeURIComponent).join("/"),{waitUntil:"domcontentloaded"});
          await settle(page);
          const select=page.locator(".refonte-theme select");
          if(await select.count())await select.selectOption("cahier");
          for(const id of ["solutions","correction"]){
            const button=page.locator("#"+id);
            if(await button.count()&&await button.isVisible()){await button.click();await settle(page);}
          }
          const bytes=await screenshot(page,{path:path.join(out,"review-"+index+"-"+name.toLowerCase()+".jpg"),fullPage:true,type:"jpeg",quality:30});
          console.log("REFONTE_REVIEW_IMAGE_"+index+"_"+name+"="+bytes.toString("base64"));
        }
      }
    }
    await context.close();
    if(all)await p7.sheets(browser,ROOT,manifest,records);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
  const summary = {automaticAcceptance:false,visualReview:"ATTENTE_INSPECTION",browserVersion,nodeVersion:process.version,mode:all?"batch":"samples",structures:groups.size,
    routes:rows.length,cases:records.length,regressions:records.filter(r=>r.newErrors.length).length,
    inheritedExceptions:records.filter(r=>r.state==="EXCEPTION_DEPENDANCE_OU_SOURCE").length,records};
  fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(summary,null,2)+"\n");
  console.log("REFONTE_BROWSER_SUMMARY="+JSON.stringify({...summary,records:undefined}));
  if (summary.regressions) process.exitCode = 1;
})().catch(error => { console.error(error.stack || error); process.exitCode=1; server.close(); });
