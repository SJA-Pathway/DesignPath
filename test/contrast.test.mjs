import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHex, contrastRatio, verdicts, nearestPassing } from "../lib/contrast.js";

test("parses short and long hex", () => {
  assert.deepEqual(parseHex("#fff"), [255, 255, 255]);
  assert.deepEqual(parseHex("8a5a14"), [138, 90, 20]);
  assert.equal(parseHex("not a colour"), null);
});

test("black on white is 21:1 and identical colours are 1:1", () => {
  assert.equal(contrastRatio("#000", "#fff").toFixed(2), "21.00");
  assert.equal(contrastRatio("#777", "#777"), 1);
});

test("known WCAG pair: #767676 on white passes AA at about 4.54", () => {
  const r = contrastRatio("#767676", "#ffffff");
  assert.ok(r > 4.5 && r < 4.6);
  assert.equal(verdicts(r).aaNormal, true);
  assert.equal(verdicts(r).aaaNormal, false);
});

test("nearestPassing reaches the target and leaves passing colours alone", () => {
  const fixed = nearestPassing("#e2b658", "#ffffff", 4.5);
  assert.ok(contrastRatio(fixed, "#ffffff") >= 4.5);
  assert.equal(nearestPassing("#000000", "#ffffff"), "#000000");
});

test("the design system's own text pairs pass AA", () => {
  assert.ok(contrastRatio("#1f1b16", "#f5f1e8") >= 7);
  assert.ok(contrastRatio("#8a5a14", "#f5f1e8") >= 4.5);
  assert.ok(contrastRatio("#e2b658", "#13120f") >= 4.5);
});
