(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: (k) => { try { localStorage.removeItem(k); } catch {} },
  };
  const root = document.documentElement;

  /* ---------- Dark / light mode ---------- */
  const themeBtn = $('#theme-toggle-button');
  const applyMode = (dark) => {
    root.classList.toggle('dark', dark);
    themeBtn?.setAttribute('aria-pressed', String(dark));
  };
  applyMode(store.get('mode') ? store.get('mode') === 'dark' : true);
  themeBtn?.addEventListener('click', () => {
    const dark = !root.classList.contains('dark');
    applyMode(dark);
    store.set('mode', dark ? 'dark' : 'light');
  });

  /* ---------- Navbar: active link follows scroll position ---------- */
  const navLinks = $$('.nav-links a[href^="#"]');
  const spy = navLinks
    .map((a) => ({ a, sec: $(a.getAttribute('href')) }))
    .filter((x) => x.sec);
  const updateActive = () => {
    const y = window.scrollY + 140;
    let current = spy[0];
    spy.forEach((x) => { if (x.sec.offsetTop <= y) current = x; });
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) current = spy[spy.length - 1];
    navLinks.forEach((a) => {
      const on = a === current.a;
      a.classList.toggle('active', on);
      on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();

  /* ---------- Scroll to top ---------- */
  const topBtn = $('#scroll-to-top');
  const onScroll = () => {
    const show = window.scrollY > 500;
    topBtn?.classList.toggle('is-visible', show);
    topBtn?.classList.toggle('opacity-0', !show);
    topBtn?.classList.toggle('invisible', !show);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  topBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Settings: fonts + theme colors ---------- */
  const sidebar = $('#settings-sidebar');
  const toggle = $('#settings-toggle');
  const setSidebar = (open) => {
    sidebar.classList.toggle('is-open', open);
    sidebar.classList.toggle('translate-x-full', !open);
    sidebar.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle?.addEventListener('click', () => setSidebar(!sidebar.classList.contains('is-open')));
  $('#close-settings')?.addEventListener('click', () => setSidebar(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setSidebar(false); });

  const FONTS = ['alexandria', 'tajawal', 'cairo'];
  const applyFont = (name) => {
    FONTS.forEach((f) => document.body.classList.remove('font-' + f));
    document.body.classList.add('font-' + name);
    $$('.font-option').forEach((b) => {
      const on = b.dataset.font === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
  };
  $$('.font-option').forEach((b) =>
    b.addEventListener('click', () => { applyFont(b.dataset.font); store.set('font', b.dataset.font); })
  );

  // [primary, secondary, accent]
  const PALETTES = [
    ['#6366f1', '#8b5cf6', '#ec4899'], // indigo (default)
    ['#10b981', '#14b8a6', '#06b6d4'], // emerald
    ['#f43f5e', '#ec4899', '#f97316'], // rose
    ['#f59e0b', '#f97316', '#ef4444'], // amber
    ['#0ea5e9', '#3b82f6', '#6366f1'], // sky
    ['#14b8a6', '#22c55e', '#84cc16'], // teal
    ['#d946ef', '#a855f7', '#6366f1'], // fuchsia
    ['#ef4444', '#f97316', '#eab308'], // red
  ];
  const grid = $('#theme-colors-grid');
  const applyPalette = (i) => {
    const [p, s, a] = PALETTES[i];
    root.style.setProperty('--color-primary', p);
    root.style.setProperty('--color-secondary', s);
    root.style.setProperty('--color-accent', a);
    $$('.color-swatch', grid).forEach((el, n) => el.classList.toggle('active', n === i));
  };
  PALETTES.forEach(([p, s], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color-swatch';
    b.style.background = `linear-gradient(135deg, ${p}, ${s})`;
    b.setAttribute('aria-label', 'لون الثيم ' + (i + 1));
    b.addEventListener('click', () => { applyPalette(i); store.set('palette', i); });
    grid?.appendChild(b);
  });

  const savedPalette = parseInt(store.get('palette') ?? '0', 10);
  applyPalette(Number.isNaN(savedPalette) ? 0 : savedPalette);
  applyFont(store.get('font') || 'tajawal');

  $('#reset-settings')?.addEventListener('click', () => {
    ['palette', 'font', 'mode'].forEach(store.del);
    applyPalette(0); applyFont('tajawal'); applyMode(true);
  });

  /* ---------- Portfolio filter ---------- */
  const filters = $$('.portfolio-filter');
  const items = $$('.portfolio-item');
  filters.forEach((btn) =>
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      filters.forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      items.forEach((el) => {
        const match = f === 'all' || el.dataset.category === f;
        if (match) {
          el.style.display = '';
          requestAnimationFrame(() => el.classList.remove('is-hiding'));
        } else {
          el.classList.add('is-hiding');
          setTimeout(() => { if (el.classList.contains('is-hiding')) el.style.display = 'none'; }, 350);
        }
      });
    })
  );

  /* ---------- Testimonials carousel (RTL) ---------- */
  const track = $('#testimonials-carousel');
  if (track) {
    const cards = $$('.testimonial-card', track);
    const dots = $$('.carousel-indicator');
    let index = 0, timer;
    const perView = () => (innerWidth >= 1024 ? 3 : innerWidth >= 640 ? 2 : 1);
    const maxIndex = () => Math.max(0, cards.length - perView());
    const render = () => {
      index = Math.min(Math.max(index, 0), maxIndex());
      track.style.transform = `translateX(${index * (100 / perView())}%)`; // RTL: positive = next
      const active = Math.round((index / (maxIndex() || 1)) * (dots.length - 1));
      dots.forEach((d, i) => d.setAttribute('aria-selected', String(i === active)));
    };
    const go = (n) => { index = n > maxIndex() ? 0 : n < 0 ? maxIndex() : n; render(); };
    const start = () => { clearInterval(timer); timer = setInterval(() => go(index + 1), 5000); };
    $('#next-testimonial')?.addEventListener('click', () => { go(index + 1); start(); });
    $('#prev-testimonial')?.addEventListener('click', () => { go(index - 1); start(); });
    dots.forEach((d, i) =>
      d.addEventListener('click', () => {
        index = Math.round((i / (dots.length - 1)) * maxIndex()); render(); start();
      })
    );
    addEventListener('resize', render);
    track.addEventListener('mouseenter', () => clearInterval(timer));
    track.addEventListener('mouseleave', start);
    render(); start();
  }

  /* ---------- Custom selects ---------- */
  const selects = $$('.custom-select');
  const closeAll = (except) =>
    selects.forEach((s) => {
      if (s === except) return;
      s.setAttribute('aria-expanded', 'false');
      s.parentElement.querySelector('.custom-options').classList.add('hidden');
    });
  selects.forEach((sel) => {
    const list = sel.parentElement.querySelector('.custom-options');
    const label = sel.querySelector('.selected-text');
    const toggleList = () => {
      const open = sel.getAttribute('aria-expanded') !== 'true';
      closeAll(sel);
      sel.setAttribute('aria-expanded', String(open));
      list.classList.toggle('hidden', !open);
    };
    sel.addEventListener('click', toggleList);
    sel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleList(); }
      if (e.key === 'Escape') closeAll();
    });
    $$('.custom-option', list).forEach((opt) =>
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        $$('.custom-option', list).forEach((o) => o.setAttribute('aria-selected', String(o === opt)));
        label.textContent = opt.dataset.value;
        sel.dataset.value = opt.dataset.value;
        sel.classList.add('has-value');
        closeAll();
      })
    );
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.custom-select-wrapper')) closeAll(); });

  /* ---------- Contact form ---------- */
  const form = $('form[aria-label="نموذج التواصل"]');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    selects.forEach((s) => (data[s.dataset.name] = s.dataset.value || ''));
    console.log('Form data:', data); // TODO: ابعت البيانات لـ API أو Formspree/EmailJS
    let msg = $('.form-status', form);
    if (!msg) { msg = document.createElement('p'); msg.className = 'form-status'; msg.setAttribute('role', 'status'); form.appendChild(msg); }
    msg.textContent = 'تم إرسال رسالتك بنجاح، هرد عليك قريب.';
    form.reset();
    selects.forEach((s) => {
      delete s.dataset.value; s.classList.remove('has-value');
      s.querySelector('.selected-text').textContent = s.dataset.name === 'budget' ? 'اختر الميزانية' : 'اختر نوع المشروع';
    });
  });
})();