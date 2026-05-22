/* ===============================================
   Studio Folio — main script
   - No external dependencies
   - Reveal on scroll (IntersectionObserver)
   - Sticky nav state, active link highlight
   - Mobile menu
   - Language toggle (UZ → RU → EN cycle)
   - Magnetic buttons + cursor label
   - Live time, footer year
   =============================================== */

(function(){
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* -------- Footer year -------- */
  const yearEl = document.getElementById('ftYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* -------- Live time (Tashkent UTC+5) -------- */
  const timeEl = document.getElementById('liveTime');
  if (timeEl){
    const tick = () => {
      const d = new Date();
      const utc = d.getTime() + d.getTimezoneOffset() * 60000;
      const tsh = new Date(utc + 5 * 3600000);
      const hh = String(tsh.getHours()).padStart(2, '0');
      const mm = String(tsh.getMinutes()).padStart(2, '0');
      timeEl.textContent = `${hh}:${mm}`;
    };
    tick();
    setInterval(tick, 30000);
  }

  /* -------- Nav scroll state + active link -------- */
  const nav = document.getElementById('nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const sections = navLinks
    .map(a => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
    .filter(s => s.el);

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (nav) nav.classList.toggle('scrolled', y > 40);

      const probe = y + 140;
      let active = null;
      for (const s of sections){
        if (s.el.offsetTop <= probe && s.el.offsetTop + s.el.offsetHeight > probe){
          active = s.link;
          break;
        }
      }
      navLinks.forEach(l => l.classList.toggle('active', l === active));
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* -------- Mobile menu -------- */
  const burger = document.getElementById('burger');
  const mobileMenu = document.getElementById('mobileMenu');
  const setMenu = (open) => {
    if (!burger || !mobileMenu) return;
    burger.classList.toggle('open', open);
    mobileMenu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger){
    burger.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
  }
  if (mobileMenu){
    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* -------- Language toggle (cycle UZ → RU → EN) -------- */
  const I18N = {
    uz: {
      'nav.work': 'Loyihalar',
      'nav.studio': 'Studiya',
      'nav.process': 'Jarayon',
      'nav.contact': 'Aloqa',
      'status': 'Q2 / 2026 — bo\u2019sh',
    },
    ru: {
      'nav.work': 'Работы',
      'nav.studio': 'Студия',
      'nav.process': 'Процесс',
      'nav.contact': 'Контакт',
      'status': 'Q2 / 2026 — открыт',
    },
    en: {
      'nav.work': 'Work',
      'nav.studio': 'Studio',
      'nav.process': 'Process',
      'nav.contact': 'Contact',
      'status': 'Q2 / 2026 — open',
    }
  };
  // Lightweight: this v2 keeps copy in EN as the visual style is editorial English-first.
  // The toggle stays for the nav labels + status pill only, leaving body text intact.
  const langOrder = ['uz', 'ru', 'en'];
  let currentLangIdx = 0;
  const langBtn = document.getElementById('langToggle');
  const applyLang = (code) => {
    const dict = I18N[code]; if (!dict) return;
    document.querySelectorAll('.nav-links a').forEach((a, i) => {
      const keys = ['nav.work','nav.studio','nav.process','nav.contact'];
      if (dict[keys[i]]) a.textContent = dict[keys[i]];
    });
    document.querySelectorAll('.mobile-menu .mm-inner > a').forEach((a, i) => {
      const keys = ['nav.work','nav.studio','nav.process','nav.contact'];
      if (dict[keys[i]]) a.textContent = dict[keys[i]];
    });
    const statusText = document.querySelector('.status-pill span:last-child');
    if (statusText && dict.status) statusText.textContent = dict.status;
    if (langBtn) langBtn.querySelector('.lang-current').textContent = code.toUpperCase();
    document.documentElement.lang = code;
    try { localStorage.setItem('folio.lang', code); } catch(e){}
  };
  if (langBtn){
    // Restore previous selection
    let saved = null;
    try { saved = localStorage.getItem('folio.lang'); } catch(e){}
    if (saved && I18N[saved]){
      currentLangIdx = langOrder.indexOf(saved);
      applyLang(saved);
    }
    langBtn.addEventListener('click', () => {
      currentLangIdx = (currentLangIdx + 1) % langOrder.length;
      applyLang(langOrder[currentLangIdx]);
    });
  }

  /* -------- Reveal on scroll -------- */
  if ('IntersectionObserver' in window && !reduced){
    const wordObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting){
          const target = entry.target;
          // Stagger words inside the same line
          const siblings = Array.from(target.parentElement.querySelectorAll('.reveal-word'));
          const idx = siblings.indexOf(target);
          target.style.transitionDelay = (idx * 0.06) + 's';
          target.classList.add('in');
          wordObserver.unobserve(target);
        }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -10% 0px' });

    document.querySelectorAll('.reveal-word').forEach(el => wordObserver.observe(el));

    const blockObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting){
          entry.target.classList.add('in');
          blockObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    document.querySelectorAll('.reveal').forEach(el => blockObserver.observe(el));
  } else {
    document.querySelectorAll('.reveal-word, .reveal').forEach(el => el.classList.add('in'));
  }

  /* -------- Magnetic buttons + cursor label (desktop only) -------- */
  if (fine && !reduced){
    const cursorLabel = document.getElementById('cursorLabel');

    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => {
        if (!cursorLabel) return;
        cursorLabel.textContent = el.dataset.cursor;
        cursorLabel.classList.add('show');
      });
      el.addEventListener('mouseleave', () => {
        if (!cursorLabel) return;
        cursorLabel.classList.remove('show');
      });
    });
    if (cursorLabel){
      window.addEventListener('mousemove', e => {
        cursorLabel.style.left = e.clientX + 'px';
        cursorLabel.style.top = (e.clientY - 24) + 'px';
      }, { passive: true });
    }

    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        btn.style.transform = `translate(${x * 0.18}px, ${y * 0.25}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* -------- Smooth anchor scroll with offset (sticky nav aware) -------- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href.length > 1 && document.querySelector(href)){
        e.preventDefault();
        const target = document.querySelector(href);
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

})();
