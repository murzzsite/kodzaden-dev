const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/6QUFLBU8JV';

(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  // год
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // шапка
  const header = $('#header');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // бургер
  const burger = $('#burger');
  const nav = $('#nav');
  const setNav = open => {
    burger?.setAttribute('aria-expanded', String(open));
    nav?.classList.toggle('is-open', open);
  };
  burger?.addEventListener('click', () => setNav(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });

  // ===== появление на загрузке =====
  const ready = () => root.classList.add('ready');
  if (document.readyState === 'complete') requestAnimationFrame(ready);
  else window.addEventListener('load', () => requestAnimationFrame(ready));
  setTimeout(ready, 1800);

  // ===== входы по скроллу =====
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });

  // ступенчатая задержка у соседних плиток
  $$('.board, .split__r, .faq').forEach(group => {
    $$(':scope > [data-reveal], :scope > fieldset[data-reveal], :scope > article[data-reveal]', group)
      .forEach((el, i) => el.style.setProperty('--i', i % 4));
  });
  $$('[data-reveal], .xl, .lg, .mosaic, .foot__mark, .faq__band').forEach(el => io.observe(el));
  // страховка: если скрипт отработал не полностью, контент не прячется
  setTimeout(() => $$('[data-reveal]').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 2500);

  // ===== чат в hero: печатает по очереди =====
  const chat = $('#chat');
  if (chat) {
    const msgs = $$('.msg', chat);
    if (reduce) msgs.forEach(m => m.classList.add('show'));
    else {
      const play = async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        await wait(1500);
        for (const m of msgs) {
          const dots = document.createElement('span');
          dots.className = 'dots';
          dots.innerHTML = '<i></i><i></i><i></i>';
          m.classList.add('show', 'typing');
          m.appendChild(dots);
          await wait(m.classList.contains('msg--out') ? 900 : 650);
          dots.remove();
          m.classList.remove('typing');
          await wait(520);
        }
      };
      play();
    }
  }

  // ===== таблица парсинга: цены «обновляются» =====
  const rows = $$('.svc-parsing tbody tr');
  if (rows.length && !reduce) {
    const vals = [[31490, 30990], [5200, 5450], [2890, 2690], [3100, 3100]];
    let k = 0;
    setInterval(() => {
      const i = k++ % rows.length;
      const tr = rows[i];
      const delta = [-300, -100, 100, 200, -200][Math.floor(Math.random() * 5)];
      vals[i][1] = Math.max(500, vals[i][1] + delta);
      const cells = tr.children;
      cells[2].textContent = fmt(vals[i][1]);
      cells[2].classList.toggle('dn', vals[i][1] < vals[i][0]);
      tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash');
    }, 2600);
  }

  // ===== счётчики =====
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      countIO.unobserve(el);
      const target = parseInt(el.dataset.target, 10);
      if (Number.isNaN(target) || reduce || target === 0) { el.textContent = target; return; }
      const dur = 1300, t0 = performance.now();
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });
  $$('[data-target]').forEach(el => countIO.observe(el));

  // ===== часы: стрелки идут к времени =====
  const clockIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const tile = e.target;
      clockIO.unobserve(tile);
      const [h, m] = tile.dataset.clock.split(':').map(Number);
      const hh = $('.hh', tile), hm = $('.hm', tile), dg = $('.digital', tile);
      const aH = (h % 12) * 30 + m * 0.5;
      const aM = m * 6 + 720;
      if (reduce) { hh.style.setProperty('--a', aH + 'deg'); hm.style.setProperty('--a', aM + 'deg'); return; }
      requestAnimationFrame(() => {
        hh.style.setProperty('--a', aH + 'deg');
        hm.style.setProperty('--a', aM + 'deg');
      });
      // цифры тикают вслед за стрелками
      const total = h * 60 + m, t0 = performance.now(), dur = 1900;
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur);
        const e2 = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const cur = Math.round(total * e2);
        dg.textContent = Math.floor(cur / 60) + ':' + String(cur % 60).padStart(2, '0');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.45 });
  $$('[data-clock]').forEach(el => {
    if (reduce) { /* финальное состояние без движения */ }
    clockIO.observe(el);
  });

  // ===== параллакс hero-фото при скролле =====
  const heroImg = $('.t-photo img');
  if (heroImg && !reduce) {
    let ticking = false;
    const upd = () => {
      const y = Math.min(window.scrollY, 900);
      heroImg.style.translate = `0 ${y * 0.06}px`;
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  }

  // ===== прайс-доска: считаем заказ =====
  const items = $$('#priceForm input[type="checkbox"]');
  const orderEl = $('#order');
  const sumEl = $('#orderSum');
  const cntEl = $('#orderCnt');
  const task = $('#taskField');
  const word = n => { const a = n % 10, b = n % 100; return b > 10 && b < 20 ? 'задач' : a === 1 ? 'задача' : a >= 2 && a <= 4 ? 'задачи' : 'задач'; };
  let selectedText = '';
  const recalc = () => {
    const on = items.filter(i => i.checked);
    const sum = on.reduce((s, i) => s + Number(i.dataset.p), 0);
    orderEl.classList.toggle('has', on.length > 0);
    if (!on.length) {
      sumEl.textContent = 'Выберите задачи';
      cntEl.textContent = 'Отметьте задачи в прайсе или опишите свою';
    } else {
      sumEl.textContent = 'от ' + fmt(sum) + ' ₽';
      cntEl.textContent = on.length + ' ' + word(on.length) + ' · итоговую цену назовём бесплатно и зафиксируем';
      sumEl.classList.remove('bump'); void sumEl.offsetWidth; sumEl.classList.add('bump');
    }
    selectedText = on.length
      ? 'Выбрано в прайсе: ' + on.map(i => i.value).join('; ') + '. Ориентир: от ' + fmt(sum) + ' ₽.'
      : '';
  };
  items.forEach(i => i.addEventListener('change', recalc));
  recalc();
  $('#orderGo')?.addEventListener('click', () => {
    if (!task || !selectedText) return;
    const base = task.value.replace(/Выбрано в прайсе:[\s\S]*$/, '').trim();
    task.value = (base ? base + '\n\n' : '') + selectedText;
  });

  // ===== маска телефона не навязываем: поле «Telegram или телефон» свободное =====

  // ===== форма → Cloudflare Worker → Telegram =====
  const form = $('#leadForm');
  const msg = $('#formMsg');
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const orig = btn.textContent;
    const payload = {};
    new FormData(form).forEach((v, k) => { payload[k] = v; });
    if (payload._gotcha) return;
    delete payload.consent;

    const say = (t, ok) => { msg.hidden = false; msg.textContent = t; msg.style.color = ok ? 'var(--ink)' : '#b00020'; };
    if (!payload.name || !payload.contact) { say('Заполните имя и Telegram или телефон — так мы сможем ответить.', false); return; }
    if (!form.elements.consent.checked) { say('Нужно согласие на обработку персональных данных.', false); return; }

    btn.disabled = true;
    btn.textContent = 'Отправляем…';
    try {
      const resp = await fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      btn.textContent = 'Заявка отправлена';
      say('Спасибо! Ответим в течение дня, обычно — за пару часов.', true);
      form.reset();
    } catch (err) {
      console.error(err);
      btn.textContent = 'Не отправилось, попробуйте ещё раз';
      say('Не получилось отправить. Напишите нам в Telegram: @kodzaden_bot', false);
    } finally {
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 3500);
    }
  });

  // ===== плавный скролл до якорей (с учётом шапки) =====
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href.length <= 1) return;
      const target = $(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
