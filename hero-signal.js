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
  var mouse = { x: 0, y: 0, on: false };

  var defs = [
    { key: 'form', label: 'ФОРМА',    ref: 'J1', u: 0.07, side: -1, depth: 0.50 },
    { key: 'bot',  label: 'БОТ',      ref: 'U1', u: 0.21, side: -1, depth: 1.00 },
    { key: 'queue',label: 'ОЧЕРЕДЬ',  ref: 'Q1', u: 0.37, side: -1, depth: 0.52 },
    { key: 'crm',  label: 'CRM',      ref: 'U2', u: 0.54, side: -1, depth: 0.86 },
    { key: 'ads',  label: 'РЕКЛАМА',  ref: 'U3', u: 0.15, side:  1, depth: 0.54 },
    { key: 'pay',  label: 'ПЛАТЕЖИ',  ref: 'U4', u: 0.47, side:  1, depth: 1.00 },
    { key: 'log',  label: 'ЛОГ',      ref: 'D1', u: 0.70, side:  1, depth: 0.52 },
    { key: 'report',label: 'ОТЧЁТ',   ref: 'J2', u: 0.90, side:  1, depth: 0.84 }
  ];

  var payloads = [
    { code: 'ЗАЯВКА', lane: 1, route: ['form', 'bot', 'crm', 'report'] },
    { code: 'UTM',     lane: 0, route: ['ads', 'log', 'report'] },
    { code: 'ЛИД',     lane: 1, route: ['bot', 'queue', 'crm', 'report'] },
    { code: 'ОПЛАТА',  lane: 1, route: ['pay', 'log', 'report'] },
    { code: 'СЧЁТ',    lane: 0, route: ['crm', 'pay', 'report'] },
    { code: 'WEBHOOK', lane: 1, route: ['bot', 'crm', 'pay', 'report'] },
    { code: 'ОТКЛИК',  lane: 0, route: ['ads', 'queue', 'crm', 'report'] }
  ];

  var mobileKeys = { bot: 1, crm: 1, pay: 1, report: 1 };
  var cfg = { start: 0, end: 0, span: 0, busY: 0, lanes: [], modules: [], byKey: {}, packets: [], small: false };

  function resize() {
    canvas.style.width = '';
    canvas.style.height = '';
    var rect = canvas.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width || window.innerWidth * 0.7));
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
    var small = W < 560;
    var padX = small ? 16 : 44;
    var busY = Math.round(H * (small ? 0.50 : 0.47));
    var start = padX + 8;
    var end = W - padX - 12;
    var span = Math.max(1, end - start);
    var list = small ? defs.filter(function (d) { return mobileKeys[d.key]; }) : defs;
    var scale = small ? 0.58 : 1;

    cfg.small = small;
    cfg.start = start;
    cfg.end = end;
    cfg.span = span;
    cfg.busY = busY;
    cfg.lanes = [busY - 42, busY, busY + 42];
    cfg.byKey = {};
    cfg.modules = list.map(function (def, idx) {
      var u = small ? (idx + 1) / (list.length + 1) : def.u;
      var x = start + span * u;
      var y = Math.round(busY + def.side * (46 + def.depth * 104 * scale));
      var midY = Math.round((busY + y) / 2);
      var boxW = small ? 24 : 30;
      var cx = x + def.side * (small ? 12 : 16);
      var mod = {
        key: def.key, label: def.label, ref: def.ref,
        u: u, side: def.side, x: x, y: y, midY: midY, cx: cx, boxW: boxW,
        queue: 0, flash: 0, ready: 0, busy: 0, ticks: idx % 3, lastCode: ''
      };
      cfg.byKey[def.key] = mod;
      return mod;
    });

    cfg.packets = payloads.map(function (p, idx) {
      var route = p.route.filter(function (k) { return !!cfg.byKey[k]; });
      if (!route.length) route = [list[0].key, list[list.length - 1].key];
      return {
        id: idx, u: -0.06 - idx * 0.08, lane: p.lane, code: p.code, route: route,
        target: 0, current: null, currentIndex: 0, state: 'move',
        progress: 0, timer: 0, ackU: 0, waitNode: null, retried: false
      };
    });
  }

  function line(x1, y1, x2, y2, color, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1;
    ctx.stroke();
  }

  function box(x, y, w, h, fill, stroke) {
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h); }
  }

  function drawGrid() {
    var step = cfg.small ? 22 : 26;
    var x, y, i = 0;
    for (x = cfg.start; x <= cfg.end; x += step) {
      i++;
      line(Math.round(x) + 0.5, 18, Math.round(x) + 0.5, H - 18,
        i % 4 === 0 ? 'rgba(201,168,124,0.055)' : 'rgba(201,168,124,0.022)');
      if (!cfg.small && i % 4 === 0) {
        ctx.fillStyle = 'rgba(122,125,134,0.5)';
        ctx.font = '7px "IBM Plex Mono", monospace';
        ctx.fillText(String.fromCharCode(65 + (i / 4 - 1) % 8), x + 2, 14);
      }
    }
    i = 0;
    for (y = 26; y <= H - 26; y += step) {
      i++;
      line(cfg.start - 12, Math.round(y) + 0.5, cfg.end + 12, Math.round(y) + 0.5,
        i % 4 === 0 ? 'rgba(201,168,124,0.045)' : 'rgba(201,168,124,0.018)');
      if (!cfg.small && i % 4 === 0) {
        ctx.fillStyle = 'rgba(122,125,134,0.42)';
        ctx.font = '7px "IBM Plex Mono", monospace';
        ctx.fillText(String(i / 4), cfg.start - 12, y - 3);
      }
    }
    ctx.fillStyle = 'rgba(122,125,134,0.72)';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('BC / СХЕМА ПЕРЕДАЧИ', cfg.start, H - 8);
    ctx.textAlign = 'right';
    ctx.fillText('REV 04 · ' + String(cfg.modules.length).padStart(2, '0') + ' УЗЛОВ', cfg.end, H - 8);
    ctx.textAlign = 'left';
  }

  function drawRails() {
    var names = ['ВХОД', 'ШИНА ДАННЫХ', 'ПОДТВЕРЖДЕНИЯ'];
    cfg.lanes.forEach(function (y, idx) {
      var main = idx === 1;
      line(cfg.start, y, cfg.end, y,
        main ? 'rgba(201,168,124,0.44)' : 'rgba(122,125,134,0.26)', main ? 1.4 : 1);
      if (!main) {
        ctx.setLineDash([2, 7]);
        line(cfg.start, y + 3, cfg.end, y + 3, 'rgba(122,125,134,0.16)', 1);
        ctx.setLineDash([]);
      }
      for (var x = cfg.start + 12; x < cfg.end; x += 26) {
        box(Math.round(x) - 1, Math.round(y) - 1, 2, 2, 'rgba(201,168,124,0.22)', null);
      }
      ctx.fillStyle = main ? 'rgba(223,203,163,0.7)' : 'rgba(122,125,134,0.68)';
      ctx.font = '8px "IBM Plex Mono", monospace';
      ctx.fillText(names[idx], cfg.start, y - 9);
    });
    box(cfg.start - 5, cfg.busY - 5, 10, 10, null, 'rgba(201,168,124,0.5)');
    box(cfg.end - 4, cfg.busY - 4, 8, 8, null, 'rgba(201,168,124,0.5)');
  }

  function branchPath(mod, fromY, color, dash) {
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    ctx.moveTo(mod.x, fromY);
    ctx.lineTo(mod.x, mod.midY);
    ctx.lineTo(mod.cx, mod.midY);
    ctx.lineTo(mod.cx, mod.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    box(mod.x - 2, mod.midY - 2, 4, 4, 'rgba(10,11,16,1)', color);
    box(mod.cx - 2, mod.midY - 2, 4, 4, 'rgba(10,11,16,1)', color);
  }

  function branchPoint(mod, fromY, t) {
    var a = Math.abs(mod.midY - fromY);
    var b = Math.abs(mod.cx - mod.x);
    var c = Math.abs(mod.y - mod.midY);
    var total = a + b + c || 1;
    var d = Math.max(0, Math.min(1, t)) * total;
    var sx = mod.cx > mod.x ? 1 : -1;
    var sy1 = mod.midY > fromY ? 1 : -1;
    var sy2 = mod.y > mod.midY ? 1 : -1;
    if (d <= a) return { x: mod.x, y: fromY + sy1 * d };
    d -= a;
    if (d <= b) return { x: mod.x + sx * d, y: mod.midY };
    d -= b;
    return { x: mod.cx, y: mod.midY + sy2 * Math.min(d, c) };
  }

  function nodeHot(mod) {
    return mouse.on && Math.abs(mouse.x - mod.cx) < 64 && Math.abs(mouse.y - mod.y) < 58;
  }

  function drawNode(mod) {
    var hot = nodeHot(mod);
    var lit = mod.flash > 0 || mod.ready > 0 || hot;
    var w = mod.boxW;
    var h = 16;
    var x = mod.cx - w / 2;
    var y = mod.y - h / 2;
    var color = lit ? 'rgba(223,203,163,0.82)' : 'rgba(201,168,124,0.42)';
    var labelX = mod.side === -1 ? x + w + 8 : x - 8;

    branchPath(mod, cfg.busY, lit ? 'rgba(223,203,163,0.5)' : 'rgba(201,168,124,0.2)');

    box(x, y, w, h, lit ? 'rgba(223,203,163,0.14)' : 'rgba(10,11,16,0.9)', color);
    box(mod.cx - 2, mod.y - h / 2 - 6, 4, 3,
      mod.flash > 0 ? '#dfcba3' : 'rgba(122,125,134,0.5)', null);

    ctx.textAlign = mod.side === -1 ? 'left' : 'right';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillStyle = lit ? 'rgba(223,203,163,0.95)' : 'rgba(154,157,166,0.82)';
    ctx.fillText(mod.label, labelX, mod.y + 3);
    ctx.fillStyle = 'rgba(122,125,134,0.72)';
    ctx.font = '7px "IBM Plex Mono", monospace';
    ctx.fillText(mod.ref + (mod.busy > 0 ? ' / ЗАНЯТ' : ' / ГОТОВ'), labelX, mod.y + 13);
    ctx.textAlign = 'left';

    var qx = mod.side === -1 ? x - 6 : x + w + 2;
    for (var q = 0; q < Math.min(4, mod.queue); q++) {
      var qy = mod.y - 6 + q * 3;
      box(qx + (mod.side === -1 ? -q * 5 : q * 5), qy, 4, 3, 'rgba(223,203,163,0.6)', null);
    }

    for (var t = 0; t < 5; t++) {
      var tx = x + t * (w / 5) + 1;
      line(tx, mod.y + h / 2 + 4, tx, mod.y + h / 2 + 8,
        t <= mod.ticks % 5 ? 'rgba(201,168,124,0.55)' : 'rgba(122,125,134,0.22)', 1);
    }

    if (hot && !cfg.small) {
      var text = mod.lastCode ? mod.lastCode + ' / ПРИНЯТО' : 'ОЖИДАНИЕ СИГНАЛА';
      ctx.fillStyle = 'rgba(223,203,163,0.8)';
      ctx.font = '7px "IBM Plex Mono", monospace';
      ctx.fillText(text, labelX, mod.y - 12);
    }
  }

  function drawPacketShape(x, y, packet, accent) {
    var color = accent ? '#dfcba3' : 'rgba(223,203,163,0.75)';
    line(x - 14, y, x - 4, y, accent ? 'rgba(223,203,163,0.6)' : 'rgba(201,168,124,0.35)', 1);
    box(x - 4, y - 4, 8, 8, 'rgba(10,11,16,0.95)', color);
    box(x - 1.5, y - 1.5, 3, 3, color, null);
    if (!cfg.small || packet.state === 'process' || packet.state === 'branch') {
      ctx.fillStyle = accent ? 'rgba(223,203,163,0.9)' : 'rgba(223,203,163,0.58)';
      ctx.font = '7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(packet.code, x - 12, y - 10);
      ctx.textAlign = 'left';
    }
  }

  function drawAck(packet) {
    var x = cfg.start + cfg.span * packet.ackU;
    var y = cfg.lanes[2];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    box(-3, -3, 6, 6, 'rgba(10,11,16,1)', 'rgba(223,203,163,0.62)');
    ctx.restore();
    if (!cfg.small) {
      ctx.fillStyle = 'rgba(122,125,134,0.7)';
      ctx.font = '7px "IBM Plex Mono", monospace';
      ctx.fillText('OK', x + 6, y + 3);
    }
  }

  function drawPacket(packet) {
    var x, y, p, accent = false;
    if (packet.state === 'move') {
      x = cfg.start + cfg.span * packet.u;
      y = cfg.lanes[packet.lane];
      if (x < cfg.start - 10) return;
      drawPacketShape(x, y, packet, false);
    } else if (packet.state === 'wait') {
      x = packet.waitNode ? packet.waitNode.x : cfg.start;
      y = cfg.busY;
      drawPacketShape(x, y, packet, true);
    } else if (packet.state === 'branch') {
      p = branchPoint(packet.current, cfg.lanes[packet.lane], packet.progress);
      drawPacketShape(p.x, p.y, packet, true);
    } else if (packet.state === 'process') {
      drawPacketShape(packet.current.cx, packet.current.y - 12, packet, true);
    } else if (packet.state === 'requeue') {
      p = branchPoint(packet.current, cfg.busY, 1 - packet.progress);
      ctx.setLineDash([3, 4]);
      branchPath(packet.current, cfg.busY, 'rgba(223,203,163,0.4)', [3, 4]);
      ctx.setLineDash([]);
      drawPacketShape(p.x, p.y, packet, true);
      if (!cfg.small) {
        ctx.fillStyle = 'rgba(223,203,163,0.7)';
        ctx.font = '7px "IBM Plex Mono", monospace';
        ctx.fillText('ПОВТОР', packet.current.cx + 10, packet.current.y - 14);
      }
    } else if (packet.state === 'ack') {
      drawAck(packet);
    }
  }

  function drawSweep(now) {
    var u = (now % 11000) / 11000;
    var x = cfg.start + cfg.span * u;
    ctx.setLineDash([2, 8]);
    line(x, 24, x, H - 26, 'rgba(223,203,163,0.22)', 1);
    ctx.setLineDash([]);
    box(x - 2, cfg.busY - 2, 4, 4, 'rgba(223,203,163,0.45)', null);
    if (!cfg.small) {
      ctx.fillStyle = 'rgba(122,125,134,0.55)';
      ctx.font = '7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('КОНФИГУРАЦИЯ', x - 5, 34);
      ctx.textAlign = 'left';
    }
  }

  function drawRebuild(now) {
    var phase = now % 15000;
    if (phase < 13200) return;
    var a = (phase - 13200) / 1800;
    var alpha = Math.min(a, 1 - a) * 1.8;
    var color = 'rgba(223,203,163,' + Math.max(0, alpha * 0.5).toFixed(2) + ')';
    var y = cfg.busY - (cfg.small ? 32 : 66);
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cfg.start + cfg.span * 0.12, cfg.busY);
    ctx.lineTo(cfg.start + cfg.span * 0.12, y);
    ctx.lineTo(cfg.start + cfg.span * 0.86, y);
    ctx.lineTo(cfg.start + cfg.span * 0.86, cfg.busY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    if (!cfg.small) {
      ctx.fillStyle = color;
      ctx.font = '7px "IBM Plex Mono", monospace';
      ctx.fillText('ПЕРЕСБОРКА МАРШРУТА', cfg.start + cfg.span * 0.34, y - 6);
    }
  }

  function respawn(packet) {
    packet.id = (packet.id + 1) % payloads.length;
    var next = payloads[packet.id];
    var route = next.route.filter(function (k) { return !!cfg.byKey[k]; });
    if (!route.length) route = [cfg.modules[0].key, cfg.modules[cfg.modules.length - 1].key];
    packet.code = next.code;
    packet.lane = next.lane;
    packet.route = route;
    packet.u = -0.06 - packet.id * 0.07;
    packet.target = 0;
    packet.current = null;
    packet.currentIndex = 0;
    packet.state = 'move';
    packet.progress = 0;
    packet.timer = 0;
    packet.ackU = 0;
    packet.waitNode = null;
    packet.retried = false;
  }

  function update(dt, now) {
    var sweepU = (now % 11000) / 11000;

    cfg.modules.forEach(function (mod) {
      mod.flash = Math.max(0, mod.flash - dt * 0.0013);
      mod.ready = Math.max(0, mod.ready - dt * 0.0009);
      if (Math.abs(mod.u - sweepU) < 0.018) mod.flash = Math.max(mod.flash, 0.3);
    });

    cfg.packets.forEach(function (p) {
      var node;
      if (p.state === 'move') {
        p.u += dt * (0.000054 + (p.id % 3) * 0.000011);
        while (p.target < p.route.length) {
          node = cfg.byKey[p.route[p.target]];
          if (!node || p.u < node.u) break;
          if (node.queue >= 3) {
            p.state = 'wait';
            p.waitNode = node;
            p.timer = 180 + p.id * 30;
            break;
          }
          p.current = node;
          p.currentIndex = p.target;
          p.target++;
          node.queue++;
          p.progress = 0;
          p.state = 'branch';
          break;
        }
        if (p.u > 1.04) respawn(p);
      } else if (p.state === 'wait') {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.state = 'move';
          p.u = p.waitNode.u + 0.006;
          p.waitNode = null;
        }
      } else if (p.state === 'branch') {
        p.progress += dt / 420;
        if (p.progress >= 1) {
          p.progress = 1;
          p.state = 'process';
          p.timer = 360 + (p.id % 3) * 80;
          p.current.queue = Math.max(0, p.current.queue - 1);
          p.current.lastCode = p.code;
          p.current.flash = 1;
        }
      } else if (p.state === 'process') {
        p.timer -= dt;
        p.current.busy = Math.max(0, p.timer / 380);
        if (p.timer <= 0) {
          p.current.busy = 0;
          if (p.code === 'WEBHOOK' && p.current.key === 'pay' && !p.retried) {
            p.retried = true;
            p.state = 'requeue';
            p.progress = 0;
          } else {
            p.current.ticks++;
            p.current.ready = 1;
            p.state = 'ack';
            p.ackU = p.current.u;
          }
        }
      } else if (p.state === 'requeue') {
        p.progress += dt / 320;
        if (p.progress >= 1) {
          p.state = 'move';
          p.target = p.currentIndex;
          p.u = p.current.u - 0.045;
        }
      } else if (p.state === 'ack') {
        p.ackU -= dt * 0.00017;
        if (p.ackU <= 0) respawn(p);
      }
    });
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    var dt = Math.min(50, now - last || 16);
    last = now;
    update(dt, now);

    var parX = mouse.on ? (mouse.x / W - 0.5) * 5 : 0;
    var parY = mouse.on ? (mouse.y / H - 0.5) * 4 : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(parX, parY);
    drawGrid();
    drawRails();
    drawRebuild(now);
    cfg.packets.forEach(drawPacket);
    cfg.modules.forEach(drawNode);
    drawSweep(now);
    ctx.restore();
  }

  function onMove(e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (W / Math.max(1, rect.width));
    mouse.y = (e.clientY - rect.top) * (H / Math.max(1, rect.height));
    mouse.on = true;
  }

  function onLeave() { mouse.on = false; }

  function repaint() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = performance.now();
    draw(last);
  }

  function start() {
    resize();
    canvas.classList.add('ready');
    window.addEventListener('resize', function () {
      resize();
      repaint();
    }, { passive: true });
    hero.addEventListener('mousemove', onMove, { passive: true });
    hero.addEventListener('mouseleave', onLeave, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else {
        repaint();
      }
    });
    repaint();
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
