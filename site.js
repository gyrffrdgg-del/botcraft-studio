/*
  BotCraft Studio — общий скрипт сайта.
  Что делает:
  - подключает Яндекс.Метрику на страницах, где её нет;
  - подставляет телефон/e-mail/Telegram из site-config.js;
  - отправляет формы с согласием, UTM и yclid;
  - считает цели lead / phone_click / telegram_click / calculator_done;
  - добавляет мобильную кнопку «Обсудить проект»;
  - показывает запасной канал связи, если форма недоступна.
*/
(function () {
  'use strict';

  window.BC_SITE_JS_VERSION = '2026-12-15b';
  var cfg = window.BC_CONFIG || {};
  var ymId = cfg.metrikaId || 111198502;
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];
  var utm = {};

  function track(goal, params) {
    try {
      if (window.ym) window.ym(ymId, 'reachGoal', goal, params || {});
    } catch (e) {}
  }
  window.bcTrack = track;

  /* ---------- Метрика ---------- */
  (function initMetrika() {
    if (document.querySelector('script[src*="mc.yandex.ru/metrika/tag.js"]')) return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=' + ymId, 'ym');
    window.ym(ymId, 'init', {
      ssr: true,
      webvisor: true,
      clickmap: true,
      ecommerce: 'dataLayer',
      referrer: document.referrer,
      url: location.href,
      accurateTrackBounce: true,
      trackLinks: true
    });
  })();

  /* ---------- UTM / yclid ---------- */
  try {
    utm = JSON.parse(sessionStorage.getItem('bc_utm') || '{}') || {};
  } catch (e) {
    utm = {};
  }
  try {
    var query = new URLSearchParams(location.search);
    UTM_KEYS.forEach(function (key) {
      var value = query.get(key);
      if (value) utm[key] = value;
    });
    sessionStorage.setItem('bc_utm', JSON.stringify(utm));
  } catch (e) {}

  /* ---------- Контакты ---------- */
  function hide(el) {
    if (el) el.hidden = true;
  }

  function show(el) {
    if (el) el.hidden = false;
  }

  function applyContacts() {
    var phone = String(cfg.phone || '').trim();
    var email = String(cfg.email || '').trim();
    var telegram = String(cfg.telegram || '').trim();
    var max = String(cfg.max || '').trim();

    document.querySelectorAll('[data-contact-phone]').forEach(function (el) {
      var wrap = el.closest('[data-contact-wrap]');
      if (!phone) {
        hide(el);
        if (wrap) hide(wrap);
        return;
      }
      show(el);
      if (wrap) show(wrap);
      if (el.tagName === 'A') {
        el.href = 'tel:' + phone.replace(/[^\d+]/g, '');
        el.textContent = phone;
      } else {
        el.textContent = phone;
      }
    });

    document.querySelectorAll('[data-contact-email]').forEach(function (el) {
      var wrap = el.closest('[data-contact-wrap]');
      if (!email) {
        hide(el);
        if (wrap) hide(wrap);
        return;
      }
      show(el);
      if (wrap) show(wrap);
      if (el.tagName === 'A') {
        el.href = 'mailto:' + email;
        el.textContent = email;
      } else {
        el.textContent = email;
      }
    });

    document.querySelectorAll('[data-contact-telegram]').forEach(function (el) {
      if (!telegram) {
        hide(el);
        return;
      }
      show(el);
      if (el.tagName === 'A') {
        el.href = telegram;
        el.target = '_blank';
        el.rel = 'noopener';
      }
    });

    document.querySelectorAll('[data-contact-max]').forEach(function (el) {
      if (!max) {
        hide(el);
        return;
      }
      show(el);
      if (el.tagName === 'A') {
        el.href = max;
        el.target = '_blank';
        el.rel = 'noopener';
      }
    });
  }

  /* ---------- Маска телефона ---------- */
  function maskPhone(input) {
    if (!input || input.dataset.bcMask) return;
    input.dataset.bcMask = '1';
    input.addEventListener('input', function () {
      var raw = this.value.trim();
      if (/@/.test(raw) || (/[A-Za-z]/.test(raw) && !/^\+?\d/.test(raw))) return;
      var digits = this.value.replace(/\D/g, '');
      if (!digits) {
        this.value = '';
        return;
      }
      if (digits.charAt(0) === '7' || digits.charAt(0) === '8') digits = digits.slice(1);
      digits = digits.slice(0, 10);
      var out = '+7';
      if (digits.length) out += ' (' + digits.slice(0, 3);
      if (digits.length >= 3) out += ') ' + digits.slice(3, 6);
      if (digits.length >= 6) out += '-' + digits.slice(6, 8);
      if (digits.length >= 8) out += '-' + digits.slice(8, 10);
      this.value = out;
    });
  }

  /* ---------- Формы ---------- */
  function setStatus(status, text, type) {
    if (!status) return;
    status.textContent = text || '';
    status.className = (status.className || '').replace(/\b(error|success|bc-stamp)\b/g, '').replace(/\s+/g, ' ').trim();
    if (type) status.className += ' ' + type;
    if (type === 'success' && text) {
      // перезапуск анимации «штампа» для успешной отправки
      status.classList.remove('bc-stamp');
      void status.offsetWidth;
      status.classList.add('bc-stamp');
    }
  }

  function detectContactValue(value) {
    var raw = String(value || '').trim();
    var digits = raw.replace(/\D/g, '');
    if (digits.length >= 10) return { ok: true, phone: raw, contact: '' };
    if (/^@[A-Za-z0-9_]{4,32}$/.test(raw)) return { ok: true, phone: '', contact: raw };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)) return { ok: true, phone: '', contact: raw };
    return { ok: false, phone: '', contact: '' };
  }

  function showFallback(form, message) {
    var status = form.querySelector('.bc-status, .form-status, #formStatus');
    setStatus(status, message, 'error');
    var fallback = form.querySelector('.bc-fallback');
    if (fallback) fallback.hidden = false;
  }

  /* ---------- Авторские анимации ---------- */
  var motionOff = false;
  try { motionOff = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function initDraftHero() {
    if (motionOff) return;
    // анимация только первого появления на главной
    if (location.pathname.replace(/\/+$/, '') !== '' && !/\/index\.html?$/.test(location.pathname) && location.pathname !== '/') return;
    var hero = document.getElementById('hero');
    if (!hero) return;
    try {
      if (sessionStorage.getItem('bc_hero_drawn')) return;
      sessionStorage.setItem('bc_hero_drawn', '1');
    } catch (e) {}
    hero.classList.add('bc-hero-draw');
  }

  function initProcessPulse() {
    if (motionOff) return;
    var grid = document.querySelector('.process-grid');
    if (!grid) return;
    var runner = document.createElement('span');
    runner.className = 'bc-process-runner';
    runner.setAttribute('aria-hidden', 'true');
    grid.appendChild(runner);

    function fire() {
      grid.classList.remove('bc-process-live');
      void grid.offsetWidth;
      grid.classList.add('bc-process-live');
    }

    if (!('IntersectionObserver' in window)) { fire(); return; }
    var once = new IntersectionObserver(function (entries) {
      if (!entries[0] || !entries[0].isIntersecting) return;
      once.disconnect();
      fire();
    }, { threshold: 0.35 });
    once.observe(grid);
  }

  function initOdometerStats() {
    var nums = document.querySelectorAll('.stat-num[data-target]');
    if (!nums.length) return;

    function build(numEl) {
      if (numEl.dataset.bcOdo) return null;
      numEl.dataset.bcOdo = '1';
      var raw = String(numEl.dataset.target || '');
      var suffix = String(numEl.dataset.suffix || '');
      numEl.textContent = '';
      var tracks = [];
      raw.split('').forEach(function (ch) {
        if (/\d/.test(ch)) {
          var d = document.createElement('span');
          d.className = 'bc-odo-digit';
          d.setAttribute('aria-hidden', 'true');
          var strip = document.createElement('span');
          strip.className = 'bc-odo-strip';
          for (var i = 0; i <= 9; i++) {
            var cell = document.createElement('span');
            cell.textContent = String(i);
            strip.appendChild(cell);
          }
          d.appendChild(strip);
          numEl.appendChild(d);
          tracks.push({ strip: strip, digit: parseInt(ch, 10) });
        } else {
          numEl.appendChild(document.createTextNode(ch));
        }
      });
      if (suffix) {
        var suf = document.createElement('span');
        suf.className = 'bc-odo-suffix';
        suf.textContent = suffix;
        numEl.appendChild(suf);
      }
      return { tracks: tracks, raw: raw };
    }

    function animate(numEl) {
      if (numEl.dataset.bcOdoDone) return;
      numEl.dataset.bcOdoDone = '1';
      var raw = String(numEl.dataset.target || '');
      var suffix = String(numEl.dataset.suffix || '');
      var target = parseInt(raw, 10) || 0;
      if (motionOff) { numEl.textContent = raw + suffix; return; }
      var built = build(numEl);
      // если старый скрипт уже успел — перестраиваем из исходных data-атрибутов
      if (!built) {
        // уже построено нами ранее, но анимация не запускалась
        var tracksExisting = [];
        numEl.querySelectorAll('.bc-odo-strip').forEach(function (strip, i) {
          var d = (raw.match(/\d/g) || [])[i];
          tracksExisting.push({ strip: strip, digit: parseInt(d, 10) || 0 });
        });
        built = { tracks: tracksExisting, raw: raw };
      }
      var tracks = (built && built.tracks) || [];
      if (!tracks.length) { numEl.textContent = raw + suffix; return; }
      var start = performance.now();
      var duration = 1700;
      function frame(now) {
        var p = Math.min((now - start) / duration, 1);
        var ease = 1 - Math.pow(1 - p, 3);
        var current = Math.floor(ease * target);
        var s = String(current);
        while (s.length < raw.length) s = '0' + s;
        tracks.forEach(function (t, idx) {
          var want = parseInt(s[idx], 10);
          if (isNaN(want)) want = t.digit;
          t.strip.style.transform = 'translateY(-' + (want * 1.2) + 'em)';
        });
        if (p < 1) {
          requestAnimationFrame(frame);
        } else {
          tracks.forEach(function (t) { t.strip.style.transform = 'translateY(-' + (t.digit * 1.2) + 'em)'; });
        }
      }
      requestAnimationFrame(frame);
    }

    var block = document.querySelector('#proof .stat-strip') || nums[0].parentElement;
    function run() { nums.forEach(animate); }

    if (!('IntersectionObserver' in window)) { run(); return; }
    // если блок уже виден (например после скролла/якоря) — запускаем сразу
    var rect = block.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) { run(); return; }
    var seen = false;
    var io = new IntersectionObserver(function (entries) {
      if (seen || !entries[0] || !entries[0].isIntersecting) return;
      seen = true;
      io.disconnect();
      run();
    }, { threshold: 0.25 });
    io.observe(block);
  }

  function initLeadForm(form) {
    if (form.dataset.bcReady) return;
    form.dataset.bcReady = '1';

    var name = form.querySelector('[name="name"], #nameInput');
    var phone = form.querySelector('[name="phone"], #phoneInput');
    var contact = form.querySelector('[name="contact"]');
    var consent = form.querySelector('[name="consent"], #consentInput');
    var comment = form.querySelector('[name="comment"]');
    var honeypot = form.querySelector('[name="company"]');
    var status = form.querySelector('.bc-status, .form-status, #formStatus');
    var button = form.querySelector('[type="submit"]');
    var buttonHTML = button ? button.innerHTML : '';

    maskPhone(phone);

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      if (honeypot && honeypot.value) return;

      var phoneValue = phone ? phone.value.trim() : '';
      var extraContact = contact ? contact.value.trim() : '';
      var detected = phoneValue ? detectContactValue(phoneValue) : { ok: true, phone: '', contact: '' };
      var phoneOut = detected.phone;
      var contactOut = detected.contact || extraContact;

      if (!phoneOut && !contactOut) {
        setStatus(status, 'Оставьте телефон, @telegram или e-mail', 'error');
        if (phone) phone.focus();
        return;
      }
      if (phoneValue && !detected.ok && !extraContact) {
        setStatus(status, 'Проверьте номер или укажите @telegram/e-mail', 'error');
        if (phone) phone.focus();
        return;
      }

      if (consent && !consent.checked) {
        setStatus(status, 'Подтвердите согласие на обработку персональных данных', 'error');
        consent.focus();
        return;
      }

      var endpoint = cfg.leadEndpoint;
      var useWeb3Forms = !endpoint && !!cfg.web3formsKey;
      if (useWeb3Forms) endpoint = 'https://api.web3forms.com/submit';
      var tgToken = String(cfg.telegramBotToken || '').trim();
      var tgChat = String(cfg.telegramChatId || '').trim();
      var useTelegram = !endpoint && !useWeb3Forms && !!tgToken && !!tgChat;

      if (!endpoint && !useTelegram) {
        showFallback(form, 'Форма временно недоступна. Напишите нам в Telegram — ответим в рабочее время.');
        return;
      }

      if (button) {
        button.disabled = true;
        button.textContent = 'Отправка...';
      }
      setStatus(status, '', '');

      var payload = {
        type: 'site',
        source: 'site',
        name: name && name.value.trim() ? name.value.trim() : 'Аноним',
        phone: phoneOut,
        phone_raw: phoneOut,
        contact: contactOut,
        comment: comment ? comment.value.trim() : '',
        page: location.href,
        referrer: document.referrer,
        consent: true
      };
      UTM_KEYS.forEach(function (key) {
        payload[key] = utm[key] || '';
      });

      if (useWeb3Forms) {
        payload.access_key = cfg.web3formsKey;
        payload.subject = 'Новая заявка с botcraftstudio.ru';
        payload.from_name = 'BotCraft Studio';
        payload.botcheck = '';
      }

      var controller = window.AbortController ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;

      var request;
      if (useTelegram) {
        var lines = [
          'Новая заявка с сайта',
          'Имя: ' + payload.name
        ];
        if (payload.phone) lines.push('Телефон: ' + payload.phone);
        if (payload.contact) lines.push('Контакт: ' + payload.contact);
        if (payload.comment) lines.push('Задача: ' + payload.comment);
        if (payload.page) lines.push('Страница: ' + payload.page);
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'].forEach(function (key) {
          if (payload[key]) lines.push(key + ': ' + payload[key]);
        });
        request = fetch('https://api.telegram.org/bot' + tgToken + '/sendMessage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: tgChat,
            text: lines.join('\n').slice(0, 4000),
            disable_web_page_preview: true
          }),
          signal: controller ? controller.signal : undefined
        }).then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            if (!data.ok) throw new Error(data.description || ('HTTP ' + response.status));
            return data;
          });
        });
      } else {
        request = fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        }).then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            if (!response.ok || data.ok === false || data.success === false) {
              throw new Error(data.error || data.message || ('HTTP ' + response.status));
            }
            return data;
          });
        });
      }

      request
        .then(function () {
          if (timer) clearTimeout(timer);
          track('lead', { form: form.id || 'lead' });
          setStatus(status, 'Заявка принята. Мы свяжемся с вами в рабочее время.', 'success');
          form.reset();
          setTimeout(function () {
            location.href = new URL('thank-you.html', location.href).href;
          }, 1200);
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          track('lead_error');
          showFallback(form, 'Не удалось отправить заявку. Напишите нам в Telegram — ответим в рабочее время.');
        })
        .finally(function () {
          if (button) {
            button.disabled = false;
            button.innerHTML = buttonHTML;
          }
        });
    });
  }

  document.querySelectorAll('form[data-lead-form], #leadForm').forEach(initLeadForm);

  /* Копирование заявки из запасного блока */
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-bc-copy]');
    if (!button) return;
    var form = button.closest('form');
    if (!form) return;
    var name = form.querySelector('[name="name"], #nameInput');
    var phone = form.querySelector('[name="phone"], #phoneInput');
    var contact = form.querySelector('[name="contact"]');
    var text = 'Заявка с сайта botcraftstudio.ru\nИмя: ' + (name ? name.value : '');
    if (phone && phone.value) text += '\nТелефон/контакт: ' + phone.value;
    if (contact && contact.value) text += '\nКонтакт: ' + contact.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        button.textContent = 'Скопировано';
        setTimeout(function () { button.textContent = 'Скопировать заявку'; }, 2000);
      });
    }
  });

  /* ---------- Цели по кликам ---------- */
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (/^tel:/i.test(href)) {
      track('phone_click');
    } else if (/^mailto:/i.test(href)) {
      track('email_click');
    } else if (/t\.me|telegram|tg:\/\//i.test(href)) {
      track('telegram_click');
    }
  }, true);

  /* ---------- Калькулятор ---------- */
  document.addEventListener('bc:calculator-done', function () {
    track('calculator_done');
  });

  /* ---------- Мобильный CTA ---------- */
  function initSticky() {
    if (document.body.dataset.bcSticky === 'off') return;
    if (!document.querySelector('#lead, [data-lead-form]')) return;
    if (document.querySelector('.bc-sticky')) return;

    var leadHref = document.getElementById('lead') ? '#lead' : 'index.html#lead';
    var sticky = document.createElement('div');
    sticky.className = 'bc-sticky';
    sticky.innerHTML =
      '<a href="' + leadHref + '" class="bc-sticky-primary">Обсудить проект</a>' +
      '<button type="button" class="bc-sticky-secondary" data-brief-open>Бриф 20 сек</button>';
    document.body.appendChild(sticky);
    document.body.classList.add('bc-sticky-on');
    applyContacts();
  }

  /* ---------- CTA «Прислать задачу» ---------- */
  var challengeCta = document.querySelector('[data-challenge-cta]');
  if (challengeCta) {
    challengeCta.addEventListener('click', function () {
      var textarea = document.getElementById('commentInput');
      if (!textarea) return;
      if (!textarea.value.trim()) {
        textarea.value = 'Задача, от которой отказались: ';
      }
      setTimeout(function () { textarea.focus({ preventScroll: true }); }, 400);
    });
  }

  /* ---------- Быстрый бриф ---------- */
  (function initBrief() {
    if (document.getElementById('bcBriefTab')) return;
    if (/thank-you\.html$/i.test(location.pathname)) return;

    var tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'bc-brief-tab';
    tab.id = 'bcBriefTab';
    tab.textContent = 'Бриф за 20 сек — без звонка';
    document.body.appendChild(tab);

    var groupsHTML = [
      { key: 'task', label: '1 · Что нужно', options: ['Сайт', 'Telegram-бот', 'CRM', 'AI', 'Реклама', 'Другое'] },
      { key: 'budget', label: '2 · Бюджет', options: ['до 100 тыс', '100–300 тыс', '300 тыс +', 'Пока не знаю'] },
      { key: 'deadline', label: '3 · Срок', options: ['Срочно', '1–2 месяца', 'Планово'] }
    ].map(function (group) {
      return '<div class="bc-brief-group">' +
        '<span class="bc-brief-label">' + group.label + '</span>' +
        '<div class="bc-brief-chips">' +
        group.options.map(function (option) {
          return '<button type="button" class="bc-brief-chip" data-key="' + group.key + '" data-value="' + option + '" aria-pressed="false">' + option + '</button>';
        }).join('') +
        '</div></div>';
    }).join('');

    var root = document.createElement('div');
    root.className = 'bc-brief';
    root.id = 'bcBrief';
    root.hidden = true;
    root.innerHTML =
      '<div class="bc-brief-backdrop" data-brief-close></div>' +
      '<div class="bc-brief-dialog" role="dialog" aria-modal="true" aria-labelledby="bcBriefTitle" tabindex="-1">' +
        '<button type="button" class="bc-brief-x" data-brief-close aria-label="Закрыть">×</button>' +
        '<div id="bcBriefForm">' +
          '<span class="bc-brief-eyebrow">Быстрый бриф</span>' +
          '<h2 id="bcBriefTitle">20 секунд — и мы в курсе</h2>' +
          '<p class="bc-brief-about">Три тапа вместо анкеты. Телефон не обязателен — можно Telegram или e-mail.</p>' +
          '<div class="bc-brief-live" aria-live="polite"><span class="bc-brief-prompt">&gt;</span><span id="bcBriefSummary">выбери, что нужно</span><span class="bc-brief-caret" aria-hidden="true"></span></div>' +
          '<p class="bc-brief-estimate" id="bcBriefEstimate" aria-live="polite" hidden></p>' +
          groupsHTML +
          '<div class="bc-brief-group">' +
            '<label class="bc-brief-label" for="bcBriefContact">4 · Как связаться</label>' +
            '<input class="bc-brief-input" id="bcBriefContact" type="text" placeholder="Телефон, @telegram или e-mail" autocomplete="tel">' +
            '<p class="bc-brief-hint" id="bcBriefHint">Можно без телефона: хватит @telegram или e-mail.</p>' +
          '</div>' +
          '<label class="bc-brief-consent"><input type="checkbox" id="bcBriefConsent"><span>Согласен на обработку данных по <a href="privacy.html" target="_blank" rel="noopener">политике</a></span></label>' +
          '<input type="text" name="company" class="bc-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<div class="bc-brief-actions"><button type="button" class="btn-primary" id="bcBriefSend">Отправить бриф</button><a class="bc-brief-tg" id="bcBriefTg" href="https://t.me/Bot_Craft_StudioBot" target="_blank" rel="noopener">Сразу в Telegram →</a></div>' +
          '<p class="bc-brief-status" id="bcBriefStatus" role="status" aria-live="polite"></p>' +
        '</div>' +
        '<div id="bcBriefDone" class="bc-brief-done" hidden>' +
          '<span class="bc-brief-check" aria-hidden="true">OK</span>' +
          '<h2>Бриф улетел</h2>' +
          '<p>Ответим в течение рабочего дня. Если срочно — напиши в Telegram, там быстрее.</p>' +
          '<div class="bc-brief-done-line" id="bcBriefDoneLine"></div>' +
          '<ol class="bc-brief-next"><li>Ответим по указанному контакту в рабочее время.</li><li>Коротко уточним задачу и ограничения.</li><li>Пришлём смету и срок, зафиксируем в договоре.</li></ol>' +
          '<div class="bc-brief-done-actions"><button type="button" class="btn-primary" id="bcBriefCopyTg">Скопировать и открыть Telegram</button><button type="button" class="btn-secondary" data-brief-close>Закрыть</button></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    var dialog = root.querySelector('.bc-brief-dialog');
    var formView = root.querySelector('#bcBriefForm');
    var doneView = root.querySelector('#bcBriefDone');
    var summary = root.querySelector('#bcBriefSummary');
    var estimate = root.querySelector('#bcBriefEstimate');
    var contact = root.querySelector('#bcBriefContact');
    var consent = root.querySelector('#bcBriefConsent');
    var hp = root.querySelector('input[name="company"]');
    var statusEl = root.querySelector('#bcBriefStatus');
    var sendBtn = root.querySelector('#bcBriefSend');
    var doneLine = root.querySelector('#bcBriefDoneLine');
    var hint = root.querySelector('#bcBriefHint');
    var copyTg = root.querySelector('#bcBriefCopyTg');
    var tg = root.querySelector('#bcBriefTg');
    var tgHref = cfg.telegram || 'https://t.me/Bot_Craft_StudioBot';
    tg.href = tgHref;

    var state = { task: '', budget: '', deadline: '' };
    var lastFocus = null;
    var ESTIMATES = {
      'Сайт': 'от 60 000 ₽ · от 2 недель',
      'Telegram-бот': 'от 90 000 ₽ · от 2 недель',
      'CRM': 'от 95 000 ₽ · от 3 недель',
      'AI': 'от 35 000 ₽ · от 1 недели',
      'Реклама': 'от 30 000 ₽ в месяц',
      'Другое': 'обсудим на созвоне'
    };

    function makeRef() {
      var now = new Date();
      var stamp = String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
      var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      var code = '';
      for (var i = 0; i < 4; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      return 'BC-' + stamp + '-' + code;
    }

    function setStatus(text, type) {
      statusEl.textContent = text || '';
      statusEl.className = 'bc-brief-status' + (type ? ' ' + type : '');
    }

    function updateHint() {
      var raw = (contact.value || '').trim();
      var target = detect(raw);
      if (!raw) {
        hint.textContent = 'Можно без телефона: хватит @telegram или e-mail.';
        hint.className = 'bc-brief-hint';
        return;
      }
      if (!target.ok) {
        hint.textContent = 'Похоже на опечатку: нужен телефон, @telegram или e-mail.';
        hint.className = 'bc-brief-hint error';
        return;
      }
      if (target.phone) {
        hint.textContent = 'Перезвоним один раз, без настойчивых звонков.';
      } else if (target.contact.charAt(0) === '@') {
        hint.textContent = 'Ответим в Telegram — это самый быстрый канал.';
      } else {
        hint.textContent = 'Ответим на e-mail в течение рабочего дня.';
      }
      hint.className = 'bc-brief-hint ok';
    }

    function updateSummary() {
      var parts = [];
      if (state.task) parts.push(state.task.toLowerCase());
      if (state.budget) parts.push(state.budget);
      if (state.deadline) parts.push(state.deadline.toLowerCase());
      var raw = (contact.value || '').trim();
      if (raw) parts.push(raw);
      summary.textContent = parts.length ? parts.join(' · ') : 'выбери, что нужно';
      if (state.task) {
        estimate.textContent = 'Ориентир: ' + (ESTIMATES[state.task] || 'считаем после диагностики');
        estimate.hidden = false;
      } else {
        estimate.hidden = true;
      }
    }

    function reset() {
      state = { task: '', budget: '', deadline: '' };
      root.querySelectorAll('.bc-brief-chip').forEach(function (chip) {
        chip.setAttribute('aria-pressed', 'false');
      });
      contact.value = '';
      consent.checked = false;
      hp.value = '';
      setStatus('');
      formView.hidden = false;
      doneView.hidden = true;
      updateSummary();
      updateHint();
    }

    function open() {
      lastFocus = document.activeElement;
      reset();
      root.hidden = false;
      document.body.classList.add('bc-brief-open');
      setTimeout(function () {
        var first = root.querySelector('.bc-brief-chip');
        if (first) first.focus();
      }, 30);
    }

    function close() {
      root.hidden = true;
      document.body.classList.remove('bc-brief-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function detect(raw) {
      var value = (raw || '').trim();
      var digits = value.replace(/\D/g, '');
      if (digits.length >= 10) return { ok: true, phone: value, contact: '' };
      if (/^@[A-Za-z0-9_]{4,32}$/.test(value)) return { ok: true, phone: '', contact: value };
      if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return { ok: true, phone: '', contact: value };
      return { ok: false };
    }

    tab.addEventListener('click', open);

    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-brief-open]');
      if (!trigger) return;
      event.preventDefault();
      open();
    });

    root.addEventListener('click', function (event) {
      if (event.target.closest('[data-brief-close]')) {
        close();
        return;
      }
      var chip = event.target.closest('.bc-brief-chip');
      if (!chip) return;
      var key = chip.getAttribute('data-key');
      var value = chip.getAttribute('data-value');
      state[key] = state[key] === value ? '' : value;
      root.querySelectorAll('.bc-brief-chip[data-key="' + key + '"]').forEach(function (item) {
        item.setAttribute('aria-pressed', String(!!state[key] && item.getAttribute('data-value') === state[key]));
      });
      updateSummary();
    });

    contact.addEventListener('input', function () {
      updateSummary();
      updateHint();
    });

    contact.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        sendBtn.click();
      }
    });

    sendBtn.addEventListener('click', function () {
      if (hp.value) return;
      if (!state.task) {
        setStatus('Первый тап: выбери, что нужно.', 'error');
        return;
      }
      var target = detect(contact.value);
      if (!target.ok) {
        setStatus('Укажи телефон, @telegram или e-mail — чтобы было куда ответить.', 'error');
        contact.focus();
        return;
      }
      if (!consent.checked) {
        setStatus('Нужно согласие на обработку данных.', 'error');
        consent.focus();
        return;
      }
      if (!cfg.leadEndpoint) {
        setStatus('Бриф временно недоступен. Напиши в Telegram — ответим быстрее.', 'error');
        return;
      }

      var ref = makeRef();
      state.ref = ref;
      var brief = ['Номер: ' + ref, 'Задача: ' + state.task];
      if (state.budget) brief.push('Бюджет: ' + state.budget);
      if (state.deadline) brief.push('Срок: ' + state.deadline);

      var payload = {
        type: 'site',
        source: 'quick-brief',
        name: 'Быстрый бриф',
        phone: target.phone,
        contact: target.contact,
        comment: brief.join('; '),
        page: location.href,
        referrer: document.referrer,
        consent: true
      };
      UTM_KEYS.forEach(function (key) { payload[key] = utm[key] || ''; });

      var controller = window.AbortController ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 12000) : null;
      var label = sendBtn.textContent;
      sendBtn.disabled = true;
      sendBtn.textContent = 'Отправляем…';
      setStatus('');

      fetch(cfg.leadEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            if (!response.ok || data.ok === false) throw new Error(data.error || ('HTTP ' + response.status));
            return data;
          });
        })
        .then(function () {
          if (timer) clearTimeout(timer);
          track('lead', { form: 'quick-brief' });
          doneLine.textContent = ref + ' · ' + [state.task, state.budget, state.deadline].filter(Boolean).join(' · ') + ' · ' + contact.value.trim();
          formView.hidden = true;
          doneView.hidden = false;
          sendBtn.disabled = false;
          sendBtn.textContent = label;
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          track('lead_error');
          setStatus('Не улетело. Напиши в Telegram — там ответим быстрее.', 'error');
          sendBtn.disabled = false;
          sendBtn.textContent = label;
        });
    });

    function copyText(text) {
      function legacyCopy() {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(area);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(legacyCopy);
      }
      legacyCopy();
      return Promise.resolve();
    }

    copyTg.addEventListener('click', function () {
      var text = 'Бриф ' + (state.ref || '') + ' для BotCraft Studio\n' +
        'Задача: ' + state.task +
        (state.budget ? '\nБюджет: ' + state.budget : '') +
        (state.deadline ? '\nСрок: ' + state.deadline : '') +
        '\nКонтакт: ' + contact.value.trim();
      var button = this;
      track('telegram_click');
      window.open(tgHref, '_blank', 'noopener');
      copyText(text).then(function () {
        button.textContent = 'Скопировано — вставь в чат';
        setTimeout(function () { button.textContent = 'Скопировать и открыть Telegram'; }, 2600);
      });
    });

    if (location.hash === '#brief') {
      setTimeout(open, 250);
    }

    document.addEventListener('keydown', function (event) {
      if (root.hidden) return;
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      var focusable = dialog.querySelectorAll('button, a[href], input:not([type="hidden"]), [tabindex]:not([tabindex="-1"])');
      var list = Array.prototype.filter.call(focusable, function (item) {
        return !item.disabled && item.offsetParent !== null;
      });
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  })();

  /* ---------- Передача результата демо в форму ---------- */
  (function initDemoHandoff() {
    if (location.search.indexOf('demo=1') === -1) return;
    var summary = null;
    try {
      summary = sessionStorage.getItem('bc_demo_summary');
      sessionStorage.removeItem('bc_demo_summary');
    } catch (e) {}
    var textarea = document.getElementById('commentInput');
    if (summary && textarea && !textarea.value.trim()) textarea.value = summary;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  })();

  /* ---------- Мобильное меню ---------- */
  (function initNav() {
    var toggle = document.getElementById('navToggle');
    var menu = document.getElementById('mobileMenu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      toggle.classList.toggle('active', open);
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if ('inert' in menu) menu.inert = !open;
      document.body.classList.toggle('nav-open', open);
    }

    setOpen(false);
    toggle.addEventListener('click', function () {
      setOpen(!menu.classList.contains('open'));
    });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  })();

  initDraftHero();
  initProcessPulse();
  initOdometerStats();
  applyContacts();
  initSticky();
})();
