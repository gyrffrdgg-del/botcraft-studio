/* Маленькие 3D-иконки для брифа и «Других услуг».
   Один общий WebGL-рендерер, результат копируется в 2D-canvas каждой плитки.
   Материалы матовые, свет мягкий, объекты по центру и не растянуты. */
(function () {
  'use strict';
  function boot() {
    if (typeof THREE === 'undefined') { loadThree(); return; }
    preloadTextures(start);
  }
  function preloadTextures(cb) {
    var names = ['body-metal.jpg', 'gold-metal.jpg', 'cream-metal.jpg', 'body-deep.jpg'];
    var left = names.length, done = false;
    function one() { if (--left <= 0 && !done) { done = true; cb(); } }
    names.forEach(function (n) {
      var t = new THREE.TextureLoader().load('img/tex/' + n, one, undefined, one);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.encoding = THREE.sRGBEncoding; t.anisotropy = 2;
      texCache[n] = t;
    });
    setTimeout(function () { if (!done) { done = true; cb(); } }, 2500);
  }

  function loadThree() {
    if (window.__bc3loading) return;
    window.__bc3loading = true;
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.async = true;
    s.onload = function () { boot(); };
    document.head.appendChild(s);
  }

  var C = { body: 0x252831, gold: 0xc9a87c, goldL: 0xe2cda6, cream: 0xe8e2d4, deep: 0x14161c };

  function mat(color, rough, metal, plain) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? .85 : rough, metalness: metal == null ? .08 : metal });
    /* фактура: свой CC0-материал в цвете палитры (если текстура загружена).
       plain=true — гладкий мат без карты: нужен мелким составным объектам,
       где текстура на гранях даёт рябь при вращении */
    if (texCache && !plain) {
      if (color === C.body && texCache['body-metal.jpg']) { m.map = texCache['body-metal.jpg']; m.color.setHex(0xffffff); }
      else if (color === C.gold && texCache['gold-metal.jpg']) { m.map = texCache['gold-metal.jpg']; m.color.setHex(0xffffff); }
      else if (color === C.goldL && texCache['gold-metal.jpg']) { m.map = texCache['gold-metal.jpg']; m.color.setHex(0xe8dcc4); }
      else if (color === C.cream && texCache['cream-metal.jpg']) { m.map = texCache['cream-metal.jpg']; m.color.setHex(0xffffff); }
      else if (color === C.deep && texCache['body-deep.jpg']) { m.map = texCache['body-deep.jpg']; m.color.setHex(0xffffff); }
    }
    return m;
  }

  function box(w, h, d, m, x, y, z) {
    var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    if (x !== undefined) o.position.set(x, y || 0, z || 0);
    return o;
  }
  function cyl(rt, rb, h, m, x, y, z, seg) {
    var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 32), m);
    if (x !== undefined) o.position.set(x, y || 0, z || 0);
    return o;
  }
  function sph(r, m, x, y, z, seg) {
    var o = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 28, seg || 20), m);
    if (x !== undefined) o.position.set(x, y || 0, z || 0);
    return o;
  }
  /* скруглённый параллелепипед через экструзию со скруглённым контуром */
  function rbox(w, h, d, r, m, x, y, z) {
    var s = new THREE.Shape();
    var sx = -w / 2, sy = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(sx + r, sy);
    s.lineTo(sx + w - r, sy); s.quadraticCurveTo(sx + w, sy, sx + w, sy + r);
    s.lineTo(sx + w, sy + h - r); s.quadraticCurveTo(sx + w, sy + h, sx + w - r, sy + h);
    s.lineTo(sx + r, sy + h); s.quadraticCurveTo(sx, sy + h, sx, sy + h - r);
    s.lineTo(sx, sy + r); s.quadraticCurveTo(sx, sy, sx + r, sy);
    var g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -d / 2);
    var o = new THREE.Mesh(g, m);
    if (x !== undefined) o.position.set(x, y || 0, z || 0);
    return o;
  }

  /* ---------- текстуры, нарисованные кодом (canvas) ---------- */
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = '#12141a'; x.fillRect(0, 0, w, h);
    draw(x, w, h);
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  function rr(x, bx, by, bw, bh, r) { x.beginPath(); x.moveTo(bx + r, by); x.lineTo(bx + bw - r, by); x.quadraticCurveTo(bx + bw, by, bx + bw, by + r); x.lineTo(bx + bw, by + bh - r); x.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh); x.lineTo(bx + r, by + bh); x.quadraticCurveTo(bx, by + bh, bx, by + bh - r); x.lineTo(bx, by + r); x.quadraticCurveTo(bx, by, bx + r, by); x.closePath(); }
  function goldGrad(x, W) { var g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#c9a87c'); g.addColorStop(1, '#e2cda6'); return g; }

  /* чек об оплате: сумма, статус, галочка */
  function texReceipt() {
    return canvasTex(360, 640, function (x, W, H) {
      x.fillStyle = '#14161c'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#1c1f27'; rr(x, 22, 22, W - 44, H - 44, 22); x.fill();
      x.strokeStyle = 'rgba(201,168,124,.32)'; x.lineWidth = 3; rr(x, 22, 22, W - 44, H - 44, 22); x.stroke();
      x.fillStyle = '#c9a87c'; x.font = '600 22px Arial'; x.fillText('ЧЕК', 50, 84);
      x.fillStyle = '#7a7d86'; x.font = '20px Arial'; x.fillText('BotCraft Studio · онлайн', 50, 118);
      x.strokeStyle = 'rgba(201,168,124,.22)'; x.beginPath(); x.moveTo(50, 142); x.lineTo(W - 50, 142); x.stroke();
      x.fillStyle = '#e8e5dc'; x.font = '700 46px Arial'; x.fillText('ОПЛАЧЕНО', 50, 232);
      x.fillStyle = '#c9a87c'; x.font = '700 74px Arial'; x.fillText('12 400 ₽', 50, 330);
      x.fillStyle = '#9a9da6'; x.font = '22px Arial'; x.fillText('Услуга · доступ отправлен', 50, 380);
      /* галочка в круге */
      x.fillStyle = '#c9a87c'; x.beginPath(); x.arc(110, 498, 46, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#14161c'; x.lineWidth = 10; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(88, 498); x.lineTo(104, 514); x.lineTo(134, 482); x.stroke();
      x.fillStyle = '#9a9da6'; x.font = '20px Arial'; x.fillText('Статус: оплачено', 176, 490);
      x.fillText('Чек отправлен клиенту', 176, 520);
      x.fillStyle = '#4a4d56'; x.font = '18px Arial'; x.fillText('Заказ № 1042 · оплата без ручной сверки', 50, H - 62);
    });
  }

  /* чат бота: пузыри сообщений */
  function texChat() {
    return canvasTex(360, 640, function (x, W, H) {
      x.fillStyle = '#0f1218'; x.fillRect(0, 0, W, H);
      /* шапка */
      x.fillStyle = '#161a22'; x.fillRect(0, 0, W, 86);
      x.fillStyle = '#c9a87c'; x.beginPath(); x.arc(54, 43, 26, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#14161c'; x.font = '700 30px Arial'; x.fillText('B', 46, 53);
      x.fillStyle = '#e8e5dc'; x.font = '700 24px Arial'; x.fillText('BotCraft Studio', 94, 42);
      x.fillStyle = '#c9a87c'; x.font = '18px Arial'; x.fillText('отвечает сейчас', 94, 68);
      /* пузыри */
      x.fillStyle = '#232833'; rr(x, 24, 126, 250, 74, 18); x.fill();
      x.fillStyle = '#e8e5dc'; x.font = '22px Arial'; x.fillText('Здравствуйте! Записать на', 42, 158); x.fillText('консультацию?', 42, 186);
      x.fillStyle = '#c9a87c'; rr(x, 96, 228, 240, 60, 18); x.fill();
      x.fillStyle = '#14161c'; x.font = '700 22px Arial'; x.fillText('Да, на завтра', 116, 264);
      x.fillStyle = '#232833'; rr(x, 24, 316, 280, 112, 18); x.fill();
      x.fillStyle = '#e8e5dc'; x.font = '22px Arial'; x.fillText('Записал на 10:00.', 42, 352); x.fillText('Напоминаю утром.', 42, 384); x.fillText('Менеджеру отправил заявку.', 42, 412);
      x.fillStyle = '#c9a87c'; rr(x, 24, 456, 220, 56, 18); x.fill();
      x.fillStyle = '#14161c'; x.font = '700 22px Arial'; x.fillText('Заявка в CRM ✓', 42, 490);
      x.fillStyle = '#4a4d56'; x.font = '18px Arial'; x.fillText('ответ за 2 секунды · 24/7', 40, H - 48);
    });
  }

  /* экран браузера: страница сайта */
  function texSite() {
    return canvasTex(640, 420, function (x, W, H) {
      x.fillStyle = '#0d0f14'; x.fillRect(0, 0, W, H);
      /* шапка браузера */
      x.fillStyle = '#1a1e27'; x.fillRect(0, 0, W, 52);
      x.fillStyle = '#c9a87c'; x.beginPath(); x.arc(30, 26, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#7a7d86'; x.beginPath(); x.arc(54, 26, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#4a4d56'; x.beginPath(); x.arc(78, 26, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#232833'; rr(x, 110, 12, 380, 28, 14); x.fill();
      x.fillStyle = '#9a9da6'; x.font = '18px Arial'; x.fillText('vashbrend.ru', 126, 32);
      /* hero страницы */
      x.fillStyle = '#12151c'; x.fillRect(0, 52, W, 200);
      x.fillStyle = '#e8e5dc'; x.font = '700 40px Georgia'; x.fillText('Ваш бизнес', 44, 120); x.fillText('работает сам', 44, 166);
      x.fillStyle = '#c9a87c'; x.font = '20px Arial'; x.fillText('Оставьте заявку — ответим за 5 минут', 44, 206);
      x.fillStyle = '#c9a87c'; rr(x, 470, 140, 130, 46, 10); x.fill();
      x.fillStyle = '#14161c'; x.font = '700 20px Arial'; x.fillText('Заявка', 492, 170);
      /* карточки услуг */
      for (var i = 0; i < 3; i++) {
        x.fillStyle = '#1a1e27'; rr(x, 44 + i * 190, 280, 164, 96, 12); x.fill();
        x.strokeStyle = 'rgba(201,168,124,.35)'; x.lineWidth = 2; rr(x, 44 + i * 190, 280, 164, 96, 12); x.stroke();
        x.fillStyle = '#c9a87c'; x.beginPath(); x.arc(72 + i * 190, 310, 9, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#9a9da6'; x.font = '17px Arial'; x.fillText(['Боты', 'Сайты', 'CRM'][i], 90 + i * 190, 316);
        x.fillStyle = '#4a4d56'; x.font = '15px Arial'; x.fillText('заявки → CRM', 64 + i * 190, 348);
      }
    });
  }

  /* ---------- PBR-текстуры (CC0: ambientCG) + подкраска в палитру сайта ---------- */
  var texCache = {};
  function loadTex(name, repeat) {
    if (texCache[name]) return texCache[name];
    var t = new THREE.TextureLoader().load('img/tex/' + name);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat || 1, repeat || 1);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 2;
    texCache[name] = t;
    return t;
  }
  function matT(color, texName, rough, metal) {
    var has = typeof THREE !== 'undefined';
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? .8 : rough, metalness: metal == null ? .2 : metal });
    if (texName) { m.map = loadTex(texName, 1); m.color.setHex(0xffffff); }
    return m;
  }

  /* ---------- объекты: у каждой сферы свой, узнаваемый ---------- */
  var B = {};

  B.services = function () {
    var g = new THREE.Group(), body = mat(C.body, .8, .1, true), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .8, .05, true);
    /* колокольчик-клош: блюдо, купол, ручка */
    g.add(cyl(0.78, 0.82, 0.1, gold, 0, -0.55, 0, 40));
    g.add(cyl(0.62, 0.68, 0.07, cream, 0, -0.48, 0, 36));
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 36, 24, 0, Math.PI * 2, 0, Math.PI / 2), body);
    dome.scale.set(1, 0.92, 1); dome.position.y = -0.45; g.add(dome);
    g.add(cyl(0.07, 0.09, 0.16, gold, 0, 0.1, 0, 16));
    g.add(sph(0.12, gold, 0, 0.2, 0, 20));
    return g;
  };

  B.trade = function () {
    var g = new THREE.Group(), body = mat(C.body, .85, .1, true), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .8, .05, true);
    g.add(rbox(1.0, 1.0, 0.72, 0.14, body, 0, -0.2, 0));
    g.add(rbox(1.02, 0.18, 0.74, 0.08, gold, 0, 0.14, 0));
    g.add(rbox(0.34, 0.34, 0.16, 0.1, gold, 0, -0.12, 0.33));
    var h = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 12, 32, Math.PI), gold);
    h.position.set(0, 0.2, 0); g.add(h);
    g.add(rbox(0.92, 0.1, 0.66, 0.04, cream, 0, -0.72, 0));
    return g;
  };

  B.logistics = function () {
    var g = new THREE.Group(), body = mat(C.body, .85, .1, true), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .8, .05, true), dark = mat(C.deep, .7, .1, true);
    g.add(rbox(1.05, 0.9, 0.7, 0.06, body, 0.3, 0.14, 0));
    g.add(rbox(0.56, 0.6, 0.66, 0.1, gold, -0.56, 0.02, 0));
    g.add(rbox(0.3, 0.24, 0.06, 0.04, cream, -0.56, 0.14, 0.34));
    g.add(box(1.05, 0.07, 0.72, gold, 0.3, 0.34, 0));
    [[-0.56, 0.3], [0.2, 0.3], [0.7, 0.3], [-0.56, -0.3], [0.2, -0.3], [0.7, -0.3]].forEach(function (p) {
      var w = cyl(0.21, 0.21, 0.14, dark, p[0], -0.46, p[1], 22); w.rotation.x = Math.PI / 2; g.add(w);
      var h = cyl(0.09, 0.09, 0.15, gold, p[0], -0.46, p[1], 16); h.rotation.x = Math.PI / 2; g.add(h);
    });
    return g;
  };

  B.realty = function () {
    var g = new THREE.Group(), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .78, .05, true), deep = mat(C.deep, .7, .1, true), wall = mat(0x3a3f4e, .85, .05, true);
    /* дом: тёмные стены, крупная золотая крыша, дверь и окна */
    g.add(rbox(1.22, 0.78, 0.9, 0.05, wall, 0, -0.36, 0));
    var rs = new THREE.Shape();
    rs.moveTo(-0.86, 0); rs.lineTo(0, 0.74); rs.lineTo(0.86, 0); rs.closePath();
    var rg = new THREE.ExtrudeGeometry(rs, { depth: 1.0, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
    rg.translate(0, 0, -0.5);
    var roof = new THREE.Mesh(rg, gold);
    roof.position.set(0, 0.03, 0); g.add(roof);
    /* труба */
    g.add(box(0.2, 0.46, 0.2, gold, 0.44, 0.56, -0.14));
    g.add(box(0.3, 0.08, 0.3, gold, 0.44, 0.8, -0.14));
    /* дверь и два окна: светлые на тёмной стене */
    g.add(rbox(0.3, 0.5, 0.06, 0.05, gold, -0.02, -0.5, 0.44));
    g.add(rbox(0.2, 0.4, 0.07, 0.04, deep, -0.02, -0.54, 0.45));
    g.add(rbox(0.26, 0.26, 0.06, 0.04, cream, -0.42, -0.22, 0.44));
    g.add(rbox(0.26, 0.26, 0.06, 0.04, cream, 0.38, -0.22, 0.44));
    /* цоколь */
    g.add(rbox(1.3, 0.1, 1.0, 0.03, deep, 0, -0.82, 0));
    return g;
  };

  B.b2b = function () {
    var g = new THREE.Group(), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .75, .08, true), body = mat(0x3a3f4e, .85, .05, true), deep = mat(C.deep, .7, .1, true);
    /* биржевой график: три столбца растут слева направо на общей подставке + стрелка вверх */
    var base = rbox(1.78, 0.12, 0.62, 0.04, deep, 0, -0.66, 0); g.add(base);
    var bars = [[-0.56, 0.46, body], [0, 0.8, body], [0.56, 1.14, gold]];
    bars.forEach(function (b) {
      var x = b[0], h = b[1], m = b[2];
      g.add(rbox(0.42, h, 0.46, 0.06, m, x, -0.6 + h / 2, 0));
      /* светлая кромка сверху — столбцы читаются даже сбоку */
      g.add(rbox(0.42, 0.07, 0.47, 0.03, b[0] === 0.56 ? cream : gold, x, -0.6 + h, 0));
    });
    /* стрелка роста */
    g.add(box(0.08, 0.3, 0.08, cream, 0.56, 0.7, 0));
    var tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), cream);
    tip.rotation.y = Math.PI / 4; tip.position.set(0.56, 0.94, 0); g.add(tip);
    return g;
  };

  B.it = function () {
    var g = new THREE.Group(), body = mat(C.body, .8, .1, true), gold = mat(C.gold, .5, .3, true), dark = mat(0x171a22, .6, .2, true);
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.76), new THREE.MeshBasicMaterial({ map: texSite() }));
    scr.position.set(0, 0.24, 0.122); g.add(scr);
    g.add(rbox(1.6, 1.04, 0.18, 0.1, body, 0, 0.24, 0));
    g.add(rbox(0.1, 0.14, 0.05, 0.02, dark, -0.5, -0.32, 0));
    g.add(cyl(0.09, 0.13, 0.3, body, 0, -0.4, 0, 20));
    g.add(rbox(0.86, 0.1, 0.56, 0.05, gold, 0, -0.6, 0));
    return g;
  };

  B.edu = function () {
    var g = new THREE.Group(), body = mat(C.body, .85, .1, true), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .8, .05, true);
    /* академическая шапочка: нижняя часть, квадратная платформа, кисточка */
    g.add(cyl(0.42, 0.46, 0.36, body, 0, -0.38, 0, 32));
    var cap = box(1.2, 0.11, 1.2, gold, 0, -0.16, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
    g.add(box(0.5, 0.1, 0.5, gold, 0, -0.09, 0));
    g.add(cyl(0.03, 0.03, 0.5, gold, 0.42, 0.02, 0.18, 8));
    g.add(sph(0.12, cream, 0.42, -0.26, 0.18, 16));
    g.add(rbox(0.22, 0.26, 0.05, 0.03, cream, 0.42, 0.2, 0.18));
    return g;
  };

  B.crm = function () {
    var g = new THREE.Group(), body = mat(0x2e323f, .85, .08, true), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .8, .05, true);
    /* канбан-доска: три карточки-сделки, средняя золотая (в работе) */
    [[-0.66, 0.0, body], [0, 0.16, gold], [0.66, 0.0, body]].forEach(function (d) {
      g.add(rbox(0.56, 0.92, 0.12, 0.07, d[2], d[0], d[1], 0));
      g.add(rbox(0.34, 0.07, 0.04, 0.02, cream, d[0], d[1] + 0.26, 0.08));
      g.add(rbox(0.34, 0.07, 0.04, 0.02, gold, d[0], d[1] + 0.1, 0.08));
      g.add(rbox(0.22, 0.07, 0.04, 0.02, cream, d[0] - 0.06, d[1] - 0.06, 0.08));
      g.add(rbox(0.34, 0.05, 0.04, 0.02, gold, d[0], d[1] - 0.22, 0.08));
    });
    return g;
  };

  B.other = function () {
    var g = new THREE.Group(), body = mat(C.body, .85, .1, true), gold = mat(C.gold, .5, .3, true), cream = mat(C.cream, .8, .05, true);
    g.add(sph(0.55, body, -0.18, -0.05, 0, 32));
    g.add(sph(0.36, gold, 0.48, 0.22, 0.1, 28));
    g.add(sph(0.28, cream, 0.3, -0.42, 0.35, 24));
    return g;
  };

  /* другие услуги */
  B['rel-bots'] = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    /* экран телефона с натянутой текстурой чата */
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.18), new THREE.MeshBasicMaterial({ map: texChat() }));
    scr.position.set(-0.25, 0.0, 0.149); g.add(scr);
    g.add(rbox(1.0, 1.45, 0.16, 0.12, mat(C.body, .8, .1, true), -0.25, 0, 0));
    g.add(rbox(0.82, 1.22, 0.03, 0.08, mat(0x171a22, .6, .2, true), -0.25, 0, 0.1));
    g.add(rbox(0.58, 0.26, 0.16, 0.12, gold, 0.46, 0.36, 0.1));
    g.add(rbox(0.5, 0.24, 0.16, 0.12, cream, 0.42, -0.08, 0.1));
    return g;
  };

  B['rel-neuro'] = function () {
    var g = new THREE.Group(), gold = mat(C.gold, .55, .35), goldL = mat(C.goldL, .55, .35), cream = mat(C.cream, .8);
    var pts = [[-0.7, 0.45, 0], [-0.75, -0.35, 0.2], [0, 0.7, -0.1], [0, -0.05, 0.3], [0.75, 0.35, 0], [0.7, -0.45, -0.1], [0.15, -0.72, 0]];
    var mats = [gold, goldL, cream, gold, cream, goldL, gold];
    pts.forEach(function (p, i) { g.add(sph(i === 3 ? 0.22 : 0.14, mats[i], p[0], p[1], p[2] || 0, 18)); });
    var links = [[0, 2], [2, 4], [0, 3], [1, 3], [3, 4], [3, 5], [4, 5], [1, 6], [5, 6], [2, 3]];
    links.forEach(function (l) {
      var a = new THREE.Vector3(pts[l[0]][0], pts[l[0]][1], pts[l[0]][2] || 0);
      var b = new THREE.Vector3(pts[l[1]][0], pts[l[1]][1], pts[l[1]][2] || 0);
      var mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), len = dir.length();
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 8), goldL);
      rod.position.copy(mid);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      g.add(rod);
    });
    return g;
  };

  B['rel-pay'] = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8), deep = mat(C.deep, .7, .1);
    /* карта с чипом */
    g.add(rbox(1.6, 1.0, 0.1, 0.1, body, -0.16, 0.12, 0));
    g.add(box(1.6, 0.2, 0.11, gold, -0.16, 0.36, 0));
    /* чип */
    g.add(rbox(0.3, 0.2, 0.03, 0.04, gold, -0.58, -0.12, 0.07));
    g.add(box(0.26, 0.02, 0.02, deep, -0.58, -0.12, 0.09));
    /* «чек» с текстурой: статус оплаты */
    var chk = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.42), new THREE.MeshBasicMaterial({ map: texReceipt() }));
    chk.position.set(0.64, -0.06, 0.185); chk.rotation.z = -0.08; g.add(chk);
    var chkBack = rbox(1.0, 1.5, 0.04, 0.08, mat(C.body, .8, .1, true), 0.68, -0.06, 0.12); chkBack.rotation.z = -0.08; g.add(chkBack);
    /* лента-полоса на карте */
    return g;
  };

  B['rel-web'] = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), goldL = mat(C.goldL, .55, .35), cream = mat(C.cream, .8), dark = mat(0x171a22, .6, .2), deep = mat(C.deep, .7, .1);
    /* экран браузера с UI-текстурой */
    g.add(rbox(1.75, 1.25, 0.12, 0.1, body, 0, 0, 0));
    g.add(rbox(1.47, 0.86, 0.03, 0.06, dark, 0, -0.16, 0.075));
    g.add(box(1.75, 0.2, 0.13, gold, 0, 0.52, 0));
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.41, 0.8), new THREE.MeshBasicMaterial({ map: texSite() }));
    scr.position.set(0, -0.16, 0.124); g.add(scr);
    return g;
  };

  /* ---------- рендер ---------- */
  var W = 260, H = 210;
  var shared = null, items = [], raf = null, lastT = 0;

  function getShared() {
    if (shared) return shared;
    var r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(1); r.setSize(W, H, false); r.setClearColor(0x000000, 0);
    shared = r; return r;
  }

  function makeItem(canvas, kind, spin) {
    var r = getShared();
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 40);
    cam.position.set(0, 0.3, 5.0); cam.lookAt(0, 0.02, 0);
    scene.add(new THREE.HemisphereLight(0xd8cfbf, 0x14151a, 0.55));
    var key = new THREE.DirectionalLight(0xfff1dc, 1.0); key.position.set(3.2, 4.6, 5.6); scene.add(key);
    var fill = new THREE.DirectionalLight(0x9fb0d0, 0.35); fill.position.set(-3.4, 1.8, 3.0); scene.add(fill);
    var rim = new THREE.DirectionalLight(0x8a8fa0, 0.35); rim.position.set(-1.6, 3.4, -4.2); scene.add(rim);
    var pivot = new THREE.Group(); scene.add(pivot);
    var g = B[kind] ? B[kind]() : B.other();
    /* нормализуем: по центру, одинаковый размер, пропорции не искажаем */
    var b3 = new THREE.Box3().setFromObject(g), c3 = b3.getCenter(new THREE.Vector3()), sz = b3.getSize(new THREE.Vector3());
    g.position.sub(c3);
    var k = 1.62 / Math.max(sz.x, sz.y, sz.z, 0.001);
    g.scale.setScalar(k);
    pivot.add(g);
    var calm = (kind === 'b2b' || kind === 'realty');
    var item = { canvas: canvas, ctx: canvas.getContext('2d'), scene: scene, cam: cam, pivot: pivot, t: Math.random() * 6, spin: spin == null ? 0.35 : spin, visible: true, hover: false, phase: Math.random() * 6.28, amp: calm ? 0.26 : 0.55, tilt: calm ? 0.22 : 0.42 };
    /* hover: поднимаем и ускоряем вращение */
    var host = canvas.closest('.op, .rel') || canvas;
    host.addEventListener('pointerenter', function () { item.hover = true; });
    host.addEventListener('pointerleave', function () { item.hover = false; });
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (en) { item.visible = en[0].isIntersecting; }, { threshold: 0.01 });
      io.observe(canvas);
    }
    items.push(item);
    return item;
  }

  function drawItem(it, dt) {
    it.t += dt;
    var spinSpeed = it.hover ? 1.6 : it.spin;
    it.pivot.rotation.y = Math.sin(it.t * spinSpeed) * it.amp + (it.hover ? it.t * 0.5 : 0);
    it.pivot.rotation.x = it.tilt + Math.sin(it.t * 0.7 + it.phase) * 0.06;
    it.pivot.position.y = Math.sin(it.t * 1.2 + it.phase) * 0.035 - (it.hover ? 0.05 : 0);
    shared.render(it.scene, it.cam);
    it.ctx.clearRect(0, 0, it.canvas.width, it.canvas.height);
    it.ctx.drawImage(shared.domElement, 0, 0, it.canvas.width, it.canvas.height);
  }

  var acc = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (document.hidden) return;
    acc += dt; if (acc < 0.033) return; var step = acc; acc = 0; dt = step;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.visible) continue;
      drawItem(it, dt);
    }
  }

  function start() {
    var nodes = [].slice.call(document.querySelectorAll('canvas[data-3d]'));
    if (!nodes.length) return;
    var small = window.innerWidth < 700;
    nodes.forEach(function (cv) {
      var dpr = Math.min(window.devicePixelRatio || 1, small ? 1.3 : 1.8);
      var w = cv.clientWidth || 120, h = cv.clientHeight || 100;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      makeItem(cv, cv.getAttribute('data-3d'), parseFloat(cv.getAttribute('data-spin') || '0.35'));
    });
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }

  window.BC3D = { start: start };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
