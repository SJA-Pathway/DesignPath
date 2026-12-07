// Palette and type-scale generators shared by the token build and the site's
// token generator. Deterministic, dependency-free.
import { parseHex, rgbToHsl, hslToRgb, toHex } from "./contrast.js";

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
// Target lightness per step. 500 sits near the middle; ends stay usable as
// tinted surfaces (50) and text (900).
const LIGHTNESS = [0.97, 0.93, 0.85, 0.75, 0.63, 0.52, 0.43, 0.35, 0.26, 0.17];

/** Ten-step tonal scale from a base colour. Saturation eases off at the ends. */
export function tonalScale(base) {
  const rgb = parseHex(base);
  if (!rgb) throw new Error(`Not a hex colour: ${base}`);
  const [h, s] = rgbToHsl(rgb);
  return Object.fromEntries(
    STEPS.map((step, i) => {
      const edge = Math.abs(i - 5) / 5; // 0 at 500, 1 at the ends
      const sat = Math.min(1, s * (1 - 0.25 * edge));
      return [step, toHex(hslToRgb([h, sat, LIGHTNESS[i]]))];
    }),
  );
}

export const RATIOS = {
  "Minor third": 1.2,
  "Major third": 1.25,
  "Perfect fourth": 1.333,
  "Augmented fourth": 1.414,
  "Perfect fifth": 1.5,
};

/** Modular type scale: names from xs to 4xl around a base size in px. */
export function typeScale(base = 16, ratio = 1.25) {
  const names = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"];
  return Object.fromEntries(names.map((n, i) => [n, +(base * Math.pow(ratio, i - 2)).toFixed(2)]));
}

/** Spacing scale on a 4px grid. */
export function spacingScale(unit = 4) {
  return Object.fromEntries([0, 1, 2, 3, 4, 6, 8, 12, 16, 24].map((n) => [n, n * unit]));
}

/** CSS custom properties for a generated theme. */
export function toCss({ name = "brand", scale, type, space }) {
  const lines = [":root {"];
  for (const [k, v] of Object.entries(scale)) lines.push(`  --color-${name}-${k}: ${v};`);
  for (const [k, v] of Object.entries(type)) lines.push(`  --font-size-${k}: ${(v / 16).toFixed(3).replace(/\.?0+$/, "")}rem;`);
  for (const [k, v] of Object.entries(space)) lines.push(`  --space-${k}: ${v}px;`);
  lines.push("}");
  return lines.join("\n");
}
