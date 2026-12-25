/* Прототип: SVG-иллюстрации, бриф и «Другие услуги». */
(function () {
  'use strict';
  var A = '#C9A87C', AL = '#E2CDA6', D = '#23262f', M = '#3a3f4c', C = '#e8e2d4', B = '#0d0e13';

  /* --- иконки сфер: у каждой свой сюжет, а не один шаблон --- */
  var IC = {
    services: '<svg viewBox="0 0 100 100"><rect x="14" y="62" width="72" height="24" rx="10" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M20 64c8-20 24-30 44-26 8 2 13 8 12 14-1 7-9 10-18 8-8-2-12-8-20-6-6 2-9 8-10 14" fill="' + A + '"/><circle cx="34" cy="44" r="7" fill="' + B + '"/><path d="M56 20l6 6-6 6-6-6z" fill="' + AL + '"/><circle cx="78" cy="28" r="5" fill="none" stroke="' + A + '" stroke-width="2"/></svg>',
    trade: '<svg viewBox="0 0 100 100"><path d="M22 38h56l-6 40H28z" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M36 38c0-12 8-20 14-20s14 8 14 20" fill="none" stroke="' + A + '" stroke-width="3"/><rect x="34" y="50" width="12" height="12" fill="' + A + '"/><rect x="54" y="50" width="12" height="12" fill="' + AL + '"/><rect x="44" y="66" width="12" height="10" fill="' + AL + '"/></svg>',
    logistics: '<svg viewBox="0 0 100 100"><rect x="12" y="34" width="44" height="30" rx="4" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M56 42h18l12 12v10H56z" fill="' + A + '"/><circle cx="28" cy="68" r="7" fill="' + B + '" stroke="' + A + '" stroke-width="2"/><circle cx="72" cy="68" r="7" fill="' + B + '" stroke="' + A + '" stroke-width="2"/><path d="M18 26h20M24 18h26" stroke="' + A + '" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>',
    realty: '<svg viewBox="0 0 100 100"><path d="M26 76V44l20-16 20 16v32" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><rect x="38" y="54" width="16" height="22" fill="' + A + '"/><rect x="56" y="40" width="16" height="36" fill="' + B + '" stroke="' + A + '" stroke-width="2"/><path d="M60 48h8M60 56h8M60 64h8" stroke="' + AL + '" stroke-width="2"/><path d="M18 76h64" stroke="' + A + '" stroke-width="3" stroke-linecap="round"/></svg>',
    b2b: '<svg viewBox="0 0 100 100"><rect x="16" y="54" width="18" height="26" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><rect x="40" y="40" width="18" height="40" fill="' + A + '"/><rect x="64" y="26" width="18" height="54" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M20 46l14-12M50 30l10-10" stroke="' + AL + '" stroke-width="2" fill="none"/></svg>',
    it: '<svg viewBox="0 0 100 100"><rect x="14" y="24" width="72" height="46" rx="8" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><rect x="24" y="34" width="22" height="26" rx="4" fill="' + A + '"/><path d="M56 38h20M56 46h20M56 54h12" stroke="' + AL + '" stroke-width="3" stroke-linecap="round"/><rect x="40" y="74" width="20" height="6" rx="3" fill="' + A + '"/></svg>',
    edu: '<svg viewBox="0 0 100 100"><path d="M14 34l36-16 36 16-36 16z" fill="' + A + '"/><path d="M28 46v18c8 7 36 7 44 0V46L50 56z" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M82 40v18" stroke="' + AL + '" stroke-width="3"/><circle cx="82" cy="60" r="3" fill="' + AL + '"/></svg>',
    other: '<svg viewBox="0 0 100 100"><circle cx="42" cy="42" r="18" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><circle cx="62" cy="56" r="14" fill="' + A + '" opacity=".85"/><circle cx="34" cy="64" r="10" fill="' + AL + '" opacity=".7"/><circle cx="70" cy="32" r="6" fill="none" stroke="' + A + '" stroke-width="2"/></svg>'
  };

  /* --- визуалы для «Других услуг»: каждый со своим характером --- */
  var VIS = {
    'rel-bots': '<svg viewBox="0 0 150 96"><rect x="18" y="14" width="88" height="58" rx="16" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M18 40l12 10-12 10" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><circle cx="46" cy="42" r="4" fill="' + A + '"/><circle cx="62" cy="42" r="4" fill="' + A + '"/><circle cx="78" cy="42" r="4" fill="' + A + '"/><rect x="92" y="34" width="44" height="30" rx="10" fill="' + A + '"/><path d="M102 48h24" stroke="' + B + '" stroke-width="3" stroke-linecap="round"/></svg>',
    'rel-neuro': '<svg viewBox="0 0 150 96"><circle cx="30" cy="22" r="6" fill="' + A + '"/><circle cx="70" cy="14" r="5" fill="' + AL + '"/><circle cx="118" cy="26" r="7" fill="' + A + '"/><circle cx="24" cy="70" r="5" fill="' + AL + '"/><circle cx="66" cy="80" r="6" fill="' + A + '"/><circle cx="116" cy="68" r="5" fill="' + AL + '"/><path d="M30 22L70 14L118 26M30 22L24 70L66 80L116 68L118 26M70 14L66 80M24 70L70 14" stroke="' + A + '" stroke-width="1.4" opacity=".55" fill="none"/><circle cx="74" cy="46" r="10" fill="none" stroke="' + AL + '" stroke-width="2"/></svg>',
    'rel-pay': '<svg viewBox="0 0 150 96"><rect x="16" y="22" width="78" height="52" rx="10" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><rect x="16" y="34" width="78" height="10" fill="' + A + '"/><rect x="26" y="56" width="22" height="8" rx="3" fill="' + AL + '"/><circle cx="112" cy="60" r="18" fill="' + A + '"/><path d="M104 60l6 6 10-12" stroke="' + B + '" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'rel-web': '<svg viewBox="0 0 150 96"><rect x="14" y="14" width="122" height="68" rx="10" fill="' + D + '" stroke="' + A + '" stroke-width="2"/><path d="M14 30h122" stroke="' + A + '" stroke-width="2"/><circle cx="26" cy="22" r="2.5" fill="' + A + '"/><circle cx="35" cy="22" r="2.5" fill="' + AL + '"/><rect x="24" y="40" width="34" height="30" rx="5" fill="' + A + '"/><path d="M68 42h56M68 52h42M68 62h50" stroke="' + AL + '" stroke-width="3" stroke-linecap="round"/></svg>'
  };

  var IND = [
    { id: 'services', t: 'Услуги' }, { id: 'trade', t: 'Торговля' }, { id: 'logistics', t: 'Доставка и транспорт' },
    { id: 'realty', t: 'Недвижимость и стройка' }, { id: 'b2b', t: 'B2B и производство' }, { id: 'it', t: 'IT, медиа, креатив' },
    { id: 'edu', t: 'Образование' }, { id: 'other', t: 'Другое' }
  ];
  var PAINS = [
    { id: 'miss', t: 'Теряем заявки и обращения', h: 'клиент написал — ответили через час, он уже ушёл' },
    { id: 'slow', t: 'Не успеваем отвечать', h: 'один человек разрывается между чатом, звонками и делами' },
    { id: 'manual', t: 'Слишком много ручной работы', h: 'копируем заявки в таблицы, напоминаем вручную' },
    { id: 'chaos', t: 'Хаос в заявках и клиентах', h: 'непонятно, кто ведёт клиента и на каком он этапе' },
    { id: 'money', t: 'Не видно денег и загрузки', h: 'выручка в голове, загрузка мастеров — на салфетках' },
    { id: 'ads', t: 'Реклама не окупается', h: 'лиды есть, а до оплаты доходят единицы' },
    { id: 'repeat', t: 'Клиенты не возвращаются', h: 'забываем напоминать о себе, нет базы и касаний' },
    { id: 'site', t: 'Сайт не продаёт', h: 'красиво, но непонятно, что оставить заявку легко' }
  ];
  var WHEN = { asap: 'срочно', month: 'в этом месяце', look: 'просто присматривается' };
  var HAVE = { site: 'сайт', crm: 'CRM', ads: 'реклама', none: 'пока ничего' };

  var state = { ind: null, pains: [], when: '', have: [] };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function findInd(id) { for (var i = 0; i < IND.length; i++) if (IND[i].id === id) return IND[i]; return null; }
  function findPain(id) { for (var i = 0; i < PAINS.length; i++) if (PAINS[i].id === id) return PAINS[i]; return null; }

  /* --- картинки --- */
  document.querySelectorAll('[data-ic]').forEach(function (el) {
    var k = el.getAttribute('data-ic');
    el.innerHTML = IC[k] || VIS[k] || '';
  });

  /* --- боли --- */
  var painsEl = $('pains');
  PAINS.forEach(function (p) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pain'; b.setAttribute('data-pain', p.id);
    b.innerHTML = '<span class="box"><svg viewBox="0 0 12 12"><path d="M2 6.2l2.6 2.6L10 3.4" fill="none" stroke="#17120b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="txt"><b>' + esc(p.t) + '</b><span>' + esc(p.h) + '</span></span>';
    b.addEventListener('click', function () {
      var i = state.pains.indexOf(p.id);
      if (i >= 0) state.pains.splice(i, 1); else state.pains.push(p.id);
      sync();
    });
    painsEl.appendChild(b);
  });

  /* --- сфера --- */
  document.querySelectorAll('[data-ind]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.ind = b.getAttribute('data-ind');
      sync();
    });
  });

  /* --- «когда» (один) и «что есть» (несколько, «ничего» взаимоисключающее) --- */
  document.querySelectorAll('[data-when]').forEach(function (b) {
    b.addEventListener('click', function () {
      var w = b.getAttribute('data-when');
      state.when = (state.when === w) ? '' : w;
      sync();
    });
  });
  document.querySelectorAll('[data-have]').forEach(function (b) {
    b.addEventListener('click', function () {
      var h = b.getAttribute('data-have');
      if (h === 'none') { state.have = state.have.indexOf('none') >= 0 ? [] : ['none']; }
      else {
        var i = state.have.indexOf(h);
        if (i >= 0) state.have.splice(i, 1); else state.have.push(h);
        var n = state.have.indexOf('none'); if (n >= 0 && state.have.length > 1) state.have.splice(n, 1);
      }
      sync();
    });
  });

  function text() {
    var ind = findInd(state.ind); if (!ind) return '';
    var parts = ['Сфера: ' + ind.t + '.'];
    if (state.pains.length) parts.push(' Что происходит: ' + state.pains.map(function (p) { return findPain(p).t.toLowerCase(); }).join('; ') + '.');
    if (state.when) parts.push(' Срок: ' + WHEN[state.when] + '.');
    if (state.have.length) parts.push(' Уже есть: ' + state.have.map(function (h) { return HAVE[h]; }).join(', ') + '.');
    return parts.join('').replace(/\s+/g, ' ').trim();
  }

  function sync() {
    /* сфера */
    document.querySelectorAll('[data-ind]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-ind') === state.ind); });
    /* боли */
    document.querySelectorAll('.pain').forEach(function (b) { b.classList.toggle('on', state.pains.indexOf(b.getAttribute('data-pain')) >= 0); });
    /* детали */
    document.querySelectorAll('[data-when]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-when') === state.when); });
    document.querySelectorAll('[data-have]').forEach(function (b) { b.classList.toggle('on', state.have.indexOf(b.getAttribute('data-have')) >= 0); });

    var hasInd = !!state.ind, hasPains = state.pains.length > 0;
    $('st2').classList.toggle('locked', !hasInd);
    $('st3').classList.toggle('locked', !hasInd);
    $('st1').classList.toggle('done', hasInd);
    $('st2').classList.toggle('done', hasPains);
    $('s1state').textContent = hasInd ? findInd(state.ind).t : 'не выбрано';
    $('s2state').textContent = !hasInd ? 'ждёт сферу' : (hasPains ? state.pains.length + ' отмечено' : 'отметьте, что откликается');
    $('s3state').textContent = (state.when || state.have.length) ? 'добавлено' : 'необязательно';

    var tx = text();
    var sum = $('sum');
    if (!tx) sum.innerHTML = '<span class="empty">Отметьте сферу и что происходит — здесь появится короткая суть, чтобы вы могли её поправить одной фразой.</span>';
    else sum.innerHTML = '<b>Что получим на разбор:</b> ' + esc(tx);
    $('go').disabled = !(hasInd && hasPains);
    var pv = $('preview'), pt = $('previewText');
    if (pv) { if (tx) { pv.style.display = 'block'; pt.textContent = tx; } else pv.style.display = 'none'; }
    /* индикатор готовности: сфера 40% + боли 40% + детали 20% */
    var pct = (hasInd ? 40 : 0) + (hasPains ? 40 : 0) + ((state.when || state.have.length) ? 20 : 0);
    var fill = $('bmFill'), pctEl = $('bmPct');
    if (fill) fill.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
    /* лёгкая вспышка итога при изменении */
    if (sum && sum.textContent !== (sum.__last || '')) { sum.__last = sum.textContent; sum.classList.remove('flash'); void sum.offsetWidth; sum.classList.add('flash'); }
  }

  function fillLead(tx) {
    var ci = document.getElementById('commentInput');
    if (ci) {
      ci.value = tx;
      ci.dataset.bcAuto = '1';
      ci.dispatchEvent(new Event('input', { bubbles: true }));
      /* вернём авто-флаг: пользователь ничего не печатал, это наш текст */
      ci.dataset.bcAuto = '1';
    }
    try { sessionStorage.setItem('bc_brief', tx); } catch (e) {}
  }
  $('go').addEventListener('click', function () {
    var tx = text(); if (!tx) return;
    fillLead(tx);
    var lead = document.getElementById('lead');
    if (lead) lead.scrollIntoView({ behavior: 'smooth', block: 'start' });
    /* короткая подсветка поля, чтобы было видно, куда встал текст */
    var ci = document.getElementById('commentInput');
    if (ci) setTimeout(function () {
      try { ci.focus({ preventScroll: true }); } catch (e) { ci.focus(); }
      ci.style.transition = 'box-shadow .3s';
      ci.style.boxShadow = '0 0 0 2px rgba(201,168,124,.55)';
      setTimeout(function () { ci.style.boxShadow = ''; }, 1600);
    }, 700);
    try { if (window.bcTrack) window.bcTrack('calculator_done', { form: 'brief' }); } catch (e) {}
    document.dispatchEvent(new CustomEvent('bc:calculator-done'));
  });
  /* если пользователь сам меняет поле «Задача» — дальше не перезаписываем его нашим брифом, пока он пуст или авто */
  document.addEventListener('bc:brief-reopen', function () { /* no-op */ });
  $('reset').addEventListener('click', function () {
    state = { ind: null, pains: [], when: '', have: [] };
    sync();
  });
  sync();
})();

