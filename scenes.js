/* BotCraft 3D-сцены: процедурные объекты в палитре сайта, с поворотом мышью/пальцем. */
(function () {
  'use strict';
  function loadThree(cb) {
    if (window.THREE) return cb();
    if (window.__bc3Pending) { window.__bc3Pending.push(cb); return; }
    window.__bc3Pending = [cb];
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.async = true;
    s.onload = function () { (window.__bc3Pending || []).forEach(function (f) { try { f(); } catch (e) {} }); window.__bc3Pending = null; };
    document.head.appendChild(s);
  }

  var C = { bg: 0x0a0b10, gold: 0xc9a87c, goldL: 0xdfcba3, dark: 0x1b1d25, mid: 0x2a2d38, steel: 0x59606e, cream: 0xe8e2d4, red: 0x9a4a3c, green: 0x5d8a6a };

  function mat(color, rough, metal, emissive) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? .55 : rough, metalness: metal == null ? .3 : metal, emissive: emissive || 0x000000, emissiveIntensity: emissive ? .45 : 0 });
  }
  function box(w, h, d, m) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); }
  function cyl(rt, rb, h, m, seg) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 28), m); }
  function sph(r, m, seg) { return new THREE.Mesh(new THREE.SphereGeometry(r, seg || 24, seg || 18), m); }

  function baseScene(root, opts) {
    opts = opts || {};
    var W = Math.max(240, root.clientWidth || 480), H = Math.max(180, root.clientHeight || 320);
    if (root.tagName === 'CANVAS') { W = Math.max(240, root.parentElement.clientWidth || 480); H = Math.max(180, root.parentElement.clientHeight || 320); }
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    if (root.tagName === 'CANVAS') { var host = root.parentElement; root.style.display = 'none'; host.appendChild(renderer.domElement); renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y;z-index:1'; root = renderer.domElement; } else { root.appendChild(renderer.domElement); }
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(opts.fov || 34, W / H, 0.1, 100);
    cam.position.set(0, 0.4, opts.dist || 6.4);
    scene.add(new THREE.HemisphereLight(0xd8d0c2, 0x121319, 0.75));
    var key = new THREE.DirectionalLight(0xfff0d8, 1.5); key.position.set(3.2, 4.6, 5.2); scene.add(key);
    var pl = new THREE.PointLight(C.gold, 5, 14); pl.position.set(-3.2, 1.4, 2.8); scene.add(pl);
    var rim = new THREE.DirectionalLight(0x8fa4d0, 0.8); rim.position.set(-2.4, 2.6, -4.2); scene.add(rim);
    return { renderer: renderer, scene: scene, cam: cam, W: W, H: H };
  }

  /* ставим объект по центру, задаём масштаб под bbox */
  function fit(group, s) {
    var box3 = new THREE.Box3().setFromObject(group);
    var size = box3.getSize(new THREE.Vector3()), c = box3.getCenter(new THREE.Vector3());
    group.position.sub(c);
    var k = 2.35 / Math.max(size.x, size.y, size.z, 0.001);
    group.scale.setScalar(k * (s || 1));
    return group;
  }

  var builders = {
    /* сервер/материнская плата */
    board: function () {
      var g = new THREE.Group();
      var pcb = mat(0x1a2a2a, .7, .2);
      var pcbTop = box(2.3, 0.09, 1.55, pcb); g.add(pcbTop);
      var gold = mat(C.gold, .35, .8);
      var goldMat2 = mat(C.goldL, .4, .6);
      var chip = mat(0x14151a, .5, .4);
      [0.9, 0.45].forEach(function (sz) { var c = box(sz, 0.12, sz, chip); c.position.set(-0.55, 0.12, 0.2); g.add(c); });
      for (var i = 0; i < 8; i++) { var p = box(0.05, 0.02, 0.55, gold); p.position.set(-0.9 + i * 0.26, 0.06, -0.55); g.add(p); }
      for (var i = 0; i < 4; i++) { var r = cyl(0.09, 0.09, 0.18, chip); r.position.set(0.55 + (i % 2) * 0.26, 0.12, 0.35 - Math.floor(i / 2) * 0.3); g.add(r); }
      var edge = box(2.3, 0.03, 0.22, goldMat2); edge.position.set(0, 0.06, 0.68); g.add(edge);
      return g;
    },
    /* кассовый аппарат */
    till: function () {
      var g = new THREE.Group();
      var bodyM = mat(C.dark, .5, .5), gold = mat(C.gold, .4, .7), cream = mat(C.cream, .8, .05);
      var body = box(1.6, 0.85, 1.3, bodyM); body.position.y = -0.35; g.add(body);
      var fr = box(1.7, 0.1, 1.4, gold); fr.position.y = 0.11; g.add(fr);
      var scr = box(0.95, 0.6, 0.1, cream); scr.position.set(0, 0.42, -0.35); scr.rotation.x = -0.12; g.add(scr);
      var scrF = box(1.0, 0.66, 0.08, bodyM); scrF.position.set(0, 0.42, -0.41); scrF.rotation.x = -0.12; g.add(scrF);
      /* клавиатура */
      var kb = box(1.25, 0.07, 0.55, bodyM); kb.position.set(0, 0.22, 0.22); g.add(kb);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { var k = box(0.15, 0.05, 0.12, cream); k.position.set(-0.42 + i * 0.28, 0.27, 0.08 + j * 0.15); g.add(k); }
      /* купюра */
      var bill = box(0.8, 0.02, 0.36, gold); bill.position.set(0, 0.3, -0.52); g.add(bill);
      return g;
    },
    /* витрина браузера */
    browser: function () {
      var g = new THREE.Group();
      var frame = mat(0x14161c, .5, .5), gold = mat(C.gold, .4, .7), scr = mat(0x232733, .6, .2);
      var outer = box(2.1, 1.35, 0.16, frame); g.add(outer);
      var inner = box(1.86, 1.05, 0.03, scr); inner.position.set(0, -0.09, 0.085); g.add(inner);
      var bar = box(2.1, 0.2, 0.17, gold); bar.position.set(0, 0.58, 0.005); g.add(bar);
      for (var i = 0; i < 3; i++) { var d = sph(0.05, frame, 12); d.position.set(0.75 - i * 0.16, 0.58, 0.1); g.add(d); }
      var lines = [0.85, 0.6, 0.72]; lines.forEach(function (w, i) { var l = box(w, 0.07, 0.02, gold); l.position.set(-0.95 + w / 2, 0.3 - i * 0.22, 0.11); g.add(l); });
      var btn = box(0.5, 0.13, 0.02, gold); btn.position.set(-0.55, -0.36, 0.11); g.add(btn);
      return g;
    },
    /* телефон с ботом */
    phone: function () {
      var g = new THREE.Group();
      var frame = mat(0x111318, .45, .6), gold = mat(C.gold, .4, .7), scr = mat(0x1c2029, .5, .1), cream = mat(C.cream, .8, 0);
      var body = box(0.78, 1.55, 0.12, frame); g.add(body);
      var s = box(0.66, 1.3, 0.02, scr); s.position.z = 0.07; g.add(s);
      for (var i = 0; i < 3; i++) { var b = box(0.46, 0.13, 0.03, gold); b.position.set(i % 2 ? 0.08 : -0.08, 0.38 - i * 0.24, 0.09); g.add(b); }
      var d = cyl(0.07, 0.07, 0.02, gold); d.rotation.x = Math.PI / 2; d.position.set(0, -0.66, 0.08); g.add(d);
      return g;
    },
    /* карта оплаты */
    card: function () {
      var g = new THREE.Group();
      var m = mat(C.dark, .45, .55), gold = mat(C.gold, .35, .8), cream = mat(C.cream, .7, .1);
      var c = box(1.9, 1.2, 0.06, m); g.add(c);
      var stripe = box(1.9, 0.16, 0.07, gold); stripe.position.y = 0.36; g.add(stripe);
      var chip = box(0.28, 0.2, 0.02, gold); chip.position.set(-0.62, 0.05, 0.05); g.add(chip);
      var line = box(0.6, 0.04, 0.02, cream); line.position.set(-0.6, -0.35, 0.05); g.add(line);
      var line2 = box(0.35, 0.04, 0.02, cream); line2.position.set(-0.72, -0.47, 0.05); g.add(line2);
      var c1 = sph(0.14, gold, 16); c1.position.set(0.62, -0.4, 0.06); g.add(c1);
      var c2 = sph(0.14, mat(0x7c5a3a, .4, .7), 16); c2.position.set(0.42, -0.4, 0.06); g.add(c2);
      return g;
    },
    /* облако / нейросеть */
    net: function () {
      var g = new THREE.Group();
      var n = 14, pts = [];
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, r = 0.9, y = Math.sin(i * 1.7) * 0.35;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      var gm = new THREE.LineBasicMaterial({ color: C.gold, transparent: true, opacity: .55 });
      for (var i = 0; i < n; i++) {
        var geo = new THREE.BufferGeometry().setFromPoints([pts[i], pts[(i + 3) % n]]);
        g.add(new THREE.Line(geo, gm));
        var geo2 = new THREE.BufferGeometry().setFromPoints([pts[i], new THREE.Vector3(0, 0, 0)]);
        g.add(new THREE.Line(geo2, gm));
      }
      pts.forEach(function (p, i) { var s = sph(i % 4 === 0 ? 0.13 : 0.075, i % 4 === 0 ? mat(C.goldL, .3, .8) : mat(C.cream, .5, .3), 14); s.position.copy(p); g.add(s); });
      var core = sph(0.24, mat(C.gold, .35, .75), 20); g.add(core);
      return g;
    },
    /* коробка/посылка */
    parcel: function () {
      var g = new THREE.Group();
      var m = mat(0x3a2f24, .8, .05), gold = mat(C.gold, .5, .4);
      var b = box(1.2, 1.05, 1.2, m); g.add(b);
      var t = box(1.24, 0.12, 0.3, gold); t.position.y = 0.5; g.add(t);
      var t2 = box(0.3, 0.12, 1.24, gold); t2.position.y = 0.5; g.add(t2);
      return g;
    },
    /* здание */
    tower: function () {
      var g = new THREE.Group();
      var m = mat(C.dark, .6, .35), gold = mat(C.gold, .4, .7), glass = mat(0x2c3445, .3, .5);
      var b = box(1.2, 2.0, 1.0, m); b.position.y = 0; g.add(b);
      for (var i = 0; i < 5; i++) { var w = box(1.22, 0.14, 0.8, glass); w.position.y = -0.72 + i * 0.36; g.add(w); }
      var top = box(0.8, 0.12, 0.7, gold); top.position.y = 1.06; g.add(top);
      return g;
    },
    /* книга/школа */
    book: function () {
      var g = new THREE.Group();
      var m = mat(0x2a2f3a, .7, .2), gold = mat(C.gold, .4, .7), cream = mat(C.cream, .8, 0);
      var b = box(1.2, 1.5, 0.3, m); g.add(b);
      var p = box(1.1, 1.4, 0.26, cream); p.position.z = 0.03; g.add(p);
      var s = box(0.9, 0.1, 0.02, gold); s.position.set(0, 0.5, 0.17); g.add(s);
      return g;
    },
    /* грузовик */
    truck: function () {
      var g = new THREE.Group();
      var m = mat(C.dark, .5, .5), gold = mat(C.gold, .4, .7), blk = mat(0x0d0e13, .7, .1);
      var cab = box(0.9, 0.8, 1.0, m); cab.position.set(-0.75, 0.0, 0); g.add(cab);
      var cargo = box(1.3, 1.1, 1.1, gold); cargo.position.set(0.45, 0.05, 0); g.add(cargo);
      [[-0.75, 0.5], [0.2, 0.5], [0.8, 0.5], [-0.75, -0.5], [0.2, -0.5], [0.8, -0.5]].forEach(function (p) { var w = cyl(0.24, 0.24, 0.16, blk, 18); w.rotation.x = Math.PI / 2; w.position.set(p[0], -0.55, p[1]); g.add(w); });
      return g;
    },
    /* рука-перчатка (метафора) */
    hand: function () {
      var g = new THREE.Group();
      var cream = mat(C.cream, .75, .05), blk = mat(0x111318, .5, .3);
      var palm = sph(0.42, cream, 20); palm.scale.set(1, 1.1, 0.55); g.add(palm);
      [[-0.28, 0.52, 0.28], [0, 0.64, 0], [0.28, 0.52, -0.28]].forEach(function (p) {
        var f = cyl(0.1, 0.11, 0.62, cream, 12); f.position.set(p[0], p[1], 0); f.rotation.z = -p[2]; g.add(f);
        var tip = sph(0.1, cream, 12); tip.position.set(p[0] + p[2] * 0.5, p[1] + 0.31, 0); g.add(tip);
      });
      var th = cyl(0.1, 0.11, 0.45, cream, 12); th.position.set(-0.46, 0.12, 0); th.rotation.z = 0.9; g.add(th);
      var cuff = cyl(0.34, 0.4, 0.3, blk, 18); cuff.position.y = -0.4; g.add(cuff);
      return g;
    }
  };


  builders.clock = function () {
    var g = new THREE.Group();
    var m = mat(C.dark, .5, .5), gold = mat(C.gold, .35, .8), cream = mat(C.cream, .8, .05);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 18, 48), gold); g.add(ring);
    var dial = cyl(0.82, 0.82, 0.08, cream, 36); dial.rotation.x = Math.PI / 2; g.add(dial);
    var h1 = box(0.07, 0.55, 0.03, m); h1.position.set(0, 0.2, 0.07); g.add(h1);
    var h2 = box(0.05, 0.4, 0.03, m); h2.position.set(0.16, 0.05, 0.07); h2.rotation.z = -1.0; g.add(h2);
    var pin = sph(0.08, gold, 14); pin.position.z = 0.09; g.add(pin);
    return g;
  };
  builders.people = function () {
    var g = new THREE.Group();
    var cream = mat(C.cream, .7, .1), gold = mat(C.gold, .4, .7), dk = mat(C.dark, .6, .4);
    [[-0.55, 0], [0, 0.15], [0.55, 0]].forEach(function (p, i) {
      var h = sph(0.2, cream, 18); h.position.set(p[0], 0.62 + p[1], 0); g.add(h);
      var b = cyl(0.22, 0.3, 0.7, i === 1 ? gold : dk, 18); b.position.set(p[0], 0.05 + p[1], 0); g.add(b);
      var sh = sph(0.12, i === 1 ? gold : dk, 12); sh.position.set(p[0] - 0.16, -0.35 + p[1], 0.1); g.add(sh);
      var sh2 = sh.clone(); sh2.position.x = p[0] + 0.16; g.add(sh2);
    });
    return g;
  };
  builders.key = function () {
    var g = new THREE.Group();
    var gold = mat(C.gold, .35, .85), dk = mat(C.dark, .5, .5);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 16, 36), gold); ring.position.set(-0.55, 0.25, 0); ring.rotation.y = 0.5; g.add(ring);
    var rod = box(1.25, 0.12, 0.1, gold); rod.rotation.z = -0.45; g.add(rod);
    var t1 = box(0.2, 0.26, 0.1, gold); t1.position.set(0.62, -0.22, 0); g.add(t1);
    var t2 = box(0.2, 0.18, 0.1, gold); t2.position.set(0.42, -0.1, 0); g.add(t2);
    return g;
  };
  builders.eye = function () {
    var g = new THREE.Group();
    var wm = mat(C.cream, .6, .1), dk = mat(0x111318, .4, .3), gold = mat(C.gold, .35, .8);
    var lidT = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2), wm); lidT.scale.set(1.25, 0.82, 0.8); g.add(lidT);
    var lidB = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wm); lidB.scale.set(1.25, 0.82, 0.8); g.add(lidB);
    var iris = sph(0.26, gold, 20); iris.position.z = 0.3; g.add(iris);
    var pupil = sph(0.14, dk, 16); pupil.position.z = 0.46; g.add(pupil);
    return g;
  };

  function mount(root) {
    if (root.__bc3) return;
    var kind = root.getAttribute('data-scene') || 'board';
    var build = builders[kind] || builders.board;
    var ctx = baseScene(root, { dist: parseFloat(root.getAttribute('data-dist') || '5.4') });
    var group = build();
    fit(group, parseFloat(root.getAttribute('data-scale') || '1'));
    var pivot = new THREE.Group(); pivot.add(group); ctx.scene.add(pivot);
    root.__bc3 = { ctx: ctx, pivot: pivot, group: group, t: Math.random() * 5, userX: 0, userY: 0, baseX: (kind === 'board' ? -0.85 : 0) };
    /* покрутить мышью или пальцем */
    var drag = null;
    root.style.touchAction = 'pan-y';
    root.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, uy: root.__bc3.userY, ux: root.__bc3.userX, id: e.pointerId }; try { root.setPointerCapture(e.pointerId); } catch (err) {} });
    root.addEventListener('pointermove', function (e) { if (!drag || drag.id !== e.pointerId) return; root.__bc3.userY = drag.uy + (e.clientX - drag.x) * 0.012; root.__bc3.userX = Math.max(-0.7, Math.min(0.7, drag.ux + (e.clientY - drag.y) * 0.008)); });
    root.addEventListener('pointerup', function () { drag = null; });
    root.addEventListener('pointercancel', function () { drag = null; });
    ctx.renderer.render(ctx.scene, ctx.cam);
    if (window.ResizeObserver) { new ResizeObserver(function(){ var w = root.clientWidth || 480, h = root.clientHeight || 320; ctx.renderer.setSize(w, h, false); ctx.cam.aspect = w / h; ctx.cam.updateProjectionMatrix(); }).observe(root); } else { window.addEventListener('resize', function(){ var w = root.clientWidth || 480, h = root.clientHeight || 320; ctx.renderer.setSize(w, h, false); ctx.cam.aspect = w / h; ctx.cam.updateProjectionMatrix(); }); }
  }

  function start() {
    var roots = [].slice.call(document.querySelectorAll('[data-scene]'));
    if (!roots.length) return;
    loadThree(function () {
      roots.forEach(function (r) { try { mount(r); } catch (e) {} });
      var t0 = performance.now();
      function loop(now) {
        requestAnimationFrame(loop);
        var t = (now - t0) / 1000;
        roots.forEach(function (r) {
          var st = r.__bc3; if (!st) return;
          st.t += 0.016;
          /* лёгкое покачивание и вращение, пока не крутят вручную */
          st.pivot.rotation.y = Math.sin(st.t * 0.5) * 0.45 + (st.userY || 0);
          st.pivot.rotation.x = (st.baseX || 0) + Math.sin(st.t * 0.37) * 0.12 + (st.userX || 0);
          st.pivot.position.y = Math.sin(st.t * 0.8) * 0.06;
          st.ctx.renderer.render(st.ctx.scene, st.ctx.cam);
        });
      }
      requestAnimationFrame(loop);
    });
  }
  window.BC_SCENES = { builders: builders, mount: mount, start: start };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

