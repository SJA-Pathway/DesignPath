import { test } from "node:test";
import assert from "node:assert/strict";
import { tonalScale, typeScale, spacingScale, toCss, STEPS } from "../lib/palette.js";
import { luminance, parseHex } from "../lib/contrast.js";

test("tonal scale has ten steps that get darker", () => {
  const s = tonalScale("#8a5a14");
  assert.deepEqual(Object.keys(s).map(Number), STEPS);
  const lum = STEPS.map((k) => luminance(parseHex(s[k])));
  for (let i = 1; i < lum.length; i++) assert.ok(lum[i] < lum[i - 1], `step ${STEPS[i]} is darker`);
});

test("type scale centres on the base size", () => {
  const t = typeScale(16, 1.25);
  assert.equal(t.base, 16);
  assert.equal(t.lg, 20);
  assert.ok(t.xs < t.sm && t["4xl"] > t["3xl"]);
});

test("spacing sits on the grid and CSS output is well formed", () => {
  assert.equal(spacingScale(4)[6], 24);
  const css = toCss({ scale: tonalScale("#336699"), type: typeScale(), space: spacingScale() });
  assert.match(css, /^:root \{/);
  assert.match(css, /--color-brand-500: #[0-9a-f]{6};/);
  assert.match(css, /--font-size-base: 1rem;/);
});

test("rejects input that is not a colour", () => {
  assert.throws(() => tonalScale("teal-ish"));
});
