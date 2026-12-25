/* Маленькие 3D-иконки для брифа и «Других услуг».
   Один общий WebGL-рендерер, результат копируется в 2D-canvas каждой плитки.
   Материалы матовые, свет мягкий, объекты по центру и не растянуты. */
(function () {
  'use strict';
  function boot() {
    if (typeof THREE === 'undefined') { loadThree(); return; }
    start();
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

  function mat(color, rough, metal) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? .85 : rough, metalness: metal == null ? .08 : metal });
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
  function rbox(w, h, d, r, m) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    var g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -d / 2);
    return new THREE.Mesh(g, m);
  }

  /* ---------- объекты: у каждой сферы свой, узнаваемый ---------- */
  var B = {};

  B.services = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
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
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    g.add(rbox(1.0, 1.0, 0.72, 0.14, body, 0, -0.2, 0));
    g.add(rbox(1.02, 0.18, 0.74, 0.08, gold, 0, 0.14, 0));
    g.add(rbox(0.34, 0.34, 0.16, 0.1, gold, 0, -0.12, 0.33));
    var h = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 12, 32, Math.PI), gold);
    h.position.set(0, 0.3, 0); g.add(h);
    g.add(rbox(0.92, 0.1, 0.66, 0.04, cream, 0, -0.72, 0));
    return g;
  };

  B.logistics = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8), dark = mat(C.deep, .7, .1);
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
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8), deep = mat(C.deep, .7, .1);
    g.add(rbox(1.15, 0.95, 0.9, 0.06, body, 0, -0.28, 0));
    var roof = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.52, 4), gold);
    roof.rotation.y = Math.PI / 4; roof.position.y = 0.46; g.add(roof);
    g.add(rbox(0.28, 0.42, 0.06, 0.04, gold, 0, -0.52, 0.47));
    g.add(rbox(0.22, 0.22, 0.06, 0.03, deep, -0.33, -0.12, 0.47));
    g.add(rbox(0.22, 0.22, 0.06, 0.03, cream, 0.33, -0.12, 0.47));
    g.add(box(0.16, 0.46, 0.16, deep, 0.32, 0.56, -0.2));
    return g;
  };

  B.b2b = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    g.add(rbox(1.7, 0.12, 0.8, 0.04, gold, 0, -0.68, 0));
    g.add(rbox(0.36, 0.5, 0.44, 0.06, cream, -0.52, -0.38, 0));
    g.add(rbox(0.36, 0.86, 0.44, 0.06, body, 0, -0.2, 0));
    g.add(rbox(0.36, 1.22, 0.44, 0.06, gold, 0.52, -0.02, 0));
    g.add(box(0.12, 0.12, 0.12, gold, 0.52, 0.68, 0));
    return g;
  };

  B.it = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    g.add(rbox(1.55, 1.0, 0.16, 0.1, body, 0, 0.22, 0));
    g.add(rbox(1.3, 0.76, 0.05, 0.06, mat(0x171a22, .6, .2), 0, 0.22, 0.1));
    g.add(rbox(0.5, 0.09, 0.03, 0.03, gold, -0.32, 0.42, 0.14));
    g.add(rbox(0.28, 0.09, 0.03, 0.03, cream, -0.43, 0.26, 0.14));
    g.add(rbox(0.75, 0.09, 0.03, 0.03, gold, 0.05, 0.04, 0.14));
    g.add(cyl(0.09, 0.12, 0.34, body, 0, -0.42, 0, 20));
    g.add(rbox(0.78, 0.1, 0.5, 0.05, gold, 0, -0.62, 0));
    return g;
  };

  B.edu = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    /* основание — цилиндр, сверху плоская квадратная шапочка, кисточка справа */
    g.add(cyl(0.42, 0.46, 0.42, body, 0, -0.5, 0, 32));
    var cap = box(1.3, 0.1, 1.3, gold, 0, -0.26, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
    g.add(box(0.3, 0.12, 0.3, gold, 0, -0.18, 0));
    g.add(cyl(0.022, 0.022, 0.5, cream, 0.42, -0.02, 0.2, 8));
    g.add(sph(0.11, gold, 0.42, -0.28, 0.2, 16));
    return g;
  };


  B.crm = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8), goldL = mat(C.goldL, .55, .35);
    /* канбан: три колонки-карточки, средняя золотая, сверху флажок-маркер */
    [[-0.72, 0.0, body, -0.02], [0, 0.16, gold, 0.08], [0.72, 0.0, body, -0.02]].forEach(function (d) {
      var card = rbox(0.56, 0.88, 0.12, 0.07, d[2], d[0], d[1], d[3]);
      g.add(card);
      g.add(rbox(0.34, 0.07, 0.03, 0.02, cream, d[0], d[1] + 0.24, d[3] + 0.07));
      g.add(rbox(0.34, 0.07, 0.03, 0.02, goldL, d[0], d[1] + 0.08, d[3] + 0.07));
      g.add(rbox(0.22, 0.07, 0.03, 0.02, cream, d[0] - 0.06, d[1] - 0.08, d[3] + 0.07));
    });
    g.add(cyl(0.024, 0.024, 0.46, cream, 0, 0.78, 0.08, 8));
    g.add(sph(0.1, gold, 0, 1.0, 0.08, 16));
    return g;
  };

  B.other = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    g.add(sph(0.55, body, -0.18, -0.05, 0, 32));
    g.add(sph(0.36, gold, 0.48, 0.22, 0.1, 28));
    g.add(sph(0.28, cream, 0.3, -0.42, 0.35, 24));
    return g;
  };

  /* другие услуги */
  B['rel-bots'] = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), cream = mat(C.cream, .8);
    g.add(rbox(1.0, 1.45, 0.16, 0.12, body, -0.25, 0, 0));
    g.add(rbox(0.82, 1.22, 0.03, 0.08, mat(0x171a22, .6, .2), -0.25, 0, 0.1));
    g.add(rbox(0.58, 0.26, 0.16, 0.12, gold, 0.44, 0.36, 0.1));
    g.add(rbox(0.5, 0.24, 0.16, 0.12, cream, 0.4, -0.08, 0.1));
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
    g.add(rbox(1.6, 1.0, 0.1, 0.1, body, -0.1, 0.12, 0));
    g.add(box(1.6, 0.2, 0.11, gold, -0.1, 0.36, 0));
    g.add(rbox(0.34, 0.12, 0.03, 0.04, cream, -0.5, -0.14, 0.07));
    var coin = cyl(0.42, 0.42, 0.12, gold, 0.62, -0.36, 0.25, 36); coin.rotation.x = Math.PI / 2; g.add(coin);
    var chk = box(0.32, 0.07, 0.03, deep, 0.62, -0.36, 0.33); chk.rotation.z = -0.7; g.add(chk);
    var chk2 = box(0.18, 0.07, 0.03, deep, 0.5, -0.42, 0.33); chk2.rotation.z = 0.7; g.add(chk2);
    return g;
  };

  B['rel-web'] = function () {
    var g = new THREE.Group(), body = mat(C.body), gold = mat(C.gold, .55, .35), goldL = mat(C.goldL, .55, .35), cream = mat(C.cream, .8), dark = mat(0x171a22, .6, .2), deep = mat(C.deep, .7, .1);
    g.add(rbox(1.75, 1.25, 0.12, 0.1, body, 0, 0, 0));
    g.add(rbox(1.55, 0.9, 0.03, 0.06, dark, 0, -0.12, 0.075));
    g.add(box(1.75, 0.2, 0.13, gold, 0, 0.52, 0));
    g.add(sph(0.055, deep, -0.68, 0.52, 0.08, 12)); g.add(sph(0.055, goldL, -0.5, 0.52, 0.08, 12));
    g.add(rbox(0.55, 0.55, 0.04, 0.06, gold, -0.42, -0.12, 0.09));
    g.add(box(0.6, 0.08, 0.03, cream, 0.28, 0.1, 0.09));
    g.add(box(0.45, 0.08, 0.03, cream, 0.2, -0.08, 0.09));
    g.add(box(0.52, 0.08, 0.03, cream, 0.24, -0.26, 0.09));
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
    scene.add(new THREE.HemisphereLight(0xf0e6d2, 0x181a22, 0.95));
    var key = new THREE.DirectionalLight(0xfff1dc, 1.25); key.position.set(3.2, 4.6, 5.6); scene.add(key);
    var fill = new THREE.DirectionalLight(0x9fb0d0, 0.55); fill.position.set(-3.4, 1.8, 3.0); scene.add(fill);
    var rim = new THREE.DirectionalLight(0x8a8fa0, 0.5); rim.position.set(-1.6, 3.4, -4.2); scene.add(rim);
    var pivot = new THREE.Group(); scene.add(pivot);
    var g = B[kind] ? B[kind]() : B.other();
    /* нормализуем: по центру, одинаковый размер, пропорции не искажаем */
    var b3 = new THREE.Box3().setFromObject(g), c3 = b3.getCenter(new THREE.Vector3()), sz = b3.getSize(new THREE.Vector3());
    g.position.sub(c3);
    var k = 1.85 / Math.max(sz.x, sz.y, sz.z, 0.001);
    g.scale.setScalar(k);
    pivot.add(g);
    var item = { canvas: canvas, ctx: canvas.getContext('2d'), scene: scene, cam: cam, pivot: pivot, t: Math.random() * 6, spin: spin == null ? 0.35 : spin, visible: true, hover: false, phase: Math.random() * 6.28 };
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
    it.pivot.rotation.y = Math.sin(it.t * spinSpeed) * 0.55 + (it.hover ? it.t * 0.5 : 0);
    it.pivot.rotation.x = 0.42 + Math.sin(it.t * 0.7 + it.phase) * 0.06;
    it.pivot.position.y = Math.sin(it.t * 1.2 + it.phase) * 0.035 - (it.hover ? 0.05 : 0);
    shared.render(it.scene, it.cam);
    it.ctx.clearRect(0, 0, it.canvas.width, it.canvas.height);
    it.ctx.drawImage(shared.domElement, 0, 0, it.canvas.width, it.canvas.height);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (document.hidden) return;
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
