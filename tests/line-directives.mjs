// Run with: node tests/line-directives.mjs <path-to-jspp>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const compiler = process.argv[2];
const input = fileURLToPath(new URL("fixtures/locations.jspp", import.meta.url));
// The fixture deliberately uses undeclared names to test C++ diagnostics.
function generate(...args) {
  return execFileSync(compiler, [input, "--no-check", ...args], {
    encoding: "utf8",
  }).replaceAll("\r\n", "\n");
}

const cpp = generate();
const lines = cpp.split("\n");
for (const [statement, line] of [
  ["class Counter", 1],
  ["int value", 2],
  ["Counter(int", 3],
  ["this->value =", 6],
  ["int read()", 8],
  ["return this->value", 9],
  ["int main()", 13],
  ["int a =", 14],
  ["int b =", 14],
  ["if ((a < b))", 15],
  ["return 3;", 16],
  ["if (missingCondition)", 17],
  ["return 4;", 18],
  ["(std::cout << undefinedSymbol", 20],
  ["return 0;", 21],
]) {
  const pos = lines.findIndex((s) => s.trimStart().startsWith(statement));
  assert.ok(pos > 0, statement);
  assert.equal(lines[pos - 1], `#line ${line} "locations.jspp"`, statement);
}

const plain = generate("--no-line-directives");
assert.doesNotMatch(plain, /^#line/m);
assert.match(plain, /} else +if \(missingCondition\)/);
