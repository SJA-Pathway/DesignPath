// Turns tasks.json into issues.json: one GitHub issue per task, with labels
// for difficulty and track. Run `npm run issues` after editing tasks.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { tasks } = JSON.parse(readFileSync(join(root, "tasks.json"), "utf8"));

const LEVEL = {
  "good-first-issue": ["good first issue", "difficulty:beginner"],
  intermediate: ["difficulty:medium"],
  advanced: ["difficulty:hard", "help wanted"],
};

export function toIssue(t) {
  const labels = [...LEVEL[t.level], t.track];
  if (t.track === "content" && !labels.includes("docs")) labels.push("docs");
  return { title: `[${t.id}] ${t.title}`, body: t.body, labels };
}

writeFileSync(join(root, "issues.json"), JSON.stringify(tasks.map(toIssue), null, 2) + "\n");
console.log(`issues.json: ${tasks.length} issues`);
