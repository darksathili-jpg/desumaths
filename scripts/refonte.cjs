"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {execFileSync} = require("node:child_process");
const {transform, analyze, restore, VERSION} = require("./refonte/engine.cjs");
const ROOT = path.resolve(__dirname, "..");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
function git(...args) { return execFileSync("git", args, {cwd: ROOT, encoding: "utf8"}).trim(); }
function destination(value) {
  const resolved = path.resolve(ROOT, value);
  const relative = path.relative(path.join(ROOT, "dist"), resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative))
    throw new Error("OUTPUT_MUST_BE_A_NEW_CHILD_OF_DIST");
  // Reject existing symlink ancestors as well as an existing destination.
  for (let current = resolved; current !== ROOT; current = path.dirname(current)) {
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink())
      throw new Error("OUTPUT_SYMLINK");
  }
  if (fs.existsSync(resolved)) throw new Error("OUTPUT_ALREADY_EXISTS");
  return resolved;
}
function inventory() {
  const files = execFileSync("git", ["ls-files", "-z", "--", "renderer"], {cwd: ROOT, encoding: "utf8"})
    .split("\0").filter(Boolean).sort();
  const tracked = new Set(files.map(p => p.slice("renderer/".length)));
  const report = {schema: 1, engine: VERSION, sourceCommit: git("rev-parse", "HEAD"),
    sourceTree: git("rev-parse", "HEAD:renderer"), sourceWorktreeStatus: git("status", "--porcelain", "--", "renderer"), automaticAcceptance: false,
    visualReview: "NON_TESTE", pages: [], resources: []};
  const outputs = new Map();
  for (const file of files) {
    const absolute = path.join(ROOT, file);
    if (!fs.lstatSync(absolute).isFile()) throw new Error("SOURCE_NOT_REGULAR_FILE:" + file);
    const bytes = fs.readFileSync(absolute), route = file.slice("renderer/".length);
    outputs.set(route, bytes);
    if (!/\.html$/i.test(file)) {
      report.resources.push({route, sha256: hash(bytes)});
      continue;
    }
    const row = {route, sourceSha256: hash(bytes), state: "NON_TESTE", evidence: [], anomalies: []};
    try {
      const html = bytes.toString("utf8");
      if (!Buffer.from(html, "utf8").equals(bytes)) throw new Error("INVALID_UTF8");
      const info = analyze(html, route);
      row.family = info.family;
      const result = transform(html, route);
      row.pedagogy = result.pedagogy || require("../renderer/components/refonte/catalog.js").classify(route,info);
      row.ids = info.ids;
      row.graphics = info.graphics;
      row.references = info.resources.map(resource => {
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(resource.value)) return {...resource, kind: "external-or-fragment"};
        try {
          const clean = decodeURIComponent(resource.value.split(/[?#]/)[0].replace(/&amp;/g, "&"));
          const target = clean.startsWith("/") ? clean.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(route), clean));
          return {...resource, kind: "local", target, exists: tracked.has(target)};
        } catch { return {...resource, kind: "invalid-url", exists: false}; }
      });
      const missing = row.references.filter(r => r.exists === false);
      row.anomalies.push(...missing.map(r => ({code: "MISSING_STATIC_REFERENCE", value: r.value})));
      row.changed = result.changed;
      row.dependencyChanges = result.dependencyChanges || [];
      row.edits = result.edits;
      row.outputSha256 = hash(Buffer.from(result.html));
      if (transform(result.html, route).html !== result.html) throw new Error("IDEMPOTENCE_FAILURE");
      if (restore(result.html, result.edits) !== html) throw new Error("RESTORE_FAILURE");
      row.evidence.push("lexical-idempotence", "exact-restoration", "script-and-id-preservation");
      if (info.family === "custom") row.anomalies.push({code: "CUSTOM_STRUCTURE_REQUIRES_REVIEW"});
      outputs.set(route, Buffer.from(result.html));
    } catch (error) {
      row.state = "EXCEPTION";
      row.anomalies.push({code: error.message});
      row.changed = false;
      row.outputSha256 = row.sourceSha256;
    }
    report.pages.push(row);
  }
  report.summary = {html: report.pages.length,
    changed: report.pages.filter(p => p.changed).length,
    exceptions: report.pages.filter(p => p.state === "EXCEPTION").length,
    conforming: 0};
  return {report, outputs, files};
}
function writeNew(output, outputs, report) {
  fs.mkdirSync(output, {recursive: true});
  for (const [route, bytes] of outputs) {
    const target = path.join(output, route);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, bytes, {flag: "wx"});
  }
  fs.writeFileSync(path.join(output, "refonte-manifest.json"), JSON.stringify(report, null, 2) + "\n", {flag: "wx"});
}
function main(args) {
  if (args.length === 0 || (args.length === 1 && args[0] === "--dry-run")) {
    process.stdout.write(JSON.stringify(inventory().report, null, 2) + "\n");
    return;
  }
  if (args.length === 3 && args[0] === "--write" && args[1] === "--out") {
    const output = destination(args[2]);
    const {report, outputs} = inventory();
    writeNew(output, outputs, report);
    process.stdout.write(JSON.stringify({output, ...report.summary}) + "\n");
    return;
  }
  if (args.length === 4 && args[0] === "--restore" && args[2] === "--out") {
    const input = path.resolve(ROOT, args[1]), output = destination(args[3]);
    const manifest = JSON.parse(fs.readFileSync(path.join(input, "refonte-manifest.json"), "utf8"));
    if (manifest.schema !== 1 || manifest.engine !== VERSION) throw new Error("UNKNOWN_MANIFEST");
    const outputs = new Map();
    for (const row of [...manifest.pages, ...manifest.resources]) {
      if (!row.route || row.route.includes("\\") || row.route.startsWith("/") ||
          row.route.split("/").some(part => !part || part === "." || part === "..")) throw new Error("INVALID_MANIFEST_ROUTE");
      const target = path.join(input, row.route);
      // A restore must not follow symlinks from a substituted artifact.
      for (let current = target; current !== input; current = path.dirname(current))
        if (fs.lstatSync(current).isSymbolicLink()) throw new Error("RESTORE_SYMLINK");
      const bytes = fs.readFileSync(target);
      if (hash(bytes) !== (row.outputSha256 || row.sha256)) throw new Error("RESTORE_HASH_CONFLICT:" + row.route);
      const beforeMetadata = row.buildEdits?.length ? Buffer.from(restore(bytes.toString("utf8"), row.buildEdits)) : bytes;
      const restored = row.edits?.length ? Buffer.from(restore(beforeMetadata.toString("utf8"), row.edits)) : beforeMetadata;
      if (hash(restored) !== (row.sourceSha256 || row.sha256)) throw new Error("RESTORE_SOURCE_MISMATCH:" + row.route);
      outputs.set(row.route, restored);
    }
    // Validate every file before creating any output.
    writeNew(output, outputs, {...manifest, restored: true});
    process.stdout.write(JSON.stringify({restored: outputs.size, output}) + "\n");
    return;
  }
  throw new Error("Usage: node scripts/refonte.cjs [--dry-run | --write --out dist/NEW | --restore dist/INPUT --out dist/NEW]");
}
if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = {inventory, destination, main};
