"use strict";
// Lexical edits only: never serialize the historical DOM or rewrite script bodies.
const VERSION = "decembre-2026-p7-v4";
const {classify} = require("../../renderer/components/refonte/catalog.js");
// Reviewed existing layout CSS retained verbatim; new variants remain exceptions.
const REVIEWED_LAYOUT_STYLES = new Set(["\n*,*::before,*::after{box-sizing:border-box}\nhtml{overflow-x:hidden}body{margin:0;min-width:0;background:#faf6ee;color:#19253d;font-family:Arial,sans-serif;padding:clamp(14px,3vw,40px)}\nbody::before{content:\"DESUMATHS · PREMIÈRE TECHNOLOGIQUE\";display:block;font-size:.8rem;font-weight:800;letter-spacing:.1em;color:#a92840;margin-bottom:10px}\nbody::after{content:\"Desumaths · Fonctions de degré 2\";display:block;margin:34px 0 0;padding:20px 0;border-top:1px solid #d8dce6;color:#4c5970;font-size:.9rem}\n.container-fluid{max-width:1180px;margin:0 auto 22px;padding:0}\n#enonces.card{width:100%!important;max-width:100%;border:1px solid #d8dce6;border-radius:18px;overflow:hidden;background:#fffefa;box-shadow:0 8px 28px #1725400c}\n#BouleMath{display:none}\n.card-body{padding:clamp(18px,3vw,32px);font-size:1.08rem;line-height:1.85;overflow-x:auto}\n.card-text{margin:0}#enonce,#enonce2{max-width:100%;overflow-x:auto;overflow-wrap:anywhere}\nbutton.btn{font:700 .95rem/1.4 Arial,sans-serif;border:0;border-radius:11px;background:#1d2b47;color:white;min-height:46px;padding:13px 17px;margin:6px 8px 6px 0;cursor:pointer;white-space:normal;text-align:left}\nbutton.btn:hover{background:#344867;color:white}#recommencer{background:#aa263f}#recommencer:hover{background:#8b1f33}\n#solution,#correctiond{max-width:1180px;min-width:0;overflow-x:auto;overflow-wrap:anywhere;margin:12px auto;padding:clamp(16px,3vw,28px);border:1px solid #e2d6c5;border-left:4px solid #b02d46;border-radius:12px;background:#fff9ee;line-height:1.85}\n#correctiond{background:#f8faff;border-color:#d8e1ed;border-left-color:#577498}\ncanvas{display:block;max-width:100%;height:auto}\n.MathJax_Display{max-width:100%;overflow-x:auto;overflow-y:hidden}\nbutton:focus-visible{outline:3px solid #b42c48;outline-offset:3px}\n@media(max-width:600px){body{padding:12px}.card-body{padding:16px}button.btn{display:block;width:100%;margin:8px 0}#solution,#correctiond{padding:14px}}\n","\n/* Desumaths : habillage responsive, sans changement des exercices ni des scripts */\n*,*::before,*::after{box-sizing:border-box}\nhtml{overflow-x:hidden}\nbody{margin:0;min-width:0;padding:clamp(14px,3vw,38px);background:#f7f5ef;color:#192943;font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;line-height:1.6}\nbody::before{content:\"DESUMATHS · PREMIÈRE TECHNOLOGIQUE · SUITES\";display:block;max-width:1080px;margin:0 auto 18px;color:#a12844;font-size:.78rem;font-weight:800;letter-spacing:.1em}\n.container-fluid{max-width:1080px;margin:0 auto;padding:0}\n#enonces.card{width:100%!important;max-width:100%;margin:0 0 20px;border:1px solid #d7dce6;border-radius:18px;background:#fff;box-shadow:0 10px 28px #17274012;overflow:hidden}\n#BouleMath{display:none}\n.card-body{padding:clamp(18px,3vw,34px);font-size:1.1rem;line-height:1.8;overflow-x:auto}\n.card-text{margin:0}#enonce{overflow-wrap:anywhere;max-width:100%}\nbutton.btn{min-height:46px;padding:12px 18px;margin:6px 8px 6px 0;border:0;border-radius:10px;background:#203b60;color:#fff;font:700 .96rem/1.35 system-ui,sans-serif;cursor:pointer;white-space:normal;text-align:center}\nbutton.btn:hover{background:#31577f;color:#fff}#recommencer{background:#a32945}#recommencer:hover{background:#85213a}\n#solution,#correctiond{max-width:100%;min-width:0;margin:12px 0 18px;padding:clamp(16px,3vw,28px);border:1px solid #dfd9cd;border-left:4px solid #a32945;border-radius:12px;background:#fffaf1;overflow-x:auto;overflow-wrap:anywhere;line-height:1.8}\n#correctiond{background:#f4f8ff;border-color:#d4dfed;border-left-color:#456b99}\n.MathJax_Display{max-width:100%;overflow-x:auto;overflow-y:hidden}\nbutton:focus-visible,a:focus-visible{outline:3px solid #bd3150;outline-offset:3px}\n@media(max-width:600px){body{padding:12px}.card-body{padding:16px}button.btn{display:block;width:100%;margin:8px 0}#solution,#correctiond{padding:14px}}\n"]);
REVIEWED_LAYOUT_STYLES.add("\n/* Desumaths — habillage uniquement, sans changement du moteur historique. */\n:root{color-scheme:light;--ink:#192d3a;--accent:#146d78;--line:#c7d9db;--paper:#f5f8f7}\n*{box-sizing:border-box}html{overflow-x:hidden}body{margin:0;background:linear-gradient(150deg,#eaf4f2,#f8f5ed);color:var(--ink);font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;line-height:1.55;min-height:100vh}\n.dm-layout{width:min(100% - 2rem,900px);margin:0 auto;padding:2rem 0 3rem}\n.dm-heading{padding:1.35rem 1.6rem;margin-bottom:1.4rem;border-radius:1.25rem;background:#173d47;color:#fff}\n.dm-heading p{margin:0 0 .3rem;letter-spacing:.13em;text-transform:uppercase;font-size:.76rem;font-weight:700;color:#a7e5de}\n.dm-heading h1{margin:0;font-size:clamp(1.5rem,4vw,2.25rem);line-height:1.2;font-weight:750}\n.dm-layout #enonces.card{width:100%!important;max-width:100%;overflow:hidden;border:1px solid var(--line);border-radius:1.25rem;box-shadow:0 12px 28px #163d4517;background:#fff}\n.dm-layout #BouleMath{width:100%;height:clamp(110px,20vw,170px);object-fit:cover;object-position:center;display:block}\n.dm-layout .card-body{padding:clamp(1rem,3vw,1.7rem)}\n.dm-layout #enonce{font-size:clamp(1.05rem,2.5vw,1.25rem);overflow-wrap:anywhere}\n.dm-layout .btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;max-width:100%;white-space:normal;text-align:center;border-radius:.8rem;padding:.75rem 1.1rem;margin:.8rem .5rem .1rem 0;background:var(--accent);color:white;border:2px solid var(--accent);font-weight:650;line-height:1.3;cursor:pointer}\n.dm-layout #recommencer{background:#fff;color:var(--ink);border-color:var(--line)}\n.dm-layout #accueil,.dm-layout #MenuSeconde,.dm-layout #MenuSecondeEquations{background:#e4efef;color:#153b43;border-color:#c7dcde}\n.dm-layout button:hover{filter:brightness(.92)}\n.dm-layout button:focus-visible{outline:3px solid #f59e0b;outline-offset:3px}\n.dm-layout #solution,.dm-layout #correctiond{display:none;background:#fff;border:1px solid var(--line);border-left:5px solid var(--accent);border-radius:.7rem;margin:.7rem 0 1rem;padding:1rem;overflow-x:auto;max-width:100%;overflow-wrap:anywhere}\n.dm-layout .MathJax_Display{max-width:100%;overflow-x:auto;overflow-y:hidden}\n@media(max-width:540px){.dm-layout{width:min(100% - 1rem,900px);padding:1rem 0 2rem}.dm-heading{padding:1.1rem}.dm-layout .btn{display:flex;width:100%;margin:.65rem 0}.dm-layout #enonces.card{border-radius:1rem}}\n@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}\n");
const RAW = new Set(["script", "style", "textarea", "title"]);
function attributes(raw) {
  const values = {};
  const name = /^<\s*[^\s/>]+/.exec(raw);
  if (!name) return values;
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  pattern.lastIndex = name[0].length;
  let m;
  while ((m = pattern.exec(raw))) {
    const key = m[1].toLowerCase();
    if (Object.hasOwn(values, key)) throw new Error("DUPLICATE_ATTRIBUTE:" + key);
    values[key] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return values;
}
function tokenize(html) {
  const result = [];
  let pos = 0;
  while (pos < html.length) {
    const start = html.indexOf("<", pos);
    if (start < 0) break;
    if (html.startsWith("<!--", start)) {
      const end = html.indexOf("-->", start + 4);
      if (end < 0) throw new Error("UNCLOSED_COMMENT");
      pos = end + 3;
      continue;
    }
    const match = /^<\s*(\/?)\s*([a-z][a-z0-9:-]*)\b/i.exec(html.slice(start));
    if (!match) { pos = start + 1; continue; }
    let quote = null, end = start + match[0].length;
    for (; end < html.length; end++) {
      const char = html[end];
      if (quote) { if (char === quote) quote = null; }
      else if (char === "'" || char === '"') quote = char;
      else if (char === ">") break;
    }
    if (end === html.length) throw new Error("UNCLOSED_TAG");
    const raw = html.slice(start, end + 1);
    const token = {name: match[2].toLowerCase(), closing: Boolean(match[1]),
      start, end: end + 1, raw, attrs: match[1] ? {} : attributes(raw)};
    result.push(token);
    pos = end + 1;
    if (!token.closing && RAW.has(token.name)) {
      const close = new RegExp("<\\/\\s*" + token.name + "\\s*>", "ig");
      close.lastIndex = pos;
      const ending = close.exec(html);
      if (!ending) throw new Error("UNCLOSED_RAW:" + token.name);
      result.push({name: token.name, closing: true, start: ending.index,
        end: close.lastIndex, raw: ending[0], attrs: {}});
      pos = close.lastIndex;
    }
  }
  return result;
}
function analyze(html, route) {
  const tags = tokenize(html), opening = tags.filter(t => !t.closing);
  const ids = opening.filter(t => Object.hasOwn(t.attrs, "id")).map(t => t.attrs.id);
  if (new Set(ids).size !== ids.length) throw new Error("DUPLICATE_ID");
  const count = (name, closing) => tags.filter(t => t.name === name && t.closing === closing).length;
  if (count("head", false) !== 1 || count("head", true) !== 1 ||
      count("body", false) !== 1 || count("body", true) !== 1) throw new Error("DOCUMENT_STRUCTURE");
  const resources = opening.flatMap(t => ["href", "src"].filter(k => t.attrs[k])
    .map(k => ({tag: t.name, attribute: k, value: t.attrs[k]})));
  const scripts = tags.filter(t => t.name === "script" && !t.closing).map(t => {
    const end = tags.find(x => x.name === "script" && x.closing && x.start >= t.end);
    return html.slice(t.start, end.end);
  });
  const classes = new Set(opening.flatMap(t => (t.attrs.class || "").split(/\s+/)));
  let family = "custom";
  if (route === "index.html") family = "home";
  else if (ids.includes("titre-menu")) family = "menu";
  else if (classes.has("exercice-layout")) family = "native-r14";
  else if (classes.has("exercise-layout")) family = "native-preview";
  else if (classes.has("g4-main")) family = "laboratory";
  else if (ids.includes("compilebtn") && ids.includes("pdfbox")) family = "latex-workshop";
  else if (["enonces", "enonce", "tablo"].every(id => ids.includes(id)) && !ids.includes("solutions")) family = "legacy-table";
  else if (classes.has("dm-layout") && !ids.includes("enonces")) family = "native-dm";
  else if (ids.includes("enonces") && ["enonce", "solutions", "solution", "correction", "correctiond", "recommencer"].every(id => ids.includes(id)))
    family = classes.has("dm-vintage") ? "legacy-styled" : "legacy";
  const titleStart=tags.find(t=>t.name==="title"&&!t.closing),titleEnd=tags.find(t=>t.name==="title"&&t.closing);
  const sourceTitle=titleStart&&titleEnd?html.slice(titleStart.end,titleEnd.start):"";
  return {route, family, sourceTitle, ids, resources, scripts, tags,
    graphics: opening.filter(t => ["canvas", "svg", "iframe"].includes(t.name)).map(t => t.name)};
}
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function elementEnd(tags, token) {
  let depth = 0;
  for (const t of tags.filter(t => t.start >= token.start)) {
    if (t.name !== token.name) continue;
    depth += t.closing ? -1 : 1;
    if (depth === 0) return t.end;
  }
  throw new Error("UNBALANCED_ELEMENT:" + token.name);
}
function transform(html, route) {
  if (!route || route.startsWith("/") || route.split("/").some(p => !p || p === "." || p === "..") || route.includes("\\"))
    throw new Error("INVALID_ROUTE");
  const before = analyze(html, route);
  if (before.tags.some(t => t.attrs["data-refonte"] === VERSION))
    return {html, family: before.family, changed: false, edits: []};
  if (before.tags.some(t => Object.hasOwn(t.attrs, "data-refonte"))) throw new Error("OTHER_MIGRATION_VERSION");
  if (["custom", "legacy-styled"].includes(before.family))
    return {html, family: before.family, changed: false, edits: []};
  const body = before.tags.find(t => t.name === "body" && !t.closing);
  const endBody = before.tags.find(t => t.name === "body" && t.closing);
  const prefix = "../".repeat(route.split("/").length - 1);
  const edits = [], dependencyChanges = [];
  function add(start, end, replacement) {
    const existing = edits.find(e => e.start === start && e.end === end);
    if (existing && start === end) existing.replacement += replacement;
    else edits.push({start, end, old: html.slice(start, end), replacement});
  }
  // Dependency-only repairs. All generator files and inline math remain untouched.
  const polyfill = t => t.name === "script" && !t.closing && /^https:\/\/polyfill\.io\//i.test(t.attrs.src || "");
  const mathjax2 = t => t.name === "script" && !t.closing &&
    /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/mathjax\/2\.7\.1\/MathJax\.js$/i.test(t.attrs.src || "");
  const stripAsync = raw => raw.replace(/\sasync(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=\s|>)/i, "");
  for (const tag of before.tags) {
    if (polyfill(tag)) {
      add(tag.start, elementEnd(before.tags, tag), "<!-- Historical polyfill retained in renderer source; native ES support in target browsers. -->");
      dependencyChanges.push({kind:"obsolete-polyfill", previous:tag.attrs.src});
    } else if (mathjax2(tag) && Object.hasOwn(tag.attrs, "async")) {
      add(tag.start, tag.end, stripAsync(tag.raw));
      dependencyChanges.push({kind:"mathjax-loading-order", source:tag.attrs.src});
    } else if (tag.name === "script" && !tag.closing && Object.hasOwn(tag.attrs, "async") &&
        ["Scriptfacteurcommun.js", "latex.js", "compilateur.js"].includes(tag.attrs.src)) {
      add(tag.start, tag.end, stripAsync(tag.raw));
      dependencyChanges.push({kind:"local-dependency-loading-order", source:tag.attrs.src});
    } else if (tag.name === "img" && tag.attrs.id === "BouleMath" &&
        /^https:\/\/images\.assetsdelivery\.com\//i.test(tag.attrs.src || "")) {
      const replacement = prefix + "assets/mascotte/christophe-12-poses.avif";
      add(tag.start, tag.end, tag.raw.replace(/\bsrc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, 'src="' + replacement + '"'));
      dependencyChanges.push({kind:"decorative-image-local", previous:tag.attrs.src, replacement});
    }
  }
  const prototypeNotice = '<aside class="refonte-notice" aria-label="Page historique"><strong>Ancien prototype incomplet.</strong> Cette page conserve des cellules provisoires ; elle ne constitue pas un exercice validé. Retrouvez les exercices disponibles depuis l’accueil.</aside>';
  if(before.family==="latex-workshop" && !before.ids.includes("latex-source"))
    add(body.end,body.end,'\n<aside class="refonte-notice" aria-label="Atelier historique"><strong>Document historique.</strong> Sa compilation complète dans le navigateur reste à vérifier. <a href="'+prefix+'Serveur%20Latex/latex_javascript.html">Ouvrir l’atelier LaTeX</a>.</aside>\n');
  const legacy = ["legacy", "legacy-table"].includes(before.family);
  if (legacy) {
    if (Object.keys(body.attrs).length) throw new Error("BODY_ATTRIBUTES_REQUIRE_REVIEW");
    // Only the small historical table rules have a known non-layout scope.
    for (const style of before.tags.filter(t => t.name === "style" && !t.closing)) {
      const close = before.tags.find(t => t.name === "style" && t.closing && t.start >= style.end);
      if (!/^\s*table,th,td\s*\{[^{}]*\}\s*$/.test(html.slice(style.end, close.start)) &&
          !REVIEWED_LAYOUT_STYLES.has(html.slice(style.end, close.start)))
        throw new Error("INLINE_STYLE_REQUIRE_REVIEW");
    }
    const titleStart = before.tags.find(t => t.name === "title" && !t.closing);
    const titleEnd = before.tags.find(t => t.name === "title" && t.closing);
    if (!titleStart || !titleEnd) throw new Error("MISSING_TITLE");
    const title = html.slice(titleStart.end, titleEnd.start).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    for (const main of before.tags.filter(t => t.name === "main")) {
      add(main.start, main.end, main.raw.replace(/^<(\s*\/?\s*)main\b/i, "<$1div"));
    }
    const intro = before.tags.some(t => t.name === "h1" && !t.closing) ? "" :
      '<header class="exercice-intro"><h1>' + title + '</h1></header>';
    add(body.start, body.end, '<body class="dm-vintage dm-refonte">\n' +
      '<a class="dm-vintage-skip" href="#enonces">Aller directement à l’exercice</a>\n' +
      '<header class="entete"><a class="marque" href="' + prefix + 'index.html">Desum<span class="marque-accent">@</span>ths</a></header>\n' +
      '<main class="exercice-layout refonte-legacy' + (before.family === "legacy-table" ? ' refonte-table' : '') + '">' + intro + (before.family==="legacy-table" ? prototypeNotice : "") + '<div class="exercice-colonnes">\n');
    const byId = id => before.tags.find(t => t.attrs.id === id);
    const statement = byId("enonces"), solution = byId("solutions"), answer = byId("solution"),
      correction = byId("correction"), detail = byId("correctiond");
    if (statement.name !== "div") throw new Error("UNSUPPORTED_STATEMENT");
    const wrappers = [[statement, statement, "exercice-feuille refonte-enonce", "Énoncé"]];
    if (before.family === "legacy") {
      if (solution.name !== "button" || answer.name !== "div" ||
          correction.name !== "button" || detail.name !== "div") throw new Error("UNSUPPORTED_CONTROL_STRUCTURE");
      if (!(elementEnd(before.tags, statement) <= solution.start &&
            elementEnd(before.tags, solution) <= answer.start &&
            elementEnd(before.tags, answer) <= correction.start &&
            elementEnd(before.tags, correction) <= detail.start)) throw new Error("UNEXPECTED_CONTROL_ORDER");
      wrappers.push([solution, answer, "panneau-reponse refonte-solution", "Solution"],
        [correction, detail, "panneau-reponse refonte-correction", "Correction détaillée"]);
    }
    for (const [first, last, classes, heading] of wrappers) {
      // A section cannot span a closing container inherited from the source.
      if (first !== last && before.tags.some(t => t.closing && t.name === "div" &&
          t.start >= elementEnd(before.tags, first) && t.end <= last.start))
        throw new Error("CROSS_CONTAINER_CONTROL");
      add(first.start, first.start, '<section class="' + classes + '"><h2>' + heading + '</h2>\n');
      add(elementEnd(before.tags, last), elementEnd(before.tags, last), "\n</section>");
    }
    add(endBody.start, endBody.start, "\n</div></main>\n");
  }
  const endHead = before.tags.find(t => t.name === "head" && t.closing);
  const viewport = before.tags.some(t => t.name === "meta" && (t.attrs.name || "").toLowerCase() === "viewport") ? "" :
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n';
  const baseCss = legacy ?
    '<link rel="stylesheet" href="' + prefix + 'StylesIndex.css">\n' +
    '<link rel="stylesheet" href="' + prefix + 'StylesLegacy.css">\n' +
    '<link rel="stylesheet" href="' + prefix + '2nde/Equations/Equationsdegre1/Styleexos-desumaths.css">\n' +
    '<link rel="stylesheet" href="' + prefix + '2nde/Equations/Equations produits/Styleexos-r14.css">\n' : before.resources.some(r => /StylesIndex\.css(?:[?#]|$)/.test(r.value)) ? "" : '<link rel="stylesheet" href="' + prefix + 'StylesIndex.css">\n';
  add(endHead.start, endHead.start, viewport + baseCss +
    '<link rel="stylesheet" data-refonte="' + VERSION + '" href="' + prefix + 'components/refonte/refonte.css">\n' +
    '<script defer src="' + prefix + 'components/refonte/runtime.js"></script>\n');
  const pedagogy = classify(route,before);
  if(pedagogy.exercise) {
    const startHead=before.tags.find(t=>t.name==="head"&&!t.closing);
    add(startHead.end,startHead.end,'\n<script data-p7-module="true" src="'+prefix+'components/refonte/capture-math.js"></script>\n');
    const hasReferenceCss=before.resources.some(r=>/Styleexos-desumaths\.css(?:[?#]|$)/.test(r.value));
    const extra=(hasReferenceCss||legacy?"":'<link rel="stylesheet" href="'+prefix+'2nde/Equations/Equationsdegre1/Styleexos-desumaths.css">\n')+
      '<link rel="stylesheet" href="'+prefix+'components/refonte/p7.css">\n';
    const modules=[];
    if(!before.resources.some(r=>/equation-core\.js(?:[?#]|$)/.test(r.value)))
      modules.push("2nde/Equations/Equationsdegre1/equation-core.js");
    modules.push("components/refonte/catalog.js","components/refonte/validators.js","components/refonte/pedagogy.js");
    add(endHead.start,endHead.start,extra+modules.map(src=>
      '<script defer data-p7-module="true"'+(src.endsWith("pedagogy.js")?
        ' data-route="'+escapeHtml(route)+'" data-exercise="'+escapeHtml(JSON.stringify(pedagogy))+'"':"")+
      ' src="'+prefix+src+'"></script>\n').join(""));
  }
  let output = html;
  for (const edit of [...edits].sort((a, b) => b.start - a.start))
    output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end);
  const after = analyze(output, route);
  const retainedScripts = after.scripts.filter(s => !s.includes('src="' + prefix + 'components/refonte/runtime.js"') && !s.includes('data-p7-module="true"'));
  const protectedScripts = before.scripts.filter(s => !/^<script\b[^>]*src=["']https:\/\/polyfill\.io\//i.test(s))
    .map(s => /^<script\b[^>]*src=["'](?:https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/mathjax\/2\.7\.1\/MathJax\.js|Scriptfacteurcommun\.js|latex\.js|compilateur\.js)["']/i.test(s)
      ? s.replace(/^<script\b[^>]*>/i, tag => stripAsync(tag)) : s);
  if (JSON.stringify(before.ids) !== JSON.stringify(after.ids) ||
      JSON.stringify(protectedScripts) !== JSON.stringify(retainedScripts)) throw new Error("PRESERVATION_FAILURE");
  return {html: output, family: before.family, changed: output !== html, edits, dependencyChanges, pedagogy};
}
function restore(html, edits) {
  for (const edit of [...edits].sort((a, b) => a.start - b.start)) {
    const start = edit.start;
    if (html.slice(start, start + edit.replacement.length) !== edit.replacement) throw new Error("RESTORE_CONFLICT");
    html = html.slice(0, start) + edit.old + html.slice(start + edit.replacement.length);
    // Previous edits have now been removed; subsequent coordinates are source coordinates.
  }
  return html;
}
module.exports = {VERSION, attributes, tokenize, analyze, transform, restore, escapeHtml};
