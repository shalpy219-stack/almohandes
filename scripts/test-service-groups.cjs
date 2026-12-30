const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTs(relativePath) {
  const source = fs.readFileSync(path.join(__dirname, "..", relativePath), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const result = { exports: {} };
  const localRequire = (name) => name.startsWith("@/") ? loadTs(`${name.slice(2)}.ts`) : require(name);
  new Function("require", "module", "exports", code)(localRequire, result, result.exports);
  return result.exports;
}

const { defaultServiceDirectory, parseServiceDirectory } = loadTs("lib/service-groups.ts");
const products = [
  { id: "p1", name: "Chat GPT Plus", category: "AI" },
  { id: "p2", name: "ChatGPT Plus", category: "AI" },
  { id: "p3", name: "Canva Pro", category: "Design" },
  { id: "bundle", name: "Bundle", category: "Bundles" },
];
const directory = defaultServiceDirectory(products);
assert.equal(directory.groups.length, 2);
assert.deepEqual(directory.groups[0].sections[0].productIds, ["p1", "p2"]);
assert.deepEqual(parseServiceDirectory(directory), directory);
assert.throws(() => parseServiceDirectory({ ...directory, groups: [directory.groups[0], directory.groups[0]] }));
assert.throws(() => parseServiceDirectory({ ...directory, title: " " }));
assert.throws(() => parseServiceDirectory({ ...directory, groups: [{ ...directory.groups[0], visible: "true" }] }));
const custom = structuredClone(directory);
custom.groups[0].visible = false;
custom.groups[0].sections.push({ id: "yearly", title: "اشتراكات سنوية", productIds: ["p2", "p2"] });
const parsed = parseServiceDirectory({ ...custom, role: "admin", price: 1 });
assert.equal(parsed.groups[0].visible, false);
assert.deepEqual(parsed.groups[0].sections[1].productIds, ["p2"]);
assert.equal("role" in parsed, false);
assert.equal("price" in parsed, false);
assert.deepEqual(parseServiceDirectory({ ...directory, groups: [] }).groups, []);
console.log("Service groups: grouping, titles, visibility, duplicate and invalid-input checks passed.");
