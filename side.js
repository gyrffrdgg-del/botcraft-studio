/* BotCraft Studio — «Геометрик»: 3D-помощник в правом нижнем углу.
   Тело — настоящий three.js TorusKnotGeometry (2,3) в повороте логотипа: видно объём, вращается за курсором,
   приседает на каждом шаге, шляпа-цилиндр живёт отдельно (наклон, подскок, падение от взгляда).
   Лицо и рука-перчатка — 2D SVG. Говорит по делу и строго в ответ на действие, без повторов. */
(function () {
  'use strict';
  if (window.__bcGeoLoaded) return;
  window.__bcGeoLoaded = true;

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var css = [
    '#bcSide{position:fixed;right:0;bottom:14px;z-index:9400;width:124px;height:168px;pointer-events:none;',
    '  transform:translateX(124%);opacity:0;transition:transform .6s cubic-bezier(.22,1,.36,1),opacity .4s ease;',
    '  font-family:Inter,system-ui,sans-serif;-webkit-user-select:none;user-select:none}',
    '#bcSide.show{transform:translateX(14%);opacity:1}',
    '#bcSide .bs-stage{position:absolute;inset:0;pointer-events:auto;cursor:pointer;border:0;background:none;padding:0;display:block}',
    '#bcSide canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none}',
    '#bcSide svg{position:absolute;display:block;pointer-events:none}',
    '#bcSide .bs-face{left:36px;top:56px;width:52px;height:45px;will-change:transform}',
    '#bcSide .bs-hat{left:33px;top:6px;width:46px;height:50px;transform-origin:50% 92%;will-change:transform}',
    '#bcSide .bs-arm{left:0;top:0;width:100%;height:100%;z-index:5}',
    '#bcSide .bs-bubble{position:absolute;right:116px;bottom:70px;width:max-content;max-width:196px;pointer-events:none;',
    '  opacity:0;transform:translateY(6px) scale(.94);transform-origin:100% 100%;transition:opacity .22s ease,transform .22s cubic-bezier(.2,.9,.3,1.3);',
    '  background:#f6ead0;color:#2a190d;border:2.5px solid #23160c;border-radius:12px;padding:7px 10px;font:600 11.5px/1.32 "Playfair Display",Georgia,serif;',
    '  box-shadow:0 0 0 2px #c9a87c inset, 0 8px 20px rgba(0,0,0,.55);text-align:left}',
    '#bcSide .bs-bubble.on{opacity:1;transform:none}',
    '#bcSide .bs-bubble::after{content:"";position:absolute;right:-7px;bottom:10px;width:9px;height:9px;background:#f6ead0;border-right:2.5px solid #23160c;border-bottom:2.5px solid #23160c;transform:rotate(-45deg)}',
    '@media(min-width:900px) and (max-width:1366px){#bcSide{width:112px;height:152px;bottom:18px}#bcSide.show{transform:translateX(10%)}#bcSide .bs-face{left:32px;top:50px;width:47px;height:41px}#bcSide .bs-hat{left:29px;top:5px;width:42px;height:46px}}',
    '@media(max-width:899px){#bcSide{right:0;bottom:6px;width:106px;height:144px}#bcSide.show{transform:translateX(16%)}#bcSide .bs-face{left:30px;top:48px;width:45px;height:39px}#bcSide .bs-hat{left:28px;top:4px;width:40px;height:44px}#bcSide .bs-bubble{right:100px;bottom:60px;max-width:172px;font-size:11px;padding:6px 9px}}',
    '@media(max-width:480px){#bcSide{width:98px;height:134px;bottom:4px}#bcSide.show{transform:translateX(18%)}#bcSide .bs-face{left:28px;top:44px;width:42px;height:36px}#bcSide .bs-hat{left:26px;top:3px;width:37px;height:41px}#bcSide .bs-bubble{right:92px;bottom:54px;max-width:160px}}',
    'html.has-sc #bcSide{bottom:84px}',
    '@media(max-width:899px){html.has-sc #bcSide{bottom:74px}}',
    '@media print{#bcSide{display:none}}',
    '@media(prefers-reduced-motion:reduce){#bcSide{transition:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var root = document.createElement('div');
  root.id = 'bcSide';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="bs-bubble" role="status"></div>' +
    '<button class="bs-stage" type="button" aria-label="Геометрик" tabindex="-1">' +
      '<canvas class="bs-canvas" width="248" height="336"></canvas>' +
      '<svg class="bs-face" viewBox="0 0 220 190" aria-hidden="true">' +
        '<ellipse cx="82" cy="98" rx="30" ry="39" fill="#f6f0e4" stroke="#18130e" stroke-width="7"/>' +
        '<ellipse cx="138" cy="98" rx="30" ry="39" fill="#f6f0e4" stroke="#18130e" stroke-width="7"/>' +
        '<ellipse class="bs-pup" cx="88" cy="106" rx="14" ry="19" fill="#18130e"/>' +
        '<ellipse class="bs-pup" cx="144" cy="106" rx="14" ry="19" fill="#18130e"/>' +
        '<circle cx="93" cy="97" r="4.6" fill="#fff"/><circle cx="149" cy="97" r="4.6" fill="#fff"/>' +
        '<g class="bs-brows"><path d="M40 62 C52 48 76 46 92 56" fill="none" stroke="#18130e" stroke-width="9" stroke-linecap="round"/><path d="M128 56 C144 46 168 48 180 62" fill="none" stroke="#18130e" stroke-width="9" stroke-linecap="round"/></g>' +
        '<path d="M118 102 C126 110 126 120 116 125" fill="none" stroke="#18130e" stroke-width="7" stroke-linecap="round"/>' +
        '<g class="bs-mouth-closed"><path d="M76 142 C92 164 128 164 144 142" fill="none" stroke="#18130e" stroke-width="8" stroke-linecap="round"/></g>' +
        '<g class="bs-mouth-open" opacity="0"><path d="M78 136 C96 176 132 176 150 136 C130 148 100 148 78 136 Z" fill="#5a1d12" stroke="#18130e" stroke-width="7" stroke-linejoin="round"/><path d="M86 139 C100 148 130 148 142 139 L138 129 C124 137 106 137 92 129 Z" fill="#f8f2e4" stroke="#18130e" stroke-width="5" stroke-linejoin="round"/></g>' +
        '<path d="M88 134 C72 122 50 122 36 134 C52 130 70 136 84 144" fill="#18130e"/>' +
        '<path d="M132 134 C148 122 170 122 184 134 C168 130 150 136 136 144" fill="#18130e"/>' +
      '</svg>' +
      '<svg class="bs-hat" viewBox="0 0 180 190" aria-hidden="true">' +
        '<ellipse cx="90" cy="150" rx="74" ry="18" fill="#0b0c11" stroke="#14110d" stroke-width="6"/>' +
        '<path d="M46 54 C46 40 66 34 90 34 C114 34 134 40 134 54 L138 148 L42 148 Z" fill="#15161d" stroke="#14110d" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M42 124 L138 124 L138 150 L42 150 Z" fill="#d9b47c" stroke="#14110d" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M56 58 L64 132" stroke="rgba(255,255,255,.10)" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '</svg>' +
      '<svg class="bs-arm" viewBox="0 0 124 168" aria-hidden="true">' +
        '<path class="bs-arm-line" d="" fill="none" stroke="#14151b" stroke-width="5.5" stroke-linecap="round"/>' +
        '<g class="bs-glove">' +
          '<path d="M-10 9 L10 9 L13 22 C13 25 11 26 9 26 L-9 26 C-11 26 -13 25 -13 22 Z" fill="#efe6d2" stroke="#18130e" stroke-width="3.2" stroke-linejoin="round"/>' +
          '<path d="M-8 -6 L-10 -22 M1 -8 L1 -27 M10 -5 L13 -19 M-13 0 L-22 -8" fill="none" stroke="#18130e" stroke-width="9" stroke-linecap="round"/>' +
          '<path d="M-8 -6 L-10 -22 M1 -8 L1 -27 M10 -5 L13 -19 M-13 0 L-22 -8" fill="none" stroke="#f7f2e6" stroke-width="4.4" stroke-linecap="round"/>' +
          '<ellipse cx="0" cy="-1" rx="14" ry="13" fill="#f7f2e6" stroke="#18130e" stroke-width="3.2"/>' +
          '<ellipse cx="0" cy="-2.5" rx="12" ry="11" fill="#f7f2e6"/>' +
        '</g>' +
      '</svg>' +
    '</button>';
  document.body.appendChild(root);
  if (document.getElementById('scroll-circle')) document.documentElement.classList.add('has-sc');

  var btn = root.querySelector('.bs-stage'), bubble = root.querySelector('.bs-bubble');
  var arm = root.querySelector('.bs-arm-line'), glove = root.querySelector('.bs-glove');
  var hat = root.querySelector('.bs-hat'), face = root.querySelector('.bs-face');
  var pup = root.querySelectorAll('.bs-pup'), brows = root.querySelector('.bs-brows');
  var mouthC = root.querySelector('.bs-mouth-closed'), mouthO = root.querySelector('.bs-mouth-open');

  /* ---------- фразы: свой пул под каждое событие, ничего не повторяется, пока не кончится пул ---------- */
  var POOLS = {
    greet: [
      'Геометрик. Сижу в углу, смотрю, как вы работаете. Нажмёте — скажу, если увижу что-то важное.',
      'Я Геометрик. Не помощник, не бот — просто узел с мнением. Мнение бесплатное.'
    ],
    peek: [
      'Листаем. Я запоминаю.',
      'Продолжайте. Я тут, на всякий случай.',
      'Иногда лучший совет — вовремя промолчать. Пользуюсь.',
      'Узел на месте. Страница на месте. Порядок.',
      'Люблю сайты, где нет слова «уникальное предложение». У вас нет. Ценю.',
      'Снег внизу — не баг. Я проверял.'
    ],
    hero: [
      'Первый экран: слоган и кнопка. Без «мы молодая динамично развивающаяся». Уже хорошо.',
      'Экран как рукопожатие: коротко, по делу, без лишних слов.',
      'Одна кнопка — она же главная. Я бы на вашем месте начал с неё.'
    ],
    work: [
      'Три направления — это не меню. Это инструменты. Начинать всё равно с того, что болит.',
      'Боты, сайты, CRM. Слова красивые. Польза — когда что-то перестаёт теряться.',
      'Список услуг — это то, что мы умеем. Что нужно именно вам — вопрос разговора.'
    ],
    bots: [
      'Бот — это не замена человеку. Это делегирование: ответ за секунду вместо «перезвоним в течение дня».',
      'Если вы сами и менеджер, и бухгалтер, и курьер — это не бизнес, а самозанятость с красивой вывеской.',
      'Делегируйте рутину боту. Решения, сложные клиенты и рост остаются вам.',
      'Хороший бот отвечает так, чтобы человек не заметил, что это бот. Плохой — как автоответчик.'
    ],
    sites: [
      'Сайт — это сотрудник, который работает круглосуточно. Вопрос только, чему вы его научили.',
      'Без сайта вас просто нет. Сначала клиент читает, потом пишет. Или уходит к тем, у кого сайт есть.',
      'Сайт — это и визитка, и инструмент: находят, сравнивают, оставляют заявку. Без вашего участия.',
      'Сайт без одной понятной кнопки — это тест на терпение посетителя. Обычно не сдают.'
    ],
    crm: [
      'CRM удерживает клиента у вас. Менеджер приходит и уходит, а клиент остаётся в системе.',
      'Если клиент знает только менеджера, а не бизнес — однажды менеджер заберёт его с собой.',
      'Без CRM в современном бизнесе — никак. Всё держится на одном человеке? Это самозанятость.',
      'CRM — это когда не «спроси у Маши», а «открой и посмотри».',
      'Когда заявки, деньги и клиенты — в одном окне, дышать становится легче. Проверено.',
      'Порядок в CRM — скучно. Зато в конце месяца не приходится ничего вспоминать.'
    ],
    process: [
      'Четыре шага: заявка, разбор, прототип, запуск. Скучно? Зато без сюрпризов.',
      'Хороший процесс — как хороший рецепт. Ничего лишнего, результат предсказуем.',
      'Сначала разбираемся, потом делаем. Не наоборот. Именно так и должно быть.'
    ],
    calc: [
      'Рентген — быстрый способ увидеть, где узкое место. Три шага, без воды.',
      'Отметьте честно, что происходит. Это не экзамен, тут не ставят оценок.',
      'Сфера — потом боли — потом план. Проще, чем кажется.'
    ],
    calcStep: [
      'Так, отметил. Что дальше?',
      'Понял. Продолжайте, я запоминаю.',
      'Уже интереснее.',
      'Хорошо. Диагноз складывается.',
      'Ещё чуть-чуть — и будет картина.'
    ],
    calcDone: [
      'Диагноз готов. Смотрите, с чего начать.',
      'Вот это уже план, а не список желаний.',
      'Порядок важнее объёма. Это оно и есть.'
    ],
    pay: [
      'Оплата — это тоже делегирование. Кассир, сверка выписки, «а деньги дошли?» — всё это снимается с вас.',
      'Деньги приходят сами: платёжная система принимает оплату, шлёт чек и уведомляет вас.',
      'Доход только с маркетплейса — это чужая комната с чужими правилами. Свой сайт с оплатой — ваша.',
      'Селлерам, которые потеряли доход с Wildberries, хорошо заходит связка «свой сайт + оплата + СДЭК».'
    ],
    faq: [
      'Отвечать на вопросы — полезно. Хуже, когда догадываются.',
      'Хороший вопрос. Здесь ответ есть, я видел.',
      'Спрашивать — не стыдно. Стыдно не спросить и сделать не то.'
    ],
    brief: [
      'Это не калькулятор и не тест. Просто собираем суть, чтобы разговор начался с дела.',
      'Отмечайте честно. За неправильный ответ тут не ругают.',
      'Сфера, боли, детали — и у нас готовый бриф для разбора.'
    ],
    not: [
      'Всё держится на вас одном? Значит, это самозанятость. Бизнес начинается там, где есть система.',
      'Клиенты — единственное, что нельзя купить со скидкой. Держите их в своей системе, а не в чужом телефоне.',
      'Без сайта бизнеса просто нет. Визитка или инструмент — решать вам, но он нужен.'
    ],
    lead: [
      'Дошли до контактов. Пара полей — и разговор по делу.',
      'Форма короткая. Как разговор с человеком, который уважает ваше время.',
      'Опишите задачу как есть. Красиво писать не обязательно.'
    ],
    form: [
      'Пишите как удобно. Мы поймём.',
      'Пара строк — достаточно. Остальное спросим.',
      'Имя, контакт, задача. Всё, что нужно.',
      'Не торопитесь, я подожду.'
    ],
    thanks: [
      'Заявка ушла. Я видел. Теперь мяч на нашей стороне.',
      'Всё. Осталось дождаться ответа.',
      'Хороший ход. Я бы сделал так же.'
    ],
    bottom: [
      'Низ страницы. Дальше — только к началу.',
      'Дочитали. Уважаю.',
      'Тут всё. Можно возвращаться или оставить пару слов.'
    ]
  };
  var used = {};
  function pick(pool, noFilter) {
    if (!pool || !pool.length) return '';
    var fresh = pool.filter(function (x) { return !used[x]; });
    var src = fresh.length ? fresh : pool;
    var s = src[Math.floor(Math.random() * src.length)];
    used[s] = 1;
    return s;
  }

  var typingId = null, hideId = null, speaking = false, armWave = 0, lastKey = '', lastAt = 0;
  function show(ms) {
    root.classList.add('show');
    if (hideId) clearTimeout(hideId);
    if (ms) hideId = setTimeout(hide, ms);
  }
  function hide() {
    root.classList.remove('show');
    bubble.classList.remove('on');
    if (hideId) clearTimeout(hideId);
  }
  function speak(text, ms) {
    if (!text) return;
    clearInterval(typingId);
    bubble.textContent = '';
    bubble.classList.add('on');
    speaking = true;
    armWave = 1.5;
    var i = 0;
    typingId = setInterval(function () {
      bubble.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(typingId); speaking = false; }
    }, 24);
    show(ms || 6200);
  }
  function react(key, opts) {
    opts = opts || {};
    var pool = POOLS[key]; if (!pool) return;
    var now = Date.now();
    if (!opts.force && now - lastAt < 5200) return;
    if (lastKey === key && now - lastAt < 20000) return;
    lastKey = key; lastAt = now;
    speak(pick(pool));
  }

  /* ---------- 3D: TorusKnotGeometry (2,3) в повороте логотипа ---------- */
  var gl = { body: null, hatT: 0, hatV: 0, dip: 0, hop: 0, hopV: 0, lookX: 0, lookY: 0, tx: 0, ty: 0, t: 0 };
  function loadThree(cb) {
    if (window.THREE) return cb();
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.async = true; s.onload = cb; s.onerror = function () {};
    document.head.appendChild(s);
  }
  function initGL() {
    if (!window.THREE) return;
    var canvas = root.querySelector('.bs-canvas');
    var W = 248, H = 336;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
    cam.position.set(0, 0.25, 8.2); cam.lookAt(0, 0.15, 0);
    scene.add(new THREE.HemisphereLight(0x9a9aa0, 0x0a0a0f, 0.7));
    var key = new THREE.DirectionalLight(0xf2e8d6, 1.35); key.position.set(3.2, 2.6, 5.6); scene.add(key);
    var rim = new THREE.DirectionalLight(0x8fa4d0, 0.75); rim.position.set(-2.8, 2.8, -4.6); scene.add(rim);
    var warm = new THREE.PointLight(0xffb060, 2.4, 4, 2); warm.position.set(-0.1, -0.1, 1.3); scene.add(warm);

    var mat = new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: 1.0, metalness: 0.0, flatShading: false });
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uGlow = { value: new THREE.Color(0xe8a45a) };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;\nuniform vec3 uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  float gd = length(vLP);\n  float gf = smoothstep(1.12, 0.72, gd);\n  gf = gf * gf * gf;\n  totalEmissiveRadiance += uGlow * gf * 0.55;');
    };
    mat.customProgramCacheKey = function () { return 'bc-geo-matte'; };

    var pivot = new THREE.Group(); scene.add(pivot);
    var knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.30, 160, 28, 2, 3), mat);
    knot.rotation.set(35 * Math.PI / 180, 23 * Math.PI / 180, 12 * Math.PI / 180);
    pivot.add(knot);
    gl.scene = scene; gl.cam = cam; gl.renderer = renderer; gl.pivot = pivot; gl.knot = knot;

    /* тень-подставка */
    var sh = new THREE.Mesh(new THREE.CircleGeometry(0.72, 28), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -1.42; scene.add(sh); gl.shadow = sh;

    var last = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      gl.t += dt;
      if (reduced) { renderer.render(scene, cam); return; }

      /* приседание: каждые 0.62 с корпус садится, как в Cuphead */
      var p = (gl.t % 0.62) / 0.62;
      var dipStep = Math.pow(Math.abs(Math.sin(p * Math.PI)), 0.72);
      var base = 0.36 + 0.2 * Math.sin(gl.t * 1.8);
      var dip = Math.min(1.2, base + dipStep * 0.72);
      gl.dip = dip;

      /* подпрыгивание */
      if (gl.hopV > 0.001 || gl.hop > 0.001) { gl.hopV -= dt * 12; gl.hop += gl.hopV * dt; if (gl.hop < 0) { gl.hop = 0; gl.hopV = 0; } }

      pivot.position.y = -dip * 0.13 + gl.hop * 0.34 + 0.15;
      pivot.scale.set(1 + dip * 0.05, 1 - dip * 0.07, 1 + dip * 0.05);
      pivot.rotation.z = Math.sin(gl.t * 1.2) * 0.06 + dip * 0.04;
      pivot.rotation.x = gl.lookY * 0.18 + dip * 0.05;
      pivot.rotation.y = gl.lookX * 0.42 + Math.sin(gl.t * 0.8) * 0.05;

      /* шляпа-цилиндр едет по верху: наклоняется с задержкой и подскакивает при подпрыгивании */
      if (gl.shadow) { var sc = Math.max(0.5, 1 - gl.hop * 0.3); gl.shadow.scale.set(sc, sc, 1); gl.shadow.material.opacity = 0.4 - Math.min(0.2, gl.hop * 0.1); }

      renderer.render(scene, cam);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 2D-лицо и рука следуют за 3D ---------- */
  function tick2D() {
    requestAnimationFrame(tick2D);
    var t = gl.t;
    if (!gl.inited) { gl.inited = true; }
    var bob = Math.sin(t * 1.9) * 1.2;
    /* приседание корпуса отражается на лице и шляпе */
    var dipPx = (gl.dip || 0) * 10;
    var hopPx = (gl.hop || 0) * 26;
    if (face) face.style.transform = 'translateY(' + (bob + dipPx - hopPx).toFixed(1) + 'px) scale(' + (1 - (gl.dip || 0) * 0.035).toFixed(3) + ')';
    if (hat) {
      /* шляпа: приседает вместе с корпусом, отстаёт на шаге, наклоняется к курсору */
      var hrot = -8 + Math.sin(t * 1.8 - 0.7) * 9 + (gl.lookX || 0) * 10 + (gl.dip || 0) * 6;
      var hy = (gl.dip || 0) * 12 - hopPx + Math.sin(t * 1.9 - 0.5) * 1.6;
      hat.style.transform = 'translateY(' + hy.toFixed(1) + 'px) rotate(' + hrot.toFixed(1) + 'deg)';
    }
    /* глаза: зрачки за курсором */
    var ex = (gl.lookX || 0) * 7, ey = (gl.lookY || 0) * 5;
    for (var i = 0; i < pup.length; i++) pup[i].setAttribute('transform', 'translate(' + ex.toFixed(1) + ' ' + ey.toFixed(1) + ')');
    if (brows) brows.setAttribute('transform', 'translate(0 ' + (-(gl.dip || 0) * 3 - (gl.hop || 0) * 8).toFixed(1) + ')');
    /* моргание */
    gl.blinkT = (gl.blinkT || 0) + 0.016;
    var bl = 1;
    if (gl.blinkT > 3.4) { var b2 = gl.blinkT - 3.4; bl = 1 - Math.sin(Math.min(1, b2 / 0.16) * Math.PI) * 0.9; if (b2 > 0.16) gl.blinkT = 0; }
    if (face) face.style.transform += ' scaleY(' + (1 - (1 - bl) * 0.12).toFixed(3) + ')';
    /* рот: открыт, пока говорит */
    if (mouthO) mouthO.setAttribute('opacity', speaking ? '1' : '0');
    if (mouthC) mouthC.setAttribute('opacity', speaking ? '0' : '1');

    /* рука-перчатка: машет при речи, иначе у борта */
    var sx = 92, sy = 104;
    if (armWave > 0) armWave -= 0.016;
    var moving = armWave > 0;
    var tx = moving ? 110 + Math.sin(t * 15) * 6 : 110;
    var ty = moving ? 44 + Math.sin(t * 15 + 0.6) * 5 : 118;
    gl.armT = (gl.armT || 0) + (1 - (gl.armT || 0)) * 0.14;
    var hx = sx + (tx - sx) * gl.armT, hy = sy + (ty - sy) * gl.armT;
    var cx = (sx + hx) / 2 + 16 * gl.armT, cy = (sy + hy) / 2 - 12 * gl.armT;
    arm.setAttribute('d', 'M' + sx + ' ' + sy + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + hx.toFixed(1) + ' ' + hy.toFixed(1));
    var ang = Math.atan2(hy - cy, hx - cx) * 180 / Math.PI - 90;
    glove.setAttribute('transform', 'translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
  }

  /* ---------- взгляд и клик ---------- */
  document.addEventListener('pointermove', function (e) {
    gl.tx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
    gl.ty = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
  }, { passive: true });
  function lerpLook() { gl.lookX += (gl.tx - gl.lookX) * 0.06; gl.lookY += (gl.ty - gl.lookY) * 0.06; }
  setInterval(lerpLook, 30);

  btn.addEventListener('click', function () {
    gl.hopV = 2.6; gl.hop = Math.max(gl.hop, 0.01);
    react('greet', { force: true });
  });

  /* ---------- триггеры: привязка реплик к тому, что человек реально делает ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var a = t.closest('[data-act]');
    if (a) { react(a.getAttribute('data-act'), { force: true }); return; }
    if (t.closest('#constructor') || t.closest('.dx')) {
      if (t.closest('.dx-op')) { react('calcStep', { force: true }); return; }
      if (t.closest('#dxNext')) { react('calcStep', { force: true }); return; }
      if (t.closest('#dxLead') || t.closest('#dxLead2')) { react('calcDone', { force: true }); return; }
      if (t.closest('#dxAgain')) { react('calc', { force: true }); return; }
    }
    if (t.closest('#faq') || t.closest('summary')) { react('faq'); return; }
    if (t.closest('.whystory, .dlg, .paywhy, .webwhy')) {
      var host = t.closest('.whystory') ? 'crm' : t.closest('.dlg') ? 'bots' : t.closest('.paywhy') ? 'pay' : 'sites';
      react(host, { force: true }); return;
    }
    if (t.closest('.bc-related-card, .bc-related')) { react('work', { force: true }); return; }
    if (t.closest('#brief-root')) { react('brief'); return; }
    if (t.closest('a[href*="#lead"], a[href*="thank-you"]')) { react('lead'); return; }
    if (t.closest('a[href="#work"]')) { react('work'); return; }
    if (t.closest('.service-grid .tilt-card')) {
      var card = t.closest('.tilt-card');
      var href = card.querySelector('a') ? (card.querySelector('a').getAttribute('href') || '') : '';
      if (/service-bots/.test(href)) react('bots'); else if (/service-web/.test(href)) react('sites'); else if (/service-crm/.test(href)) react('crm'); else react('work');
      return;
    }
    if (t.closest('#scroll-circle, #back-to-top')) { react('bottom'); }
  }, true);

  /* ввод в поля: не чаще раза в 12 секунд и только в «текстовые» поля, а не на выбор чекбоксов */
  var formAt = 0;
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (!t.closest('form[data-lead-form], #leadForm')) return;
    if (t.type === 'checkbox' || t.name === 'company') return;
    var now = Date.now();
    if (now - formAt < 12000) return;
    formAt = now;
    react('form', { force: true });
  }, true);

  /* скролл: реагируем на каждую новую секцию, но не чаще раза в ~7 с; на страницах услуг — тоже */
  var seen = {}, lastSec = 0, secTimer = null;
  function initObserver() {
    if (!('IntersectionObserver' in window)) return;
    var map = { hero: 'hero', work: 'work', process: 'process', constructor: 'calc', brief: 'brief', faq: 'faq', lead: 'lead' };
    var extra = ['.whystory', '.dlg', '.paywhy', '.webwhy', '.svc-cover', '.bc-bot-demo', '.bc-related'];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id || en.target.getAttribute('data-geo-sec') || '';
        var key = map[id];
        if (!key && en.target.matches) {
          if (en.target.matches('.whystory')) key = 'crm';
          else if (en.target.matches('.dlg') || en.target.matches('.bc-bot-demo')) key = 'bots';
          else if (en.target.matches('.paywhy')) key = 'pay';
          else if (en.target.matches('.webwhy') || en.target.matches('.svc-cover')) key = 'sites';
          else if (en.target.matches('.bc-related')) key = 'work';
          else if (en.target.matches('.svc-cover')) key = 'sites';
          else if (en.target.matches('.service-hero')) key = /service-bots/.test(location.pathname) ? 'bots' : /service-web/.test(location.pathname) ? 'sites' : /service-crm/.test(location.pathname) ? 'crm' : /service-payments/.test(location.pathname) ? 'pay' : 'work';
        }
        /* страницы услуг: если секция не распознана — берём тему страницы */
        if (!key) {
          var path = location.pathname || '';
          if (/service-bots/.test(path)) key = 'bots';
          else if (/service-web/.test(path)) key = 'sites';
          else if (/service-crm/.test(path)) key = 'crm';
          else if (/service-payments/.test(path)) key = 'pay';
        }
        if (!key) return;
        /* если предыдущая реплика только что прозвучала — ставим новую в очередь, а не теряем */
        var wait = Math.max(200, 4200 - (Date.now() - lastSec));
        if (secTimer) clearTimeout(secTimer);
        secTimer = setTimeout(function () {
          lastSec = Date.now(); secTimer = null;
          react(key, { force: true });
        }, wait);
      });
    }, { threshold: 0.38 });
    ['hero', 'work', 'process', 'constructor', 'brief', 'faq', 'lead'].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    extra.forEach(function (sel) { document.querySelectorAll(sel).forEach(function (el) { io.observe(el); }); });
  }

  /* сам выглядывает редко: раз в 70–140 с, если не занят */
  var nextPeek = Date.now() + 18000 + Math.random() * 12000;
  setInterval(function () {
    if (document.hidden || speaking || root.classList.contains('show')) return;
    if (Date.now() < nextPeek) return;
    nextPeek = Date.now() + 22000 + Math.random() * 20000;
    speak(pick(POOLS.peek));
  }, 4000);

  /* прячемся, когда пользователь листает вниз — не мешаем */
  /* при скролле не прячем — Геометрик едет за страницей и договаривает; реплики меняются по секциям */
  var lastScrollY = 0;
  window.addEventListener('scroll', function () {
    var y = window.scrollY || 0, d = y - lastScrollY; lastScrollY = y;
    if (Math.abs(d) > 4) gl.hopV = Math.max(gl.hopV, 0.5 + Math.min(0.8, Math.abs(d) / 160));
  }, { passive: true });

  loadThree(initGL);
  requestAnimationFrame(tick2D);
  setTimeout(function () { if (!document.hidden) { speak(pick(POOLS.greet)); } }, 2800);
  setTimeout(initObserver, 800);
  window.BC_SIDE = { show: show, hide: hide, comment: function (k) { react(k, { force: true }); } };
})();