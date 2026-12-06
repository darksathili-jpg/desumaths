"use strict";
// Lexical edits only: never serialize the historical DOM or rewrite script bodies.
const VERSION = "decembre-2026-v1";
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
  else if (classes.has("dm-layout")) family = "native-dm";
  else if (ids.includes("enonces") && ["enonce", "solutions", "solution", "correction", "correctiond", "recommencer"].every(id => ids.includes(id)))
    family = classes.has("dm-vintage") ? "legacy-styled" : "legacy";
  return {route, family, ids, resources, scripts, tags,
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
  if (["custom", "legacy-styled"].includes(before.family))
    return {html, family: before.family, changed: false, edits: []};
  const body = before.tags.find(t => t.name === "body" && !t.closing);
  const endBody = before.tags.find(t => t.name === "body" && t.closing);
  const prefix = "../".repeat(route.split("/").length - 1);
  const edits = [];
  function add(start, end, replacement) {
    const existing = edits.find(e => e.start === start && e.end === end);
    if (existing && start === end) existing.replacement += replacement;
    else edits.push({start, end, old: html.slice(start, end), replacement});
  }
  if (before.family === "legacy") {
    if (Object.keys(body.attrs).length) throw new Error("BODY_ATTRIBUTES_REQUIRE_REVIEW");
    // Only the small historical table rules have a known non-layout scope.
    for (const style of before.tags.filter(t => t.name === "style" && !t.closing)) {
      const close = before.tags.find(t => t.name === "style" && t.closing && t.start >= style.end);
      if (!/^\s*table,th,td\s*\{[^{}]*\}\s*$/.test(html.slice(style.end, close.start)))
        throw new Error("INLINE_STYLE_REQUIRE_REVIEW");
    }
    const titleStart = before.tags.find(t => t.name === "title" && !t.closing);
    const titleEnd = before.tags.find(t => t.name === "title" && t.closing);
    if (!titleStart || !titleEnd) throw new Error("MISSING_TITLE");
    const title = html.slice(titleStart.end, titleEnd.start).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    add(body.start, body.end, '<body class="dm-vintage dm-refonte">\n' +
      '<a class="dm-vintage-skip" href="#enonces">Aller directement à l’exercice</a>\n' +
      '<header class="entete"><a class="marque" href="' + prefix + 'index.html">Desum<span class="marque-accent">@</span>ths</a></header>\n' +
      '<main class="exercice-layout refonte-legacy"><header class="exercice-intro"><h1>' + title + '</h1></header><div class="exercice-colonnes">\n');
    const byId = id => before.tags.find(t => t.attrs.id === id);
    const statement = byId("enonces"), solution = byId("solutions"), answer = byId("solution"),
      correction = byId("correction"), detail = byId("correctiond");
    if (statement.name !== "div" || solution.name !== "button" || answer.name !== "div" ||
        correction.name !== "button" || detail.name !== "div") throw new Error("UNSUPPORTED_CONTROL_STRUCTURE");
    if (!(elementEnd(before.tags, statement) <= solution.start &&
          elementEnd(before.tags, solution) <= answer.start &&
          elementEnd(before.tags, answer) <= correction.start &&
          elementEnd(before.tags, correction) <= detail.start)) throw new Error("UNEXPECTED_CONTROL_ORDER");
    for (const [first, last, classes, heading] of [
      [statement, statement, "exercice-feuille refonte-enonce", "Énoncé"],
      [solution, answer, "panneau-reponse refonte-solution", "Solution"],
      [correction, detail, "panneau-reponse refonte-correction", "Correction détaillée"]]) {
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
  const baseCss = before.family === "legacy" ?
    '<link rel="stylesheet" href="' + prefix + 'StylesIndex.css">\n' +
    '<link rel="stylesheet" href="' + prefix + 'StylesLegacy.css">\n' +
    '<link rel="stylesheet" href="' + prefix + '2nde/Equations/Equationsdegre1/Styleexos-desumaths.css">\n' +
    '<link rel="stylesheet" href="' + prefix + '2nde/Equations/Equations produits/Styleexos-r14.css">\n' : "";
  add(endHead.start, endHead.start, viewport + baseCss +
    '<link rel="stylesheet" data-refonte="' + VERSION + '" href="' + prefix + 'components/refonte/refonte.css">\n' +
    '<script defer src="' + prefix + 'components/refonte/runtime.js"></script>\n');
  let output = html;
  for (const edit of [...edits].sort((a, b) => b.start - a.start))
    output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end);
  const after = analyze(output, route);
  const retainedScripts = after.scripts.filter(s => !s.includes('src="' + prefix + 'components/refonte/runtime.js"'));
  if (JSON.stringify(before.ids) !== JSON.stringify(after.ids) ||
      JSON.stringify(before.scripts) !== JSON.stringify(retainedScripts)) throw new Error("PRESERVATION_FAILURE");
  return {html: output, family: before.family, changed: output !== html, edits};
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
