// Reads icons/svg/*.svg plus icons/meta.json and writes icons/dist/icons.json:
// one entry per icon with its name, search tags and inner SVG markup.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const meta = JSON.parse(readFileSync(join(here, "meta.json"), "utf8"));
const files = readdirSync(join(here, "svg")).filter((f) => f.endsWith(".svg")).sort();

const icons = files.map((f) => {
  const name = f.replace(/\.svg$/, "");
  const svg = readFileSync(join(here, "svg", f), "utf8").trim();
  if (!svg.includes('viewBox="0 0 24 24"')) throw new Error(`${f}: icons must use a 24x24 viewBox`);
  if (/fill="#|stroke="#/.test(svg)) throw new Error(`${f}: use currentColor, not fixed colours`);
  const body = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return { name, tags: meta[name] ?? [], body };
});

const missing = Object.keys(meta).filter((n) => !files.includes(`${n}.svg`));
if (missing.length) throw new Error(`meta.json lists icons with no SVG: ${missing.join(", ")}`);

mkdirSync(join(here, "dist"), { recursive: true });
writeFileSync(join(here, "dist/icons.json"), JSON.stringify({ size: 24, strokeWidth: 1.75, icons }, null, 2) + "\n");
console.log(`icons: ${icons.length}`);
