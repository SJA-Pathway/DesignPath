// WCAG 2.2 contrast maths. Pure functions, no dependencies: used by the
// site's contrast checker, by scripts/verify.mjs and by the tests.

/** Parse "#rgb" or "#rrggbb" (with or without #) into [r, g, b] 0-255, or null. */
export function parseHex(input) {
  const s = String(input).trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(s)) return [...s].map((c) => parseInt(c + c, 16));
  if (/^[0-9a-f]{6}$/i.test(s)) return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
  return null;
}

export function toHex([r, g, b]) {
  return "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
}

/** Relative luminance as defined by WCAG 2.x. */
export function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two colours (hex strings or rgb arrays), 1 to 21. */
export function contrastRatio(a, b) {
  const la = luminance(Array.isArray(a) ? a : parseHex(a));
  const lb = luminance(Array.isArray(b) ? b : parseHex(b));
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Pass/fail for each WCAG level. Large text is 24px, or 18.66px bold. */
export function verdicts(ratio) {
  return {
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
    uiComponents: ratio >= 3,
  };
}

// HSL helpers keep hue and saturation fixed while we search lightness.
export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}

export function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l, l, l].map((v) => v * 255);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => v * 255);
}

/**
 * Smallest lightness change to `fg` (keeping its hue and saturation) that
 * reaches `target` contrast against `bg`. Returns a hex string, or null when
 * no lightness reaches it. Tries the direction away from the background first.
 */
export function nearestPassing(fg, bg, target = 4.5) {
  const f = parseHex(fg), b = parseHex(bg);
  if (!f || !b) return null;
  if (contrastRatio(f, b) >= target) return toHex(f);
  const [h, s, l] = rgbToHsl(f);
  const darker = luminance(b) > 0.18;
  for (const dir of darker ? [-1, 1] : [1, -1]) {
    for (let step = 1; step <= 100; step++) {
      const nl = l + (dir * step) / 100;
      if (nl < 0 || nl > 1) break;
      const rgb = hslToRgb([h, s, nl]).map(Math.round);
      if (contrastRatio(rgb, b) >= target) return toHex(rgb);
    }
  }
  return null;
}
