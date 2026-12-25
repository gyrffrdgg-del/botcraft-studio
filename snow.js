/* Snow v6 — BotCraft Studio.
   What changed versus v5 and why:
   - the snow drift no longer lives on the bottom edge of the monitor.
     In v5 the pile was pinned to the viewport every frame, so while
     scrolling it looked glued to the screen. Now the only pile is a soft
     snowbank at the very bottom of the page and it scrolls together with
     the document;
   - the cursor no longer gouges square notches down to nothing (mouse
     plowing is gone). It only nudges falling flakes a little, so snow
     keeps falling under the pointer;
   - flakes still settle on the real ink of text lines (glyph shelves);
   - mobile: fewer flakes, capped DPR, no mouse code, lazier rebuilds. */
(function () {
  'use strict';
  var KEY = 'bc_snow';
  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- переключатель снега (запоминаем выбор) ---------- */
  var snowOn = true;
  try { snowOn = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  if (reduced) snowOn = false;

  var tg = document.createElement('button');
  tg.id = 'snowToggle';
  tg.type = 'button';
  tg.setAttribute('aria-pressed', snowOn ? 'true' : 'false');
  tg.title = 'Снег на сайте';
  var tgCss = '#snowToggle{position:fixed;left:16px;bottom:18px;z-index:100006;display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:999px;border:1px solid rgba(201,168,124,.28);background:rgba(10,11,16,.72);color:#9A9DA6;font:400 10px/1 "IBM Plex Mono",monospace;letter-spacing:1.4px;text-transform:uppercase;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:color .25s,border-color .25s,background .25s;opacity:.72}' +
    '#snowToggle:hover{color:#E8E5DC;border-color:rgba(201,168,124,.55);opacity:1}' +
    '#snowToggle svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}' +
    '#snowToggle[aria-pressed="true"]{color:#C9A87C}' +
    '#snowToggle .st{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35}' +
    '#snowToggle[aria-pressed="true"] .st{opacity:1;box-shadow:0 0 8px rgba(201,168,124,.7)}' +
    '@media(max-width:899px){#snowToggle{left:10px;bottom:12px;padding:6px 9px;font-size:9px;letter-spacing:1px}}' +
    '@media print{#snowToggle{display:none}}';
  var tgStyle = document.createElement('style'); tgStyle.textContent = tgCss; document.head.appendChild(tgStyle);
  tg.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/></svg><span class="st"></span><span class="txt"></span>';
  document.body.appendChild(tg);
  function syncToggle() {
    tg.setAttribute('aria-pressed', snowOn ? 'true' : 'false');
    tg.querySelector('.txt').textContent = snowOn ? 'Снег' : 'Без снега';
    tg.setAttribute('aria-label', snowOn ? 'Отключить снег' : 'Включить снег');
  }
  syncToggle();

  if (reduced) return;

  var c = document.createElement('canvas');
  c.id = 'snowCanvas';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  var ctx = c.getContext('2d');
  if (!ctx) return;

  var touch = false;
  try { touch = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
  var mobile = touch || Math.min(window.innerWidth, window.innerHeight) < 700;
  var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2);

  var W = 0, H = 0, COLS = 0;

  /* ---- ink-top metrics so flakes settle ON glyphs, not on line boxes ---- */
  var metricCtx = document.createElement('canvas').getContext('2d');
  var ascCache = {};
  function inkMetrics(fontSpec, sampleText) {
    var key = fontSpec + '|' + (sampleText || 'x');
    if (ascCache[key] !== undefined) return ascCache[key];
    var a, fbb = 0;
    try {
      metricCtx.font = fontSpec;
      var m = metricCtx.measureText(sampleText || 'Hxgq');
      if (m.fontBoundingBoxAscent && isFinite(m.fontBoundingBoxAscent)) {
        fbb = m.fontBoundingBoxAscent;               // inline box top -> baseline
      }
      if (m.actualBoundingBoxAscent && isFinite(m.actualBoundingBoxAscent)) {
        a = m.actualBoundingBoxAscent;               // ink top above baseline
      } else if (m.fontBoundingBoxAscent) {
        a = m.fontBoundingBoxAscent * 0.72;          // approx cap top
      } else {
        a = parseFloat((fontSpec.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]) * 0.72;
      }
    } catch (e) { a = 16 * 0.72; }
    ascCache[key] = { a: a, fbb: fbb };
    return ascCache[key];
  }
  function inkAscent(fontSpec, sampleText) {
    return inkMetrics(fontSpec, sampleText).a;
  }

  var N = mobile ? 60 : 140;                 // v5 ran 150 flakes everywhere
  var MAX_SETTLED = mobile ? 500 : 900;
  var CELL = 6;
  var flakes = [], settled = [], shelves = [];
  var lastBuild = 0, lastScrollY = -1, scrollDir = 0;
  var running = snowOn, tGlobal = 0;
  var mouse = { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0 };

  /* ---- snowbank anchored to the bottom of the DOCUMENT (page coords) ---- */
  var bank = null, bankTop = 0, bankH = mobile ? 30 : 44, bankMax = 110;
  var docH = 0, docHAt = 0;

  function refreshDocH(force) {
    var now = performance.now();
    if (!force && now - docHAt < 2000) return;
    var h = 0;
    try { h = document.documentElement.scrollHeight; } catch (e) {}
    docH = Math.max(window.innerHeight, h);
    docHAt = now;
  }

  function initBank() {
    refreshDocH(true);
    bankTop = docH;                          // page coords, scrolls with content
    bankMax = bankH * 1.5;                   // stays a dusting, never buries the footer
    bank = new Float32Array(COLS);
    for (var i = 0; i < COLS; i++) {
      var wave = Math.sin(i * 0.055) * (bankH * 0.2) + Math.sin(i * 0.017 + 1.3) * (bankH * 0.28);
      bank[i] = Math.max(4, bankH * 0.72 + wave + (Math.random() * 4 - 2));
    }
  }

  function relaxBank() {
    var maxSlope = 1.1;                      // keep the crest smooth, no square steps
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < COLS - 1; i++) {
        var a = bank[i], b = bank[i + 1];
        if (!(a >= 2 && a <= bankMax) || !(b >= 2 && b <= bankMax)) continue;
        var d = a - b;
        if (d > maxSlope) { var mv = (d - maxSlope) * 0.5; bank[i] -= mv; bank[i + 1] += mv; }
        else if (d < -maxSlope) { var mv2 = (-d - maxSlope) * 0.5; bank[i] += mv2; bank[i + 1] -= mv2; }
      }
    }
    for (var i2 = 0; i2 < COLS; i2++) {
      if (!(bank[i2] >= 2 && bank[i2] <= bankMax)) bank[i2] = bankH * 0.72;
    }
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    c.width = Math.floor(W * dpr); c.height = Math.floor(H * dpr);
    c.style.width = W + 'px'; c.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    COLS = Math.ceil(W / CELL) + 2;
    initBank();
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeFlake(init) {
    var top = window.pageYOffset;
    var y = init ? rand(top - 100, top + H) : rand(top - 140, top - 20);
    var depth = Math.random();
    return {
      px: rand(0, W), py: y,
      r: 0.7 + depth * 2.0,
      vx: rand(-0.2, 0.2), vy: 0.8 + depth * 1.6,
      a: 0.25 + depth * 0.55,
      sway: rand(0, Math.PI * 2), swayAmp: 0.15 + depth * 0.7,
      depth: depth
    };
  }

  /* ---------- glyph shelves (snow settles on text ink) ---------- */
  var NODE_SEL = 'h1,h2,h3,h4,p,li,a,button,label,span,' +
    '.hero-badge,.section-title,.section-sub,.faq-q,.footnote,' +
    '.tilt-card,.bc-contact-card,.option-card,.calc-col-t,.btn-primary,.btn-secondary';
  var SKIP_SEL = '.navbar,.nav-links,.nav-cta,.nav-brand,.wordmark,nav,.scroll-cue';

  function closest(el, sel) {
    while (el && el !== document) {
      if (el.matches && el.matches(sel)) return el;
      el = el.parentElement;
    }
    return null;
  }

  /* computed opacity is per-element: an opacity:0 parent (the loader overlay)
     leaves its children reporting opacity:1, so walk the whole chain */
  function isHidden(el) {
    for (var n = el; n && n !== document.documentElement; n = n.parentElement) {
      if (n.nodeType !== 1) continue;
      var st;
      try { st = getComputedStyle(n); } catch (e) { return true; }
      if (st.display === 'none' || st.visibility === 'hidden') return true;
      if (+st.opacity < 0.05) return true;
    }
    return false;
  }

  function buildShelves() {
    shelves.length = 0;
    var top = window.pageYOffset;
    var els = document.querySelectorAll(NODE_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.offsetParent === null) continue;
      var st = getComputedStyle(el);
      if (isHidden(el)) continue;
      if (closest(el, SKIP_SEL)) continue;
      var box = el.getBoundingClientRect();
      if (box.bottom < -120 || box.top > H + 120) continue;
      if (box.width < 20 || box.height < 4) continue;
      /* small mono labels (badge, eyebrows, footnotes) stay legible:
         snow only lands on text 14px and up */
      if (parseFloat(getComputedStyle(el).fontSize) < 14) continue;

      if (el.textContent.trim()) {
        var cs = getComputedStyle(el);
        var fontSpec = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
            var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
        var node;
        while ((node = walker.nextNode())) {
          if (!node.nodeValue || !node.nodeValue.trim()) continue;
          var nM = inkMetrics(fontSpec, node.nodeValue.trim().slice(0, 20));
          var rng = document.createRange();
          rng.selectNodeContents(node);
          var rects = rng.getClientRects();
          for (var k = 0; k < rects.length; k++) {
            var rc = rects[k];
            if (rc.width < 4 || rc.height < 4) continue;
            if (rc.bottom < -100 || rc.top > H + 100) continue;
            // Range rect top == inline box top == baseline - fontBoundingBoxAscent,
            // so the real glyph top = baseline - actualBoundingBoxAscent.
            var lineM = nM;
            var baseline = rc.top + (lineM.fbb || lineM.a);
            var inkTop = baseline - lineM.a;   // right on the glyph ink
            shelves.push({ left: rc.left, right: rc.right, docTop: top + inkTop });
          }
        }
      } else {
        shelves.push({ left: box.left, right: box.right, docTop: top + box.top });
      }
    }
    shelves.sort(function (a, b) { return a.docTop - b.docTop; });
    lastBuild = performance.now();

    /* layout may have shifted since flakes settled (fonts, FAQ, images):
       drop settled snow no longer sitting on any shelf so nothing floats mid-air */
    for (var v = settled.length - 1; v >= 0; v--) {
      var sd = settled[v];
      if (!findLanding(sd.px, sd.py)) settled.splice(v, 1);
    }
  }

  function findLanding(px, py) {
    var lo = 0, hi = shelves.length - 1, start = shelves.length;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (shelves[mid].docTop >= py - 5) { start = mid; hi = mid - 1; } else lo = mid + 1;
    }
    var end = Math.min(shelves.length, start + 8);
    for (var i = start; i < end; i++) {
      var s = shelves[i];
      if (px >= s.left - 2 && px <= s.right + 2 && s.docTop - py <= 6) return s;
    }
    return null;
  }

  /* ---------- snowbank drawing ---------- */
  function drawBank(viewTop) {
    var screenY = bankTop - viewTop;
    if (screenY - bankMax > H + 40) return;   // entirely below the screen
    ctx.beginPath();
    ctx.moveTo(0, H + 80);
    ctx.lineTo(0, screenY - bank[0]);
    for (var i = 1; i < COLS; i++) ctx.lineTo(i * CELL, screenY - bank[i]);
    ctx.lineTo(W, H + 80);
    ctx.closePath();
    var g = ctx.createLinearGradient(0, screenY - bankH * 1.1, 0, Math.min(H + 80, screenY + 60));
    g.addColorStop(0, 'rgba(244,242,236,0.34)');
    g.addColorStop(0.5, 'rgba(244,242,236,0.16)');
    g.addColorStop(1, 'rgba(244,242,236,0.04)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.beginPath();
    for (var j = 0; j < COLS; j++) {
      var y = screenY - bank[j];
      if (j === 0) ctx.moveTo(0, y); else ctx.lineTo(j * CELL, y);
    }
    ctx.strokeStyle = 'rgba(250,248,242,0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function drawSparkles(viewTop) {
    for (var i = 0; i < settled.length; i += 6) {
      var d = settled[i];
      var sy = d.py - viewTop;
      if (sy < 0 || sy > H) continue;
      var tw = Math.sin(tGlobal * 0.0022 + d.px * 0.05 + d.py * 0.03);
      if (tw > 0.92) {
        var a = (tw - 0.92) * 8;
        var grad = ctx.createRadialGradient(d.px, sy, 0, d.px, sy, d.r * 2.2);
        grad.addColorStop(0, 'rgba(255,255,252,' + Math.min(0.55, a * 0.5).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255,255,252,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(d.px, sy, d.r * 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /* cursor sweeps settled snow off text lines — gentle version */
  function sweepSettled(viewTop) {
    if (touch || mouse.speed < 6) return;
    for (var i = settled.length - 1; i >= 0; i--) {
      var d = settled[i];
      var sy = d.py - viewTop;
      var mdx = d.px - mouse.x, mdy = sy - mouse.y;
      if (mdx * mdx + mdy * mdy < 4900) {              // 70px, was 90px
        settled.splice(i, 1);
        flakes.push({
          px: d.px, py: d.py, r: d.r,
          vx: mouse.vx * 0.12 + rand(-0.4, 0.4), vy: -rand(0.4, 1.1),
          a: d.a, sway: rand(0, Math.PI * 2), swayAmp: rand(0.2, 0.5), depth: 0.7
        });
        if (flakes.length > N + 60) flakes.shift();
      }
    }
    mouse.speed *= 0.8;
  }

  if (!touch) {
    window.addEventListener('mousemove', function (e) {
      var dx = e.clientX - mouse.x, dy = e.clientY - mouse.y;
      if (mouse.x > -999) { mouse.vx = dx; mouse.vy = dy; mouse.speed = Math.abs(dx) + Math.abs(dy); }
      mouse.x = e.clientX; mouse.y = e.clientY;
    }, { passive: true });
  }

  document.addEventListener('visibilitychange', function () {
    if (!snowOn) { running = false; return; }
    running = !document.hidden;
    if (running) requestAnimationFrame(tick);
  });

  function setSnow(on) {
    snowOn = !!on;
    try { localStorage.setItem(KEY, snowOn ? 'on' : 'off'); } catch (e) {}
    syncToggle();
    c.style.display = snowOn ? '' : 'none';
    running = snowOn;
    if (snowOn) { lastScrollY = -1; lastBuild = 0; requestAnimationFrame(tick); }
    else { try { ctx.clearRect(0, 0, W, H); } catch (e) {} }
  }
  tg.addEventListener('click', function () { setSnow(!snowOn); });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); buildShelves(); }, 160);
  });

  function tick() {
    if (!running || !snowOn) return;
    var viewTop = window.pageYOffset;
    var now = performance.now();
    ctx.clearRect(0, 0, W, H);
    tGlobal += 16.7;

    if (!touch) { mouse.vx *= 0.88; mouse.vy *= 0.88; }

    refreshDocH(false);
    if (bankTop !== docH) bankTop = docH;    // document grew/shrank (images, FAQ)

    // lazy shelf rebuild: only after real scrolling, throttled harder on mobile
    var interval = mobile ? 1100 : 450;
    var moved = Math.abs(viewTop - lastScrollY) > 2;
    if (moved) scrollDir = viewTop > lastScrollY ? 1 : -1;
    if (now - lastBuild > interval && (moved || now - lastBuild > 2500)) {
      buildShelves();
      lastScrollY = viewTop;
    }

    relaxBank();
    sweepSettled(viewTop);

    drawBank(viewTop);
    drawSparkles(viewTop);

    for (var i = settled.length - 1; i >= 0; i--) {
      var d = settled[i];
      var sy = d.py - viewTop;
      if (sy < -80 || sy > H + 80) { settled.splice(i, 1); continue; }
      d.a -= 0.00045;                          // melts in ~15-40s instead of minutes
      if (d.a <= 0.10) { settled.splice(i, 1); continue; }
      ctx.beginPath(); ctx.fillStyle = 'rgba(0,0,0,0.07)';
      ctx.arc(d.px + 1, sy + 1.6, d.r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = 'rgba(242,240,234,' + d.a.toFixed(3) + ')';
      ctx.arc(d.px, sy, d.r, 0, Math.PI * 2); ctx.fill();
    }

    for (var j = 0; j < flakes.length; j++) {
      var f = flakes[j];
      var sx = f.px, sy = f.py - viewTop;

      // gentle breeze: a light nudge instead of the old clearing bubble
      if (!touch) {
        var mdx = sx - mouse.x, mdy = sy - mouse.y;
        var md2 = mdx * mdx + mdy * mdy;
        if (md2 < 3600) {                                    // 60px, was 110px
          var dist = Math.sqrt(md2) || 1;
          var push = 1 - dist / 60;
          f.vx += (mdx / dist) * push * 0.16 + mouse.vx * 0.010 * push;
          f.vy += (mdy / dist) * push * 0.06;
        }
      }

      f.sway += 0.008 + f.depth * 0.006;
      f.px += f.vx + Math.sin(f.sway) * f.swayAmp * 0.3;
      f.py += f.vy;
      f.vx *= 0.985; f.vy *= 0.985;
      f.vy += (0.9 + f.depth * 0.55 - f.vy) * 0.02;

      if (f.vy > 0) {
        var s = findLanding(f.px, f.py);
        if (s) {
          /* thin the crowd: a line takes only so much snow, otherwise it turns
             into dirty clumps of overlapping dots */
          var crowd = 0;
          for (var ci = 0; ci < settled.length; ci++) {
            var cd = settled[ci];
            if (Math.abs(cd.py - s.docTop) < 6 && Math.abs(cd.px - f.px) < 11) crowd++;
          }
          if (crowd < 2) {
            settled.push({ px: f.px, py: s.docTop - f.r * 0.35, r: f.r, a: Math.min(0.95, f.a + 0.18) });
            if (settled.length > MAX_SETTLED) settled.shift();
            flakes.splice(j, 1); j--;
            continue;
          }
          /* too crowded here — the flake slips past and keeps falling */
        }
        // land on the page-bottom snowbank, but only when it is on screen
        var gi = Math.floor(f.px / CELL);
        var crest = bankTop - viewTop;
        if (gi >= 0 && gi < COLS && crest - bank[gi] < H + 60 && f.py >= bankTop - bank[gi] - 2) {
          var amt = 0.5 + f.r * 0.22;
          for (var gi2 = gi - 3; gi2 <= gi + 3; gi2++) {
            if (gi2 < 0 || gi2 >= COLS) continue;
            var dd = gi2 - gi;
            var wgt = Math.exp(-(dd * dd) / 7.0);
            var v = bank[gi2];
            var nv = ((v >= 2 && v <= bankMax) ? v : bankH * 0.72) + amt * wgt;
            bank[gi2] = nv > bankMax ? bankMax : nv;
          }
          flakes.splice(j, 1); j--;
          continue;
        }
      }

      if (sy > H + 40 || sy < -140 || f.px > W + 10 || f.px < -10) {
        var nf = makeFlake(false);
        if (scrollDir > 0) nf.py = viewTop + rand(H * 0.55, H + 140);      /* scrolled down: refill from below */
        else if (scrollDir < 0) nf.py = viewTop - rand(20, 160);
        flakes[j] = nf;
        continue;
      }

      ctx.beginPath(); ctx.fillStyle = 'rgba(0,0,0,' + (0.10 * f.depth).toFixed(3) + ')';
      ctx.arc(sx + 1.2, sy + f.r * 0.8 + 1.2, f.r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = 'rgba(243,241,235,' + f.a.toFixed(3) + ')';
      ctx.arc(sx, sy, f.r, 0, Math.PI * 2); ctx.fill();
      if (f.depth > 0.75) {
        ctx.beginPath(); ctx.fillStyle = 'rgba(255,255,250,0.5)';
        ctx.arc(sx - f.r * 0.3, sy - f.r * 0.3, f.r * 0.35, 0, Math.PI * 2); ctx.fill();
      }
    }

    var guard = 0;
    while (flakes.length < N && guard++ < 4) flakes.push(makeFlake(false));

    requestAnimationFrame(tick);
  }

  resize();
  buildShelves();
  for (var q = 0; q < N; q++) flakes.push(makeFlake(true));
  if (snowOn) requestAnimationFrame(tick); else c.style.display = 'none';

  // shelves may be wrong before fonts/images finish — rebuild once on load
  if (document.readyState !== 'complete') {
    window.addEventListener('load', function () {
      refreshDocH(true);
      bankTop = docH;
      buildShelves();
    });
  }
})();
