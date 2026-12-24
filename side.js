/* BotCraft Studio — «Шеф»: тихий 2D-комментатор в правом нижнем углу.
   Тело — запечённый 3D-рендер TorusKnotGeometry (2,3) (knot.png), лицо и руки — SVG.
   Ведёт себя скромно: выглядывает из-за края экрана раз в ~40–60 с на пару секунд,
   реагирует на действия пользователя короткой репликой и прячется.
   Никаких форм, сетевых вызовов и звука. */
(function () {
  'use strict';
  if (window.__bcSideLoaded) return;
  window.__bcSideLoaded = true;

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var css = [
    '#bcSide{position:fixed;right:0;bottom:14px;z-index:9400;width:118px;height:158px;pointer-events:none;',
    '  transform:translateX(118%);opacity:0;transition:transform .55s cubic-bezier(.22,1,.36,1),opacity .4s ease;',
    '  font-family:Inter,system-ui,sans-serif;-webkit-user-select:none;user-select:none}',
    '#bcSide.show{transform:translateX(12%);opacity:1}',
    '#bcSide.peek{transform:translateX(30%);opacity:.85}',
    '#bcSide .bs-stage{position:absolute;inset:0;pointer-events:auto;cursor:pointer;border:0;background:none;padding:0;display:block}',
    '#bcSide img,#bcSide svg{position:absolute;display:block;pointer-events:none}',
    '#bcSide .bs-body{left:0;top:24px;width:112px;height:auto;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55))}',
    '#bcSide .bs-face{left:36px;top:52px;width:46px;height:auto;will-change:transform}',
    '#bcSide .bs-hat{left:34px;top:18px;width:38px;height:42px;transform-origin:50% 100%;will-change:transform}',
    '#bcSide .bs-arm{left:0;top:0;width:100%;height:100%}',
    '#bcSide .bs-bubble{position:absolute;right:110px;bottom:64px;width:max-content;max-width:190px;pointer-events:none;',
    '  opacity:0;transform:translateY(6px) scale(.94);transform-origin:100% 100%;transition:opacity .22s ease,transform .22s cubic-bezier(.2,.9,.3,1.3);',
    '  background:#f6ead0;color:#2a190d;border:2.5px solid #23160c;border-radius:12px;padding:7px 10px;font:600 11.5px/1.32 "Playfair Display",Georgia,serif;',
    '  box-shadow:0 0 0 2px #c9a87c inset, 0 8px 20px rgba(0,0,0,.55);text-align:left}',
    '#bcSide .bs-bubble.on{opacity:1;transform:none}',
    '#bcSide .bs-bubble::after{content:"";position:absolute;right:-7px;bottom:10px;width:9px;height:9px;background:#f6ead0;border-right:2.5px solid #23160c;border-bottom:2.5px solid #23160c;transform:rotate(-45deg)}',
    '@media(min-width:900px) and (max-width:1366px){#bcSide{width:108px;height:148px;bottom:18px}#bcSide.show{transform:translateX(8%)}}',
    '@media(max-width:899px){#bcSide{right:0;bottom:6px;width:104px;height:142px}#bcSide.show{transform:translateX(14%)}#bcSide .bs-body{width:100px;top:20px}#bcSide .bs-face{left:32px;top:46px;width:42px}#bcSide .bs-hat{left:30px;top:15px;width:35px}#bcSide .bs-bubble{right:96px;bottom:56px;max-width:170px;font-size:11px;padding:6px 9px}}',
    '@media(max-width:480px){#bcSide{width:96px;height:134px;bottom:4px}#bcSide.show{transform:translateX(16%)}#bcSide .bs-body{width:92px;top:18px}#bcSide .bs-face{left:30px;top:42px;width:38px}#bcSide .bs-hat{left:28px;top:13px;width:32px}#bcSide .bs-bubble{right:88px;bottom:50px;max-width:160px}}',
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
    '<button class="bs-stage" type="button" aria-label="Шеф" tabindex="-1">' +
      '<img class="bs-body" src="img/knot.png" alt="" draggable="false">' +
      '<svg class="bs-hat" viewBox="0 0 180 160" aria-hidden="true">' +
        '<ellipse cx="90" cy="112" rx="72" ry="17" fill="#0b0c11" stroke="#14110d" stroke-width="6"/>' +
        '<path d="M46 20 C46 8 66 4 90 4 C114 4 134 8 134 20 L138 112 L42 112 Z" fill="#15161d" stroke="#14110d" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M42 92 L138 92 L138 112 L42 112 Z" fill="#d9b47c" stroke="#14110d" stroke-width="6" stroke-linejoin="round"/>' +
      '</svg>' +
      '<svg class="bs-face" viewBox="0 0 220 190" aria-hidden="true">' +
        '<ellipse cx="82" cy="100" rx="30" ry="40" fill="#f6f0e4" stroke="#18130e" stroke-width="7"/>' +
        '<ellipse cx="138" cy="100" rx="30" ry="40" fill="#f6f0e4" stroke="#18130e" stroke-width="7"/>' +
        '<ellipse cx="89" cy="108" rx="14" ry="19" fill="#18130e"/>' +
        '<ellipse cx="145" cy="108" rx="14" ry="19" fill="#18130e"/>' +
        '<circle cx="94" cy="99" r="4.5" fill="#fff"/><circle cx="150" cy="99" r="4.5" fill="#fff"/>' +
        '<path d="M40 66 C52 52 76 50 92 60" fill="none" stroke="#18130e" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M128 60 C144 50 168 52 180 66" fill="none" stroke="#18130e" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M118 104 C126 112 126 122 116 127" fill="none" stroke="#18130e" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M76 146 C92 168 128 168 144 146" fill="none" stroke="#18130e" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M88 136 C72 124 50 124 36 136 C52 132 70 138 84 146" fill="#18130e"/>' +
        '<path d="M132 136 C148 124 170 124 184 136 C168 132 150 138 136 146" fill="#18130e"/>' +
      '</svg>' +
      '<svg class="bs-arm" viewBox="0 0 118 158" aria-hidden="true">' +
        '<path id="bsArm" d="" fill="none" stroke="#14151b" stroke-width="5.5" stroke-linecap="round"/>' +
        '<g id="bsGlove" transform="translate(0 0)">' +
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
  var arm = root.querySelector('#bsArm'), glove = root.querySelector('#bsGlove');
  var armSvg = root.querySelector('.bs-arm');

  /* ---------- реплики: короткие, по делу, с юмором ---------- */
  var R = {
    idle: [
      'Я тут, в углу. Не мешаю.',
      'Если что — я рядом.',
      'Снег внизу никто не чистит. Я заметил.',
      'Цен нет. Разбор бесплатный. Спасибо, что спросили.',
      'Листайте, я послежу.'
    ],
    scroll: ['Листаете. Правильно.', 'Там ниже калькулятор. Не пропустите.', 'Ещё немного — и контакты.'],
    cta: ['Разбор — это по делу.', 'Бесплатно. Без «от». Начните с него.'],
    bots: ['Боты. Пусть отвечают, пока вы спите.', 'Бот не устаёт. В отличие от меня.'],
    sites: ['Сайт должен продавать. Всё остальное — украшения.', 'Витрина без заявок — это музей.'],
    crm: ['CRM — это порядок. Скучно, зато деньги целы.', 'Когда всё в одном окне — дышится легче.'],
    calc: ['Калькулятор — быстрый способ прикинуть объём.', 'Посчитайте. Это ни к чему не обязывает.'],
    faq: ['Вопросы — это хорошо. Хуже, когда их не задают.', 'Если ответа нет — напишите напрямую.'],
    snow: ['О, зима. Снег ложится на буквы — красиво.', 'Снежно сегодня. Снег такой, какой есть.'],
    lead: ['Это контакты. Дальше — кнопка разбора.', 'Напишите пару слов — этого хватит.'],
    form: ['Поля заполняете — уже хорошо.', 'Контакт — главное. Остальное расскажете при разборе.'],
    work: ['Вот три направления. Начните с одного.']
  };
  var lastKey = '', lastAt = 0;
  function pick(arr) { if (!arr) return ''; var a = arr.filter(function (x) { return x !== lastKey; }); var s = (a.length ? a : arr)[Math.floor(Math.random() * (a.length ? a.length : arr.length))]; lastKey = s; return s; }

  var typing = null, hideTimer = null, showTimer = null, armT = 0, armWaveT = 0, speaking = false;
  function show(ms) {
    root.classList.add('show');
    if (hideTimer) clearTimeout(hideTimer);
    if (ms) hideTimer = setTimeout(hide, ms);
  }
  function hide() {
    root.classList.remove('show');
    bubble.classList.remove('on');
    if (hideTimer) clearTimeout(hideTimer);
  }
  function comment(key, opts) {
    var arr = R[key]; if (!arr) return;
    var now = Date.now();
    if (opts && opts.force !== true && now - lastAt < 6000) return;
    lastAt = now;
    show(5600);
    if (armWaveT <= 0) armWaveT = 1.4;
    clearInterval(typing);
    bubble.textContent = '';
    var text = pick(arr), i = 0;
    bubble.classList.add('on');
    speaking = true;
    typing = setInterval(function () {
      bubble.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(typing); speaking = false; }
    }, 26);
  }

  /* ---------- реакции на действия ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-act]');
    if (a) { comment(a.getAttribute('data-act'), { force: true }); return; }
    if (e.target.closest && e.target.closest('a[href*="#lead"], a[href="#work"]')) { comment(e.target.closest('a[href*="#lead"]') ? 'lead' : 'work'); return; }
    if (e.target.closest && e.target.closest('form[data-lead-form] input, form[data-lead-form] textarea')) return;
    if (e.target.closest && e.target.closest('#calcBtn, .calc-next, [data-calc]')) comment('calc');
    if (e.target.closest && e.target.closest('a[href*="thank-you"]')) comment('lead', { force: true });
  }, true);
  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('form[data-lead-form]')) comment('form');
  }, true);
  document.addEventListener('click', function (e) {
    if (e.target.closest && (e.target.closest('summary, .faq-q, [data-faq], #faq button'))) comment('faq');
  }, true);

  var lastY = window.scrollY, scrollAt = 0;
  window.addEventListener('scroll', function () {
    var now = Date.now();
    if (now - scrollAt < 9000) return;
    if (Math.abs(window.scrollY - lastY) > 600) { lastY = window.scrollY; scrollAt = now; comment('scroll'); }
  }, { passive: true });

  btn.addEventListener('click', function () { comment('idle', { force: true }); show(5000); });

  /* ---------- «выглядывает» иногда сам ---------- */
  var nextPeek = 48000 + Math.random() * 30000;
  var peekTimer = setInterval(function () {
    if (document.hidden || speaking || root.classList.contains('show')) return;
    if (Date.now() < nextPeek) return;
    nextPeek = Date.now() + 50000 + Math.random() * 40000;
    var pool = R.idle.concat(R.scroll);
    var text = pick(pool);
    show(4000);
    clearInterval(typing);
    bubble.textContent = ''; bubble.classList.add('on'); speaking = true;
    var i = 0;
    typing = setInterval(function () {
      bubble.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(typing); speaking = false; }
    }, 26);
    armWaveT = 1.2;
  }, 2500);

  /* ---------- скромная анимация: покачивание и рука ---------- */
  var t = 0, last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (reduced) return;
    t += dt;
    /* лёгкое «дыхание» — едва заметно */
    var bob = Math.sin(t * 1.5) * 1.4;
    var face = root.querySelector('.bs-face'), hat = root.querySelector('.bs-hat');
    if (hat) hat.style.transform = 'rotate(' + (-10 + Math.sin(t * 1.2) * 2.5).toFixed(2) + 'deg) translateY(' + bob.toFixed(2) + 'px)';
    /* рука: машет, когда говорит; иначе прячется за край */
    var sx = 86, sy = 96;
    var tx, ty;
    if (armWaveT > 0) {
      armWaveT -= dt;
      tx = 112 + Math.sin(t * 14) * 6; ty = 40 + Math.sin(t * 14 + 0.6) * 4;
    } else {
      tx = 112; ty = 112;
    }
    armT += (1 - armT) * Math.min(1, dt * (armWaveT > 0 ? 12 : 4));
    var hx = sx + (tx - sx) * armT, hy = sy + (ty - sy) * armT;
    var cx = (sx + hx) / 2 + 16 * armT, cy = (sy + hy) / 2 - 12 * armT;
    arm.setAttribute('d', 'M' + sx + ' ' + sy + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + hx.toFixed(1) + ' ' + hy.toFixed(1));
    var ang = Math.atan2(hy - cy, hx - cx) * 180 / Math.PI - 90;
    glove.setAttribute('transform', 'translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
  }
  requestAnimationFrame(tick);

  /* первый «выход» — через 12 секунд, ненавязчиво */
  setTimeout(function () {
    if (document.hidden) return;
    var text = pick(R.idle);
    show(4400);
    bubble.textContent = ''; bubble.classList.add('on'); speaking = true;
    var i = 0;
    typing = setInterval(function () {
      bubble.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(typing); speaking = false; }
    }, 26);
    armWaveT = 1.2;
  }, 22000);

  window.BC_SIDE = { show: show, hide: hide, comment: comment };
})();
