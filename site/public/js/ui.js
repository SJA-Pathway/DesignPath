// Page chrome: theme toggle, scroll reveals, nav state, the artboard hero, challenge counter and copy buttons.
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");

  // Theme: system by default, toggle saves a choice.
  const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const themeBtn = document.getElementById("theme");
  const label = () => themeBtn.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
  label();
  themeBtn.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("sja-theme", root.dataset.theme); } catch (e) { /* storage blocked: still works this visit */ }
    label();
  });

  // Nav gets a surface once you scroll.
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 12);
  onScroll(); addEventListener("scroll", onScroll, { passive: true });

  // Reveal on scroll, with a small stagger for siblings.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
      e.target.style.transitionDelay = `${Math.min(sibs.indexOf(e.target), 6) * 70}ms`;
      e.target.classList.add("in"); io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Challenge counter counts up to 50 when it comes into view.
  const count = document.getElementById("count");
  if (count) new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    if (reduce) { count.textContent = "50"; return; }
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 1600); count.textContent = Math.round(50 * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: .5 }).observe(count);

  // Copy buttons.
  document.querySelectorAll(".copy").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.querySelector(b.dataset.copy).innerText); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1600); } catch (e) { /* clipboard blocked: text stays selectable */ }
  }));

  // Hero: an artboard where a pen tool draws a bezier, then the system fills in
  // around it: type specimen, a swatch row, a component and a redline.
  const cv = document.getElementById("art");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (reduce) draw(0); };
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
  const SW = ["#ecd09a", "#e2b658", "#c9952f", "#8a5a14", "#52340d"];
  const anchors = [[0.14, 0.62], [0.38, 0.42], [0.62, 0.62], [0.86, 0.42]];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);
  const back = (p) => { p = clamp(p); return 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2); };
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const rrect = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  let mx = 0, my = 0;
  cv.parentElement.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  const t0 = performance.now();
  function draw(now) {
    const t = reduce ? 12 : (now - t0) / 1000;
    const acc = css("--accent"), ink = css("--ink"), ink3 = css("--ink-3"), line = css("--line"), card = css("--card"), onAcc = css("--on-accent");
    ctx.clearRect(0, 0, W, H);
    const S = Math.min(W, H);
    // artboard + 8pt dot grid
    const pad = S * 0.06;
    ctx.globalAlpha = ease(t / .6);
    ctx.fillStyle = card; ctx.strokeStyle = line; ctx.lineWidth = 1;
    rrect(pad, pad, W - pad * 2, H - pad * 2, S * 0.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = line;
    for (let gx = pad + S * 0.04; gx < W - pad; gx += S * 0.04) for (let gy = pad + S * 0.04; gy < H - pad; gy += S * 0.04) { ctx.beginPath(); ctx.arc(gx, gy, 1, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    // bezier handles sway gently once drawn
    const sway = t > 3 ? Math.min(1, (t - 3) / 2) : 0;
    const pts = anchors.map(([x, y], i) => [x * W + mx * 10 * (i % 2 ? 1 : -1), y * H + my * 10]);
    const hs = anchors.map((_, i) => { const a = (i % 2 ? .25 : -.25) + Math.sin(t * .7 + i * 1.7) * .35 * sway; const l = S * 0.11; return [Math.cos(a) * l, Math.sin(a) * l]; });
    const segs = [];
    for (let i = 0; i < 3; i++) {
      const a = pts[i], d = pts[i + 1], b = [a[0] + hs[i][0], a[1] + hs[i][1]], c = [d[0] - hs[i + 1][0], d[1] - hs[i + 1][1]];
      for (let k = 0; k <= 40; k++) { const u = k / 40; segs.push([bez(a[0], b[0], c[0], d[0], u), bez(a[1], b[1], c[1], d[1], u)]); }
    }
    const prog = ease((t - .5) / 2.2);
    const n = Math.max(1, Math.floor(prog * (segs.length - 1)));
    ctx.strokeStyle = ink; ctx.lineWidth = S * 0.012; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(segs[0][0], segs[0][1]); for (let k = 1; k <= n; k++) ctx.lineTo(segs[k][0], segs[k][1]); if (prog > 0) ctx.stroke();
    // anchors and tangent handles for points the pen has reached
    pts.forEach((p, i) => {
      if (prog * 3 + .02 < i) return;
      const h = hs[i];
      ctx.strokeStyle = acc; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p[0] - h[0], p[1] - h[1]); ctx.lineTo(p[0] + h[0], p[1] + h[1]); ctx.stroke();
      ctx.fillStyle = acc;
      [[-1], [1]].forEach(([s]) => { ctx.beginPath(); ctx.arc(p[0] + s * h[0], p[1] + s * h[1], S * 0.009, 0, 7); ctx.fill(); });
      const q = S * 0.016; ctx.fillStyle = card; ctx.strokeStyle = acc; ctx.lineWidth = 1.6;
      ctx.fillRect(p[0] - q, p[1] - q, q * 2, q * 2); ctx.strokeRect(p[0] - q, p[1] - q, q * 2, q * 2);
    });
    // pen nib at the drawing tip
    if (prog > 0 && prog < 1) {
      const [px, py] = segs[n]; ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + S * .03, py - S * .055); ctx.lineTo(px + S * .055, py - S * .03); ctx.closePath(); ctx.fill();
    }
    // selection box around the path once it's complete
    const sel = ease((t - 2.8) / .5);
    if (sel > 0) {
      const xs = segs.map((p) => p[0]), ys = segs.map((p) => p[1]);
      const x0 = Math.min(...xs) - 10, x1 = Math.max(...xs) + 10, y0 = Math.min(...ys) - 10, y1 = Math.max(...ys) + 10;
      ctx.globalAlpha = sel; ctx.strokeStyle = acc; ctx.lineWidth = 1; ctx.setLineDash([]);
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const hq = S * 0.011; ctx.fillStyle = card;
      [[x0, y0], [(x0 + x1) / 2, y0], [x1, y0], [x1, (y0 + y1) / 2], [x1, y1], [(x0 + x1) / 2, y1], [x0, y1], [x0, (y0 + y1) / 2]].forEach(([x, y]) => { ctx.fillRect(x - hq, y - hq, hq * 2, hq * 2); ctx.strokeRect(x - hq, y - hq, hq * 2, hq * 2); });
      ctx.globalAlpha = 1;
    }
    // type specimen
    const ty = ease((t - 1) / .8);
    if (ty > 0) {
      ctx.globalAlpha = ty; ctx.fillStyle = ink;
      ctx.font = `500 ${S * 0.13}px Fraunces, Georgia, serif`; ctx.textBaseline = "alphabetic";
      ctx.fillText("Aa", W * 0.14, H * 0.24 + (1 - ty) * 12);
      ctx.fillStyle = ink3; ctx.font = `500 ${S * 0.026}px "JetBrains Mono", monospace`;
      ctx.fillText("Fraunces 500 · 48/52", W * 0.14, H * 0.24 + S * 0.045);
      ctx.globalAlpha = 1;
    }
    // swatch row pops in
    SW.forEach((c, i) => {
      const p = back((t - 2.2 - i * .12) / .5); if (p <= 0) return;
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(W * 0.17 + i * S * 0.075, H * 0.8, S * 0.03 * p, 0, 7); ctx.fill();
    });
    // a primary button component
    const bt = ease((t - 3) / .6);
    const bx = W * 0.6, by = H * 0.76, bw = W * 0.26, bh = S * 0.08;
    if (bt > 0) {
      ctx.globalAlpha = bt; ctx.fillStyle = acc;
      rrect(bx, by + (1 - bt) * 14, bw, bh, bh / 2); ctx.fill();
      ctx.fillStyle = onAcc; ctx.font = `600 ${S * 0.03}px "Instrument Sans", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("Get started", bx + bw / 2, by + bh / 2 + (1 - bt) * 14); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.globalAlpha = 1;
    }
    // redline between swatches and button
    const rl = ease((t - 3.6) / .5);
    if (rl > 0) {
      const xa = W * 0.17 + 4 * S * 0.075 + S * 0.04, xb = bx - S * 0.012, yy = by + bh / 2;
      ctx.strokeStyle = css("--bad") || acc; ctx.lineWidth = 1; ctx.globalAlpha = rl;
      ctx.beginPath(); ctx.moveTo(xa, yy); ctx.lineTo(xa + (xb - xa) * rl, yy); ctx.moveTo(xa, yy - 6); ctx.lineTo(xa, yy + 6); if (rl === 1) { ctx.moveTo(xb, yy - 6); ctx.lineTo(xb, yy + 6); } ctx.stroke();
      ctx.fillStyle = css("--bad"); ctx.font = `600 ${S * 0.024}px "JetBrains Mono", monospace`; ctx.textAlign = "center";
      ctx.fillText("24", (xa + xb) / 2, yy - 8); ctx.textAlign = "left"; ctx.globalAlpha = 1;
    }
    if (!reduce) requestAnimationFrame(draw);
  }
  new ResizeObserver(resize).observe(cv);
  // With reduced motion the artboard is drawn once, so redraw it when the theme or fonts change.
  if (reduce) { new MutationObserver(() => draw(0)).observe(root, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => draw(0)); document.fonts?.ready.then(() => draw(0)); }
  else requestAnimationFrame(draw);
})();
