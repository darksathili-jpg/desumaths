"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {transform, tokenize, analyze, restore} = require("../scripts/refonte/engine.cjs");
const {inventory, destination} = require("../scripts/refonte.cjs");
const fixture = '<!doctype html><html><head><title>Calcul &amp; signes</title></head><body><div id="enonces"><div id="enonce"></div></div><button id="solutions"></button><div id="solution"></div><button id="correction"></button><div id="correctiond"></div><button id="recommencer"></button><script>const text = "<body>\\\\frac{1}{2}";</script></body></html>';
test("lexical parser respects quoted delimiters, comments and raw script content", () => {
  assert.equal(tokenize('<div title="a>b"></div>')[0].attrs.title, "a>b");
  assert.equal(tokenize('<!-- <body> --><body></body>').length, 2);
  assert.equal(tokenize('<script>const s="<body>";</script>').length, 2);
  assert.throws(() => tokenize("<script>"), /UNCLOSED_RAW/);
  assert.throws(() => tokenize("<!--"), /UNCLOSED_COMMENT/);
  assert.throws(() => tokenize('<div title="oops>'), /UNCLOSED_TAG/);
});
test("migration is deterministic, idempotent and exactly reversible including TeX escapes", () => {
  const one = transform(fixture, "2nde/test/page.html");
  assert.equal(one.changed, true);
  assert.deepEqual(one, transform(fixture, "2nde/test/page.html"));
  assert.equal(transform(one.html, "2nde/test/page.html").html, one.html);
  assert.equal(restore(one.html, one.edits), fixture);
  assert.deepEqual(analyze(one.html, "a").scripts.filter(s => !s.includes("components/refonte/runtime.js") && !s.includes('data-p7-module="true"')), analyze(fixture, "a").scripts);
  assert.match(one.html, /href="\.\.\/\.\.\/StylesLegacy.css"/);
  assert.match(one.html, /<h1>Calcul &amp; signes<\/h1>/);
  assert.throws(() => restore(one.html.replace("refonte-enonce", "changed"), one.edits), /RESTORE_CONFLICT/);
});
test("malformed, special and previously migrated structures fail closed", () => {
  assert.throws(() => transform(fixture.replace('id="recommencer"', 'id="solution"'), "a.html"), /DUPLICATE_ID/);
  assert.throws(() => transform(fixture.replace("<body>", '<body onload="custom()">'), "a.html"), /BODY_ATTRIBUTES/);
  assert.throws(() => transform(fixture.replace("</head>", "<style>body{}</style></head>"), "a.html"), /INLINE_STYLE/);
  assert.throws(() => transform(fixture.replace("</body>", ""), "a.html"), /DOCUMENT_STRUCTURE/);
  for (const route of ["../a.html", "/a.html", "a\\b.html", "a//b.html"])
    assert.throws(() => transform(fixture, route), /INVALID_ROUTE/);
  const native = fixture.replace("<body>", '<body class="exercice-layout">');
  const themed = transform(native, "a.html");
  assert.equal(restore(themed.html, themed.edits), native);
  assert.ok(!themed.html.includes("refonte-legacy"));
});
test("every tracked page is inventoried and every transformed page preserves its complete source", () => {
  const {report, outputs} = inventory();
  const root = path.resolve(__dirname, "..");
  const files = execFileSync("git", ["ls-files", "-z", "--", "renderer"], {cwd: root, encoding: "utf8"}).split("\0").filter(p => /\.html$/i.test(p));
  assert.equal(report.pages.length, files.length);
  assert.ok(report.summary.changed > 0);
  assert.equal(report.summary.conforming, 0);
  assert.equal(report.visualReview, "NON_TESTE");
  for (const row of report.pages) {
    const original = fs.readFileSync(path.join(root, "renderer", row.route), "utf8");
    const rendered = outputs.get(row.route).toString("utf8");
    if (row.changed) {
      assert.equal(restore(rendered, row.edits), original, row.route);
      assert.equal(transform(rendered, row.route).html, rendered, row.route);
    } else assert.equal(rendered, original, row.route);
  }
});
test("simulation writes nothing and unsafe output paths are rejected", () => {
  const {report: first} = inventory();
  const {report: second} = inventory();
  assert.deepEqual(first, second);
  for (const target of [".", "renderer", "dist", "../outside", "dist/../renderer"])
    assert.throws(() => destination(target), /OUTPUT_MUST_BE/);
});

test("dependency repairs preserve generators and remain exactly reversible", () => {
  const historical = fixture.replace("</head>",
    '<script src="https://polyfill.io/v3/polyfill.min.js?features=es6"></script><script async src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/2.7.1/MathJax.js"></script></head>');
  const migrated = transform(historical, "a.html");
  assert.equal(restore(migrated.html, migrated.edits), historical);
  assert.deepEqual(migrated.dependencyChanges.map(c => c.kind), ["obsolete-polyfill", "mathjax-loading-order"]);
  assert.ok(!migrated.html.includes('<script async src="https://cdnjs.cloudflare.com'));
  assert.ok(!analyze(migrated.html, "a").scripts.some(s => s.includes("polyfill.io")));
  assert.throws(() => transform(fixture.replace("</head>", '<link data-refonte="unknown"></head>'), "a.html"), /OTHER_MIGRATION_VERSION/);
});
