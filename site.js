/*
  BotCraft Studio — общий скрипт сайта.
  Что делает:
  - подключает Яндекс.Метрику на страницах, где её нет;
  - подставляет e-mail из site-config.js;
  - отправляет формы с согласием, UTM и yclid;
  - считает цели lead / lead_error / calculator_done / email_click / phone_click / telegram_click;
  - добавляет мобильную кнопку «Обсудить проект»;
  - показывает запасной канал связи, если форма недоступна.
*/
(function () {
  'use strict';

  window.BC_SITE_JS_VERSION = '20261225d';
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

      /* Автозаполнение браузера иногда заполняет скрытое поле «Компания» — не блокируем заявку молча.
         Человеку поле не видно, поэтому игнорируем его и отправляем заявку. */
      if (honeypot && honeypot.value) {
        try { track('lead_hp_ignored'); } catch (e) {}
        honeypot.value = '';
      }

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
        showFallback(form, 'Форма временно недоступна. Напишите в Telegram: @Bot_Craft_Studio — ответим в рабочее время.');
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
      var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;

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
          /* запасной путь для мобильной сети: пробуем отправить ещё раз через sendBeacon */
          try {
            if (navigator.sendBeacon && endpoint) {
              var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
              if (navigator.sendBeacon(endpoint, blob)) {
                track('lead', { form: form.id || 'lead', fallback: 'beacon' });
                setStatus(status, 'Заявка принята. Мы свяжемся с вами в рабочее время.', 'success');
                form.reset();
                setTimeout(function () { location.href = new URL('thank-you.html', location.href).href; }, 1200);
                return;
              }
            }
          } catch (e) {}
          track('lead_error');
          showFallback(form, 'Не удалось отправить заявку. Напишите в Telegram: @Bot_Craft_Studio — ответим в рабочее время.');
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
    if (window.bcCalcGoalSent) return;
    window.bcCalcGoalSent = true;
    track('calculator_done', { form: 'calculator' });
  });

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


  /* ---------- Якорные ссылки: плавный скролл даже если hash уже установлен (bc-anchor-fix) ---------- */
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var href = link.getAttribute('href');
    if (!href || href === '#' || href.length < 2) return;
    if (link.hasAttribute('data-bc-copy')) return;
    var target = null;
    try { target = document.querySelector(href); } catch (e) { return; }
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try { history.replaceState(null, '', href); } catch (e) { location.hash = href; }
  }, false);

  initDraftHero();
  initProcessPulse();
  applyContacts();
})();
