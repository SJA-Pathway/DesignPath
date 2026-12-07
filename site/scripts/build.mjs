// Builds tokens and icons, then copies the static site plus the repo's shared
// code and data into dist/, so the live site always runs the repo's own files.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(site, "..");
const dist = join(site, "dist");

execSync("node tokens/build.mjs && node icons/build.mjs", { cwd: repo, stdio: "inherit" });
rmSync(dist, { recursive: true, force: true });
cpSync(join(site, "public"), dist, { recursive: true });
cpSync(join(repo, "lib"), join(dist, "lib"), { recursive: true });
cpSync(join(repo, "components/components.css"), join(dist, "components.css"));
mkdirSync(join(dist, "data"), { recursive: true });
cpSync(join(repo, "tokens/dist/tokens.json"), join(dist, "data/tokens.json"));
cpSync(join(repo, "icons/dist/icons.json"), join(dist, "data/icons.json"));
cpSync(join(repo, "tasks.json"), join(dist, "data/tasks.json"));
console.log("Built site/dist");
