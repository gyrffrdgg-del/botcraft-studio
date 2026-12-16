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
  var payloads = ['ЗАЯВКА', 'UTM', 'ЛИД', 'ОПЛАТА', 'СЧЁТ'];
  var defs = [
    { label: 'БОТ', dy: -108 },
    { label: 'CRM', dy: -56 },
    { label: 'РЕКЛАМА', dy: 56 },
    { label: 'ПЛАТЕЖИ', dy: 108 },
    { label: 'ОТЧЁТ', dy: 156 }
  ];
  var cfg = { busY: 0, start: 0, end: 0, span: 0, modules: [], packets: [], small: false };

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
    var small = W < 520;
    var padX = small ? 18 : 42;
    var busY = Math.round(H * (small ? 0.52 : 0.47));
    var start = padX + 6;
    var end = W - padX - 10;
    var span = Math.max(1, end - start);
    var list = small ? [defs[0], defs[1], defs[3]] : defs;
    var dyScale = small ? 0.55 : 1;

    cfg.small = small;
    cfg.busY = busY;
    cfg.start = start;
    cfg.end = end;
    cfg.span = span;
    cfg.modules = list.map(function (def, idx) {
      var u = (idx + 1) / (list.length + 1);
      return {
        label: def.label,
        u: u,
        x: start + span * u,
        y: Math.round(busY + def.dy * dyScale),
        flash: 0,
        payload: '',
        delivery: 0
      };
    });
    cfg.packets = [0, 0.24, 0.48, 0.72].map(function (u, idx) {
      return { u: u, next: 0, payload: payloads[idx % payloads.length], speed: 0.000068 + (idx % 2) * 0.000009 };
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

  function drawGrid() {
    var step = cfg.small ? 24 : 28;
    var top = Math.min(cfg.busY - 170, 34);
    var bottom = Math.max(cfg.busY + 190, H - 34);
    for (var x = cfg.start; x <= cfg.end; x += step) {
      line(Math.round(x) + 0.5, top, Math.round(x) + 0.5, bottom,
        Math.round((x - cfg.start) / step) % 4 === 0 ? 'rgba(201,168,124,0.05)' : 'rgba(201,168,124,0.025)');
    }
    for (var y = top; y <= bottom; y += step) {
      line(cfg.start - 10, Math.round(y) + 0.5, cfg.end + 10, Math.round(y) + 0.5, 'rgba(201,168,124,0.025)');
    }
    ctx.fillStyle = 'rgba(122,125,134,0.7)';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('ШИНА / ПЕРЕДАЧА ДАННЫХ', cfg.start, top - 12);
    ctx.textAlign = 'right';
    ctx.fillText('BC / ' + String(cfg.modules.length).padStart(2, '0'), cfg.end, top - 12);
    ctx.textAlign = 'left';
  }

  function drawBus() {
    line(cfg.start, cfg.busY, cfg.end, cfg.busY, 'rgba(201,168,124,0.42)', 1.4);
    ctx.setLineDash([3, 6]);
    line(cfg.start, cfg.busY + 4, cfg.end, cfg.busY + 4, 'rgba(122,125,134,0.22)', 1);
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(201,168,124,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cfg.start - 5, cfg.busY - 5, 10, 10);
    ctx.strokeRect(cfg.end - 4, cfg.busY - 4, 8, 8);
    ctx.fillStyle = 'rgba(122,125,134,0.75)';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('СИГНАЛ', cfg.start - 4, cfg.busY - 12);
    ctx.textAlign = 'right';
    ctx.fillText('BC', cfg.end + 4, cfg.busY - 12);
    ctx.textAlign = 'left';
  }

  function drawModule(mod) {
    var hot = mouse.on && Math.abs(mouse.x - mod.x) < 58 && Math.abs(mouse.y - mod.y) < 58;
    var lit = mod.flash > 0 || hot;
    var size = lit ? 10 : 8;
    var color = lit ? 'rgba(223,203,163,' + (0.5 + mod.flash * 0.45).toFixed(2) + ')' : 'rgba(201,168,124,0.42)';

    line(mod.x, cfg.busY, mod.x, mod.y, lit ? 'rgba(223,203,163,0.45)' : 'rgba(201,168,124,0.24)', 1);

    ctx.fillStyle = lit ? '#dfcba3' : 'rgba(10,11,16,1)';
    ctx.fillRect(mod.x - 4, cfg.busY - 4, 8, 8);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(mod.x - 4, cfg.busY - 4, 8, 8);

    ctx.strokeStyle = color;
    ctx.strokeRect(mod.x - size / 2, mod.y - size / 2, size, size);

    ctx.fillStyle = lit ? 'rgba(223,203,163,0.9)' : 'rgba(154,157,166,0.8)';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(mod.label, mod.x + 11, mod.y + 3);

    if (mod.flash > 0 && !cfg.small) {
      ctx.fillStyle = 'rgba(223,203,163,' + (mod.flash * 0.72).toFixed(2) + ')';
      ctx.fillText('← ' + mod.payload, mod.x + 11, mod.y + 15);
    }
    ctx.textAlign = 'left';
  }

  function drawDelivery(mod) {
    if (mod.delivery <= 0) return;
    var k = 1 - mod.delivery;
    var y = cfg.busY + (mod.y - cfg.busY) * k;
    var fromY = cfg.busY + (mod.y - cfg.busY) * Math.max(0, k - 0.28);
    line(mod.x, fromY, mod.x, y, 'rgba(223,203,163,' + (mod.delivery * 0.55).toFixed(2) + ')', 1.4);
    ctx.fillStyle = '#dfcba3';
    ctx.fillRect(mod.x - 2, y - 2, 4, 4);
  }

  function drawPacket(packet) {
    var x = cfg.start + cfg.span * packet.u;
    line(x - 16, cfg.busY, x, cfg.busY, 'rgba(223,203,163,0.45)', 1);
    ctx.fillStyle = '#dfcba3';
    ctx.fillRect(x - 2, cfg.busY - 2, 4, 4);
    ctx.strokeStyle = 'rgba(201,168,124,0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 4.5, cfg.busY - 4.5, 9, 9);
    if (!cfg.small) {
      ctx.fillStyle = 'rgba(223,203,163,0.62)';
      ctx.font = '7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(packet.payload, x - 10, cfg.busY - 13);
      ctx.textAlign = 'left';
    }
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    var dt = Math.min(50, now - last || 16);
    last = now;

    var parX = mouse.on ? (mouse.x / W - 0.5) * 4 : 0;
    var parY = mouse.on ? (mouse.y / H - 0.5) * 3 : 0;

    cfg.modules.forEach(function (mod) {
      mod.flash = Math.max(0, mod.flash - dt * 0.00055);
      if (mod.delivery > 0) {
        mod.delivery = Math.max(0, mod.delivery - dt / 620);
        if (mod.delivery === 0) mod.flash = 1;
      }
    });

    cfg.packets.forEach(function (packet) {
      packet.u += dt * packet.speed;
      while (packet.next < cfg.modules.length && packet.u >= cfg.modules[packet.next].u) {
        var mod = cfg.modules[packet.next];
        mod.payload = packet.payload;
        mod.delivery = 1;
        mod.flash = 0.6;
        packet.next++;
      }
      if (packet.u >= 1) {
        packet.u -= 1;
        packet.next = 0;
        var idx = (payloads.indexOf(packet.payload) + 1) % payloads.length;
        packet.payload = payloads[idx];
      }
    });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(parX, parY);
    drawGrid();
    drawBus();
    cfg.modules.forEach(drawModule);
    cfg.packets.forEach(drawPacket);
    cfg.modules.forEach(drawDelivery);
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
