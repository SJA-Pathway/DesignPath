// Local verification. Run `npm run verify` before every PR: it builds tokens
// and icons, runs the tests, and checks tasks.json and issues.json agree.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const run = (cmd) => execSync(cmd, { cwd: root, stdio: "inherit" });
const fail = (msg) => { console.error(`verify: ${msg}`); process.exit(1); };

run("node tokens/build.mjs");
run("node icons/build.mjs");
run("node --test test/");

const { features, tasks } = JSON.parse(readFileSync(join(root, "tasks.json"), "utf8"));
const issues = JSON.parse(readFileSync(join(root, "issues.json"), "utf8"));
const ids = new Set(tasks.map((t) => t.id));
if (ids.size !== tasks.length) fail("duplicate task ids in tasks.json");
const featureIds = new Set(features.map((f) => f.id));
for (const t of tasks) {
  if (!featureIds.has(t.feature)) fail(`${t.id} uses unknown feature "${t.feature}"`);
  if (!["good-first-issue", "intermediate", "advanced"].includes(t.level)) fail(`${t.id} has unknown level`);
  if (!["open", "done"].includes(t.status)) fail(`${t.id} has unknown status`);
  if (!t.body.includes("**Acceptance criteria**")) fail(`${t.id} body has no acceptance criteria`);
}
if (issues.length !== tasks.length || issues.some((iss, i) => !iss.title.startsWith(`[${tasks[i].id}]`)))
  fail("issues.json is out of date: run `npm run issues`");
console.log(`verify: ok (${tasks.length} tasks, ${features.length} features)`);
