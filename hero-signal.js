(function () {
  'use strict';

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var canvas = document.getElementById('heroSignal');
  if (!canvas || reduce) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  var hero = document.getElementById('hero') || canvas.parentElement;

  var W = 0, H = 0, dpr = 1, last = 0, raf = 0;
  var active = 0, rebuildMark = 0;
  var mouse = { x: 0, y: 0, on: false };
  var seed = 20261216;
  var geo = { routes: [], nodes: {}, input: null, left: 0, right: 0, padX: 0, padY: 0, compact: false };

  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function resize() {
    canvas.style.width = '';
    canvas.style.height = '';
    var rect = canvas.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width || window.innerWidth * 0.6));
    H = Math.max(300, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function build() {
    seed = 20261216;
    active = 0;
    rebuildMark = 0;
    var compact = W < 520;
    var padX = compact ? 22 : 46;
    var padY = compact ? 46 : 72;
    var left = padX + 8;
    var right = W - padX - 8;
    var count = compact ? 3 : 5;
    var ys = [];
    var i;

    for (i = 0; i < count; i++) {
      var base = padY + (H - padY * 2) * (i / (count - 1 || 1));
      ys.push(Math.round(base + (rnd() - 0.5) * 10));
    }

    var xs = [
      Math.round(left + (right - left) * 0.3),
      Math.round(left + (right - left) * 0.55),
      Math.round(left + (right - left) * 0.78)
    ];
    var names = compact ? ['IN', 'BOT', 'OUT'] : ['IN', 'BOT', 'CRM', 'PAY', 'OUT'];
    var nodes = {};
    names.forEach(function (name, idx) {
      nodes[name] = { x: right, y: ys[idx % count], label: name, flash: 0 };
    });

    var input = { x: left, y: ys[0], label: 'IN', flash: 0 };
    var specs = [
      ['IN', 'BOT', xs[0], ys[0], ys[1]],
      ['IN', 'CRM', xs[1], ys[0], ys[2]],
      ['BOT', 'PAY', xs[2], ys[1], ys[3]],
      ['CRM', 'OUT', xs[1], ys[2], ys[count - 1]],
      ['PAY', 'OUT', xs[0], ys[3], ys[count - 1]]
    ];
    if (compact) specs = specs.slice(0, 3);

    geo.routes = specs.map(function (spec, idx) {
      var from = spec[0] === 'IN' ? input : nodes[spec[1]];
      var to = nodes[spec[1]] || nodes.OUT;
      if (compact && (spec[1] === 'CRM' || spec[1] === 'PAY')) to = nodes.OUT;
      var pts = [[from.x, from.y], [spec[2], from.y], [spec[2], to.y], [to.x, to.y]];
      var cum = [0];
      var total = 0;
      for (var j = 1; j < pts.length; j++) {
        total += Math.abs(pts[j][0] - pts[j - 1][0]) + Math.abs(pts[j][1] - pts[j - 1][1]);
        cum.push(total);
      }
      return {
        pts: pts,
        cum: cum,
        total: total,
        label: String(idx + 1).padStart(2, '0'),
        to: compact && (spec[1] === 'CRM' || spec[1] === 'PAY') ? 'OUT' : spec[1],
        u: rnd() * 0.85,
        wait: 0,
        next: 1
      };
    });

    geo.nodes = nodes;
    geo.input = input;
    geo.left = left;
    geo.right = right;
    geo.padX = padX;
    geo.padY = padY;
    geo.compact = compact;
  }

  function polyline(pts, color, width) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function pointAt(route, u) {
    var target = Math.max(0, Math.min(1, u)) * route.total;
    var seg = 0;
    while (seg < route.cum.length - 2 && target > route.cum[seg + 1]) seg++;
    var a = route.pts[seg];
    var b = route.pts[seg + 1];
    var span = Math.max(1, route.cum[seg + 1] - route.cum[seg]);
    var k = Math.max(0, Math.min(1, (target - route.cum[seg]) / span));
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k };
  }

  function drawGrid() {
    var step = geo.compact ? 24 : 28;
    ctx.lineWidth = 1;
    for (var x = geo.left; x <= geo.right; x += step) {
      ctx.strokeStyle = Math.round((x - geo.left) / step) % 4 === 0
        ? 'rgba(201,168,124,0.055)' : 'rgba(201,168,124,0.028)';
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, geo.padY - 12);
      ctx.lineTo(Math.round(x) + 0.5, H - geo.padY + 12);
      ctx.stroke();
    }
    for (var y = geo.padY - 12; y <= H - geo.padY + 12; y += step) {
      ctx.strokeStyle = 'rgba(201,168,124,0.028)';
      ctx.beginPath();
      ctx.moveTo(geo.left - 12, Math.round(y) + 0.5);
      ctx.lineTo(geo.right + 12, Math.round(y) + 0.5);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(201,168,124,0.2)';
    ctx.beginPath();
    ctx.moveTo(geo.left, geo.padY - 20);
    ctx.lineTo(geo.left, H - geo.padY + 20);
    ctx.moveTo(geo.right, geo.padY - 20);
    ctx.lineTo(geo.right, H - geo.padY + 20);
    ctx.stroke();

    ctx.fillStyle = 'rgba(122,125,134,0.62)';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('СХЕМА 01 / МАРШРУТЫ', geo.left, geo.padY - 30);
    ctx.textAlign = 'right';
    ctx.fillText('BC / ' + String(geo.routes.length).padStart(2, '0'), geo.right, geo.padY - 30);
    ctx.textAlign = 'left';
  }

  function drawNode(node) {
    var hot = mouse.on && Math.abs(mouse.x - node.x) < 54 && Math.abs(mouse.y - node.y) < 54;
    node.flash = Math.max(0, node.flash - 0.018);
    var size = hot || node.flash > 0 ? 10 : 8;
    var grow = node.flash > 0 ? (1 - node.flash) * 7 : 0;

    ctx.strokeStyle = hot ? 'rgba(223,203,163,0.8)' : 'rgba(201,168,124,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(node.x - size / 2, node.y - size / 2, size, size);
    if (grow > 0) {
      ctx.strokeStyle = 'rgba(223,203,163,' + (node.flash * 0.45).toFixed(2) + ')';
      ctx.strokeRect(node.x - size / 2 - grow, node.y - size / 2 - grow, size + grow * 2, size + grow * 2);
    }
    if (!geo.compact || node.label !== 'OUT') {
      ctx.fillStyle = 'rgba(122,125,134,0.85)';
      ctx.font = '8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(node.label, node.x - 11, node.y + 3);
      ctx.textAlign = 'left';
    }
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    var dt = Math.min(50, now - last || 16);
    last = now;

    var parX = mouse.on ? (mouse.x / W - 0.5) * 5 : 0;
    var parY = mouse.on ? (mouse.y / H - 0.5) * 4 : 0;
    var cycle = now % 11000;
    var rebuilding = cycle > 8700 && cycle < 10200;
    var next = (active + 1) % geo.routes.length;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(parX, parY);
    drawGrid();

    geo.routes.forEach(function (route, idx) {
      var isActive = idx === active;
      var isNext = rebuilding && idx === next;
      polyline(route.pts,
        isNext ? 'rgba(223,203,163,0.36)' : (isActive ? 'rgba(201,168,124,0.5)' : 'rgba(122,125,134,0.22)'),
        isActive ? 1.4 : 1);

      if (isNext) {
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = -((now * 0.03) % 9);
        polyline([
          [route.pts[0][0], route.pts[0][1] - 6],
          [route.pts[1][0], route.pts[1][1] - 6],
          [route.pts[2][0], route.pts[2][1] + 6],
          [route.pts[3][0], route.pts[3][1] + 6]
        ], 'rgba(223,203,163,0.46)', 1);
        ctx.setLineDash([]);
      }
    });

    geo.routes.forEach(function (route, idx) {
      if (route.wait > 0) {
        route.wait -= dt;
      } else {
        route.u += dt * 0.00008;
        if (route.next < route.cum.length - 1 && route.u * route.total >= route.cum[route.next] - 1) {
          route.u = route.cum[route.next] / route.total;
          route.next++;
          route.wait = 110 + rnd() * 110;
        }
        if (route.u >= 1) {
          (geo.nodes[route.to] || geo.input).flash = 1;
          route.u = 0;
          route.next = 1;
          route.wait = 220 + rnd() * 160;
        }
      }

      var p = pointAt(route, route.u);
      var tail = pointAt(route, Math.max(0, route.u - 14 / route.total));
      ctx.strokeStyle = idx === active ? 'rgba(223,203,163,0.5)' : 'rgba(201,168,124,0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = idx === active ? '#dfcba3' : '#c9a87c';
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      if (idx === active) {
        ctx.strokeStyle = 'rgba(201,168,124,0.34)';
        ctx.strokeRect(p.x - 4.5, p.y - 4.5, 9, 9);
      }
    });

    drawNode(geo.input);
    Object.keys(geo.nodes).forEach(function (key) { drawNode(geo.nodes[key]); });

    if (rebuilding) {
      ctx.fillStyle = 'rgba(223,203,163,0.7)';
      ctx.font = '8px "IBM Plex Mono", monospace';
      ctx.fillText('ПЕРЕСБОРКА ' + geo.routes[next].label, geo.left, geo.padY - 46);
    }
    ctx.restore();

    if (rebuilding && cycle > 10050 && rebuildMark !== next) {
      active = next;
      rebuildMark = next;
    }
    if (cycle < 900) rebuildMark = 0;
  }

  function onMove(e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (W / Math.max(1, rect.width));
    mouse.y = (e.clientY - rect.top) * (H / Math.max(1, rect.height));
    mouse.on = true;
  }

  function onLeave() { mouse.on = false; }

  function start() {
    resize();
    canvas.classList.add('ready');
    window.addEventListener('resize', resize, { passive: true });
    hero.addEventListener('mousemove', onMove, { passive: true });
    hero.addEventListener('mouseleave', onLeave, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    });
    last = performance.now();
    raf = requestAnimationFrame(draw);
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
