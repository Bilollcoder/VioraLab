/* =================================================================
   ATELIER — premium portfolio script
   - Lenis smooth scroll
   - GSAP + ScrollTrigger orchestration
   - WebGL hero (shader-based liquid blob)
   - 3D stack scene (floating geometries with mouse parallax)
   - Magnetic cursor (morph + label)
   - Kinetic typography (split chars, line reveal)
   ================================================================= */

(function(){
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $  = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* =============================================
     LOADER
     ============================================= */
  const loader = $('#loader');
  const loaderDigits = $('#loaderDigits');
  const loaderBar = $('#loaderBar');
  const loaderStatus = $('#loaderStatus');
  const statusList = ['Initializing engine', 'Compiling shaders', 'Loading scene', 'Tuning typography', 'Ready'];

  let loaderProgress = 0;
  let loaderDone = false;
  let loaderInterval = null;

  function dismissLoader(){
    if (loaderDone) return;
    loaderDone = true;
    // Stop the progress driver (covers the 6s safety branch)
    if (loaderInterval) clearInterval(loaderInterval);
    document.body.classList.remove('is-loading');
    if (window.gsap){
      gsap.to(loader, {
        y: '-101%',
        duration: 1.0,
        ease: 'power3.inOut',
        onComplete: () => {
          if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
          startHeroAnimation();
          startStackScene();
          checkDeepLink();
        }
      });
    } else {
      loader.style.transition = 'transform .9s cubic-bezier(.7,0,.3,1)';
      loader.style.transform = 'translateY(-101%)';
      setTimeout(() => {
        if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
        startHeroAnimation();
        startStackScene();
        checkDeepLink();
      }, 900);
    }
  }

  // Drive the loader animation
  loaderInterval = setInterval(() => {
    loaderProgress += Math.random() * 14 + 6;
    if (loaderProgress >= 100) loaderProgress = 100;
    if (loaderDigits) loaderDigits.textContent = String(Math.floor(loaderProgress)).padStart(3, '0');
    if (loaderBar) loaderBar.style.width = loaderProgress + '%';
    const idx = Math.min(statusList.length - 1, Math.floor(loaderProgress / 22));
    if (loaderStatus) loaderStatus.textContent = statusList[idx];
    if (loaderProgress >= 100){
      clearInterval(loaderInterval);
      setTimeout(dismissLoader, 320);
    }
  }, 70);
  // Hard safety
  setTimeout(dismissLoader, 6000);

  /* =============================================
     LENIS SMOOTH SCROLL
     ============================================= */
  let lenis = null;
  if (window.Lenis && !reduced){
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      smoothTouch: false,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    function raf(time){
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (window.gsap && window.ScrollTrigger){
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* =============================================
     CURSOR (desktop only)
     ============================================= */
  const cursor = $('#cursor');
  const cursorRing = cursor ? cursor.querySelector('.cursor-ring') : null;
  const cursorDot = cursor ? cursor.querySelector('.cursor-dot') : null;
  const cursorText = $('#cursorText');

  if (fine && !reduced && cursor){
    document.body.classList.add('has-cursor');

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my, dx = mx, dy = my;
    let tx = mx, ty = my;

    document.addEventListener('mousemove', e => {
      mx = e.clientX;
      my = e.clientY;
      if (cursorDot){
        cursorDot.style.transform = `translate(${mx - 3}px, ${my - 3}px)`;
      }
    }, { passive: true });

    function loop(){
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      tx += (mx - tx) * 0.22;
      ty += (my - ty) * 0.22;
      if (cursorRing) cursorRing.style.transform = `translate(${rx - 18}px, ${ry - 18}px)`;
      if (cursorText) cursorText.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    }
    loop();
  } else if (cursor){
    cursor.style.display = 'none';
  }

  /* =============================================
     NAV — scrolled state + active link
     ============================================= */
  const nav = $('#nav');
  const navLinks = $$('.nav-links a');
  const sections = navLinks
    .map(a => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
    .filter(s => s.el);

  let navTicking = false;
  function navUpdate(){
    if (navTicking) return;
    navTicking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (nav) nav.classList.toggle('scrolled', y > 50);

      // Progress bar
      const progressBar = $('#progressBar');
      if (progressBar){
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? (y / max) * 100 : 0;
        progressBar.style.width = p + '%';
      }

      const probe = y + 140;
      let active = null;
      for (const s of sections){
        if (s.el.offsetTop <= probe && s.el.offsetTop + s.el.offsetHeight > probe){
          active = s.link;
          break;
        }
      }
      navLinks.forEach(l => l.classList.toggle('active', l === active));
      navTicking = false;
    });
  }
  window.addEventListener('scroll', navUpdate, { passive: true });
  navUpdate();

  /* =============================================
     CLOCK
     ============================================= */
  const navClock = $('#navClock');
  function tick(){
    if (!navClock) return;
    const d = new Date();
    const utc = d.getTime() + d.getTimezoneOffset() * 60000;
    const tsh = new Date(utc + 5 * 3600000);
    const hh = String(tsh.getHours()).padStart(2, '0');
    const mm = String(tsh.getMinutes()).padStart(2, '0');
    navClock.textContent = `${hh}:${mm}`;
  }
  tick();
  setInterval(tick, 30000);

  // Footer year
  const yearEl = $('#ftYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* =============================================
     MOBILE MENU
     ============================================= */
  const burger = $('#burger');
  const mobileMenu = $('#mobileMenu');
  function setMenu(open){
    if (!burger || !mobileMenu) return;
    burger.classList.toggle('open', open);
    mobileMenu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis){ open ? lenis.stop() : lenis.start(); }
  }
  if (burger){
    burger.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
  }
  if (mobileMenu){
    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* =============================================
     HERO ANIMATION (kinetic typography)
     ============================================= */
  function startHeroAnimation(){
    // CSS fallback handles char rise without GSAP. If GSAP is missing, we still
    // animate the supporting elements with native transitions.
    if (!window.gsap){
      // Mark ready so CSS keyframes can play (chars rise)
      document.body.classList.remove('js-ready');
      // Animate stat counters with vanilla
      $$('.stat-num[data-count]').forEach(el => {
        const target = parseInt(el.dataset.count, 10) || 0;
        const dur = 1600;
        const start = performance.now();
        function step(t){
          const p = Math.min(1, (t - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.floor(target * eased)).padStart(2, '0');
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = String(target).padStart(2, '0');
        }
        requestAnimationFrame(step);
      });
      return;
    }

    const heroChars = $$('.hero-title .char');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(heroChars, {
      y: '0%',
      duration: 1.1,
      stagger: 0.04,
    });
    tl.from('.hero-tag', { y: 20, opacity: 0, duration: 0.8 }, '-=0.6');
    tl.from('.hero-bio p', { y: 30, opacity: 0, duration: 0.9 }, '-=0.7');
    tl.from('.hero-stats .stat', { y: 30, opacity: 0, duration: 0.7, stagger: 0.08 }, '-=0.7');
    tl.from('.hero-scroll', { opacity: 0, y: -10, duration: 0.6 }, '-=0.4');
    tl.from('.nav', { y: -30, opacity: 0, duration: 0.8 }, '-=1.4');

    // Stat counters
    $$('.stat-num[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count, 10) || 0;
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 1.6,
        delay: 0.6,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = String(Math.floor(obj.val)).padStart(2, '0');
        }
      });
    });
  }

  /* =============================================
     SCROLL ANIMATIONS (split + reveal)
     ============================================= */
  if (window.gsap && window.ScrollTrigger){
    // Tag body so CSS fallback animations are disabled and GSAP takes over
    document.body.classList.add('js-ready');
    gsap.registerPlugin(ScrollTrigger);

    // Split sec-titles & similar into chars
    $$('[data-split]').forEach(el => {
      const html = el.innerHTML;
      const wrapped = wrapChars(html);
      el.innerHTML = wrapped;
    });

    // Reveal split chars on scroll
    $$('[data-split]').forEach(el => {
      const chars = el.querySelectorAll('.split-char');
      gsap.set(chars, { y: '110%' });
      gsap.to(chars, {
        y: '0%',
        duration: 1,
        ease: 'power3.out',
        stagger: 0.018,
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
        }
      });
    });

    // Generic reveal blocks
    $$('[data-reveal]').forEach(el => {
      gsap.set(el, { y: 40, opacity: 0 });
      gsap.to(el, {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
        }
      });
    });

    // Project cards fade-up
    $$('.proj').forEach(el => {
      gsap.from(el, {
        y: 60,
        opacity: 0,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%' }
      });
    });

    // Process steps slide-in
    $$('.proc-list > li').forEach(el => {
      gsap.from(el, {
        x: -30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });

    // FAQ items fade-up (per item, staggered)
    $$('.faq-item').forEach(el => {
      gsap.from(el, {
        y: 20,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 92%' }
      });
    });

    // Stack columns reveal in waves
    $$('.stack-col').forEach((el, i) => {
      gsap.from(el, {
        y: 30,
        opacity: 0,
        duration: 0.7,
        delay: (i % 3) * 0.08,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.stack-cols', start: 'top 80%' }
      });
    });

    // Page-wipe between major sections — inject a thin animated strip
    const wipeSections = $$('.work, .atelier, .stack-3d, .process, .pricing, .testi, .faq, .contact');
    wipeSections.forEach(sec => {
      if (sec.querySelector('.section-wipe')) return;
      const stripe = document.createElement('div');
      stripe.className = 'section-wipe';
      stripe.setAttribute('aria-hidden', 'true');
      sec.style.position = sec.style.position || 'relative';
      sec.prepend(stripe);
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 85%',
        once: true,
        onEnter: () => stripe.classList.add('is-active'),
      });
    });
  }

  function wrapChars(html){
    // Wrap each non-tag character; preserve element tags
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const walker = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(node => {
      const text = node.nodeValue;
      const frag = document.createDocumentFragment();
      for (const ch of text){
        if (ch === ' '){
          frag.appendChild(document.createTextNode(' '));
        } else {
          const span = document.createElement('span');
          span.className = 'split-char';
          span.style.display = 'inline-block';
          span.style.transform = 'translateY(110%)';
          span.style.willChange = 'transform';
          span.textContent = ch;
          frag.appendChild(span);
        }
      }
      node.parentNode.replaceChild(frag, node);
    });
    return tmp.innerHTML;
  }

  /* =============================================
     INITIAL CURSOR + MAGNET WIRING
     ============================================= */
  attachCursorTargets(document);
  attachMagnets(document);

  /* =============================================
     HERO WEBGL — liquid noise blob shader
     ============================================= */
  const heroCanvas = $('#heroCanvas');

  function initHeroShader(){
    if (!heroCanvas || !window.THREE || reduced) return;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas: heroCanvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const parent = heroCanvas.parentElement;
      let W = parent.offsetWidth, H = parent.offsetHeight;
      renderer.setSize(W, H);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      // GLSL shader: animated metaball-like field with grain
      const themeColors = {
        dark:  { a: '#ff4d2e', b: '#7c5cff', bg: '#0a0a0b' },
        light: { a: '#d63915', b: '#b8550a', bg: '#f5f1e8' },
      };
      function currentTheme(){
        return document.documentElement.getAttribute('data-theme') || 'dark';
      }
      const initial = themeColors[currentTheme()] || themeColors.dark;

      const uniforms = {
        uTime:       { value: 0 },
        uMouse:      { value: new THREE.Vector2(0.5, 0.5) },
        uRes:        { value: new THREE.Vector2(W, H) },
        uColorA:     { value: new THREE.Color(initial.a) },
        uColorB:     { value: new THREE.Color(initial.b) },
        uColorBg:    { value: new THREE.Color(initial.bg) },
      };

      // React to theme changes — smooth tween between palettes
      document.addEventListener('theme:change', (e) => {
        const t = themeColors[e.detail.theme] || themeColors.dark;
        if (window.gsap){
          const ca = uniforms.uColorA.value;
          const cb = uniforms.uColorB.value;
          const cBg = uniforms.uColorBg.value;
          const ta = new THREE.Color(t.a);
          const tb = new THREE.Color(t.b);
          const tBg = new THREE.Color(t.bg);
          const proxy = { x: 0 };
          gsap.to(proxy, {
            x: 1, duration: 0.6, ease: 'power2.out',
            onUpdate: () => {
              ca.lerpColors(uniforms.uColorA.value.clone(), ta, 0.15);
              cb.lerpColors(uniforms.uColorB.value.clone(), tb, 0.15);
              cBg.lerpColors(uniforms.uColorBg.value.clone(), tBg, 0.15);
              uniforms.uColorA.value.copy(ca);
              uniforms.uColorB.value.copy(cb);
              uniforms.uColorBg.value.copy(cBg);
            }
          });
        } else {
          uniforms.uColorA.value.set(t.a);
          uniforms.uColorB.value.set(t.b);
          uniforms.uColorBg.value.set(t.bg);
        }
      });

      const vert = `
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `;

      const frag = `
        precision highp float;
        varying vec2 vUv;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform vec2 uRes;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorBg;

        // Simplex noise (Ashima)
        vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec2 mod289(vec2 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec3 permute(vec3 x){ return mod289(((x*34.0)+1.0)*x); }
        float snoise(vec2 v){
          const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                             -0.577350269189626, 0.024390243902439);
          vec2 i  = floor(v + dot(v, C.yy));
          vec2 x0 = v - i + dot(i, C.xx);
          vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
          vec4 x12 = x0.xyxy + C.xxzz;
          x12.xy -= i1;
          i = mod289(i);
          vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
                + i.x + vec3(0.0, i1.x, 1.0));
          vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
                  dot(x12.zw,x12.zw)), 0.0);
          m = m*m; m = m*m;
          vec3 x = 2.0 * fract(p * C.www) - 1.0;
          vec3 h = abs(x) - 0.5;
          vec3 ox = floor(x + 0.5);
          vec3 a0 = x - ox;
          m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
          vec3 g;
          g.x  = a0.x  * x0.x  + h.x  * x0.y;
          g.yz = a0.yz * x12.xz + h.yz * x12.yw;
          return 130.0 * dot(m, g);
        }

        void main(){
          vec2 uv = vUv;
          float aspect = uRes.x / uRes.y;
          vec2 p = (uv - 0.5);
          p.x *= aspect;

          // Animated layered noise
          float t = uTime * 0.10;
          vec2 q = p * 1.4 + vec2(t, -t * 0.6);
          float n = snoise(q);
          n += 0.5 * snoise(q * 2.1 + vec2(-t * 0.3, t));
          n += 0.25 * snoise(q * 4.0 + uTime * 0.04);
          n = n * 0.5 + 0.5;

          // Mouse influence (radial blob)
          vec2 m = (uMouse - 0.5);
          m.x *= aspect;
          float d = distance(p, m);
          float blob = smoothstep(0.55, 0.0, d);
          n = mix(n, 1.0, blob * 0.35);

          // Soft vignette
          float v = smoothstep(1.1, 0.3, length(p) * 1.3);
          n *= v;

          // Color grade
          vec3 col = mix(uColorBg, uColorB, smoothstep(0.30, 0.65, n));
          col = mix(col, uColorA, smoothstep(0.55, 0.95, n));

          // Grain
          float g = fract(sin(dot(uv * uRes, vec2(12.9898, 78.233))) * 43758.5453);
          col += (g - 0.5) * 0.04;

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      const mat = new THREE.ShaderMaterial({
        uniforms, vertexShader: vert, fragmentShader: frag,
      });
      const geo = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      let mxN = 0.5, myN = 0.5, tmx = 0.5, tmy = 0.5;
      window.addEventListener('mousemove', e => {
        tmx = e.clientX / window.innerWidth;
        tmy = 1.0 - e.clientY / window.innerHeight;
      }, { passive: true });

      // Only render while the hero section is within the viewport (perf)
      let inView = true;
      const heroSection = $('#hero');
      if ('IntersectionObserver' in window && heroSection){
        const io = new IntersectionObserver(es => {
          es.forEach(en => { inView = en.isIntersecting; });
        }, { threshold: 0 });
        io.observe(heroSection);
      }

      let running = true;
      const start = performance.now();
      function render(){
        if (!running) return;
        if (inView){
          const t = (performance.now() - start) * 0.001;
          mxN += (tmx - mxN) * 0.05;
          myN += (tmy - myN) * 0.05;
          uniforms.uTime.value = t;
          uniforms.uMouse.value.set(mxN, myN);
          renderer.render(scene, camera);
        }
        requestAnimationFrame(render);
      }
      render();

      document.addEventListener('visibilitychange', () => {
        if (document.hidden){ running = false; }
        else if (!running){ running = true; requestAnimationFrame(render); }
      });

      window.addEventListener('resize', () => {
        W = parent.offsetWidth; H = parent.offsetHeight;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(W, H);
        uniforms.uRes.value.set(W, H);
      });
    } catch (e){
      console.warn('Hero shader skipped:', e);
    }
  }

  // Start hero shader as soon as possible (don't wait for loader)
  initHeroShader();
  initHeroTrail();

  /* =============================================
     HERO MOUSE-TRAIL PARTICLES
     - 2D canvas, no Three.js cost
     - Coral coloured particles emit from cursor
     - Connected with thin lines for an aurora feel
     - Pauses when section out of view + visibility hidden
     ============================================= */
  function initHeroTrail(){
    const canvas = $('#heroTrail');
    if (!canvas || reduced) return;
    if (!fine){ // Mobile: trail feels noisy with finger taps; skip
      canvas.style.display = 'none';
      return;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const parent = canvas.parentElement;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = parent.offsetWidth;
    let H = parent.offsetHeight;

    function resize(){
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = parent.offsetWidth;
      H = parent.offsetHeight;
      canvas.width  = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width  = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    // Particle pool — fixed cap so we never blow the budget
    const MAX = 80;
    const particles = [];
    let mx = -9999, my = -9999;       // current cursor
    let lmx = -9999, lmy = -9999;     // last cursor (for velocity)
    let lastEmit = 0;

    // Listen on the hero section so we don't waste on global moves
    const heroSection = $('#hero');
    const moveTarget = heroSection || window;
    moveTarget.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      mx = e.clientX - rect.left;
      my = e.clientY - rect.top;
    }, { passive: true });
    moveTarget.addEventListener('mouseleave', () => {
      mx = -9999; my = -9999;
    });

    // Pause when section is off-screen
    let inView = true;
    if ('IntersectionObserver' in window && heroSection){
      const io = new IntersectionObserver(es => {
        es.forEach(en => { inView = en.isIntersecting; });
      }, { threshold: 0 });
      io.observe(heroSection);
    }

    function spawn(x, y, vx, vy){
      // Reuse a dead particle if any
      let p = null;
      for (let i = 0; i < particles.length; i++){
        if (particles[i].life <= 0){ p = particles[i]; break; }
      }
      if (!p && particles.length < MAX){
        p = {};
        particles.push(p);
      }
      if (!p) return; // pool full, skip

      p.x = x;
      p.y = y;
      p.vx = (Math.random() - 0.5) * 0.6 + vx * 0.18;
      p.vy = (Math.random() - 0.5) * 0.6 + vy * 0.18 - 0.4; // slight upward drift
      p.life = 1;          // 0..1
      p.size = 1.4 + Math.random() * 2.0;
      // Mostly coral, occasionally amber/lime for sparkle
      const r = Math.random();
      if (r < 0.78)      p.color = [255, 77,  46];   // coral
      else if (r < 0.92) p.color = [255, 170, 0];    // amber
      else               p.color = [201, 255, 0];    // lime
    }

    let running = true;
    let last = performance.now();

    function frame(now){
      if (!running) return;

      const dt = Math.min(0.05, (now - last) / 1000); // clamp for tab-switch jumps
      last = now;

      // Velocity from cursor delta
      const vxC = mx - lmx;
      const vyC = my - lmy;
      lmx = mx; lmy = my;

      if (inView && mx > -9000){
        // Emit rate scales with cursor speed
        const speed = Math.hypot(vxC, vyC);
        const emit = Math.min(4, Math.floor(speed / 6) + (now - lastEmit > 80 ? 1 : 0));
        for (let i = 0; i < emit; i++){
          spawn(mx + (Math.random() - 0.5) * 4, my + (Math.random() - 0.5) * 4, vxC, vyC);
        }
        if (emit > 0) lastEmit = now;
      }

      // Soft fade — keeps trails visible briefly
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      // Update + draw
      const live = [];
      for (let i = 0; i < particles.length; i++){
        const p = particles[i];
        if (p.life <= 0) continue;

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.vy += 0.012; // very subtle gravity
        p.life -= dt * 0.85;
        if (p.life <= 0) continue;

        // Glow ring (radial gradient, falls off fast)
        const a = p.life * p.life; // squared = nicer fade
        const radius = p.size * (1.6 + (1 - p.life) * 1.6);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        grad.addColorStop(0,    `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, ${0.85 * a})`);
        grad.addColorStop(0.5,  `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, ${0.30 * a})`);
        grad.addColorStop(1,    `rgba(${p.color[0]}, ${p.color[1]}, ${p.color[2]}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();

        live.push(p);
      }

      // Connect close particles with thin lines (aurora threads)
      ctx.lineWidth = 0.7;
      for (let i = 0; i < live.length; i++){
        const a = live[i];
        for (let j = i + 1; j < live.length; j++){
          const b = live[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 80 * 80){
            const alpha = (1 - Math.sqrt(d2) / 80) * Math.min(a.life, b.life) * 0.35;
            ctx.strokeStyle = `rgba(255, 77, 46, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden){ running = false; }
      else if (!running){ running = true; last = performance.now(); requestAnimationFrame(frame); }
    });
  }

  /* =============================================
     STACK SECTION — 3D floating geometries
     ============================================= */
  let stackStarted = false;
  function startStackScene(){
    if (stackStarted) return;
    stackStarted = true;
    initStackScene();
  }

  function initStackScene(){
    const canvas = $('#stackCanvas');
    if (!canvas || !window.THREE || reduced) return;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const parent = canvas.parentElement;
      let W = parent.offsetWidth, H = parent.offsetHeight;
      renderer.setSize(W, H);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 100);
      camera.position.set(0, 0, 12);

      // Tech logos — simpleicons CDN with each brand's official color
      const TECH_LOGOS = [
        { slug: 'python',            color: '3776AB' },
        { slug: 'fastapi',           color: '009688' },
        { slug: 'django',            color: '092E20' },
        { slug: 'nodedotjs',         color: '5FA04E' },
        { slug: 'typescript',        color: '3178C6' },
        { slug: 'react',             color: '61DAFB' },
        { slug: 'nextdotjs',         color: 'ffffff' },
        { slug: 'threedotjs',        color: 'ffffff' },
        { slug: 'tailwindcss',       color: '06B6D4' },
        { slug: 'postgresql',        color: '4169E1' },
        { slug: 'redis',             color: 'FF4438' },
        { slug: 'mongodb',           color: '47A248' },
        { slug: 'docker',            color: '2496ED' },
        { slug: 'kubernetes',        color: '326CE5' },
        { slug: 'amazonwebservices', color: 'FF9900' },
        { slug: 'openai',            color: 'ffffff' },
        { slug: 'figma',             color: 'F24E1E' },
        { slug: 'git',               color: 'F05032' },
        { slug: 'linux',             color: 'FCC624' },
        { slug: 'go',                color: '00ADD8' },
      ];

      // Build a texture by drawing the SVG to a canvas (eliminates CORS issues
      // and lets us render high-resolution sharp icons + colored chip backdrop).
      function makeIconTexture(slug, color){
        const size = 256;
        const cv = document.createElement('canvas');
        cv.width = size; cv.height = size;
        const ctx = cv.getContext('2d');

        // Soft chip backdrop tinted with the logo's brand color
        const grad = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        grad.addColorStop(0, `#${color}33`);  // 20% opacity at center
        grad.addColorStop(0.7, `#${color}10`); // 6% opacity
        grad.addColorStop(1, `#${color}00`);  // transparent at edge
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(size/2, size/2, size/2 - 4, 0, Math.PI * 2);
        ctx.fill();

        const tex = new THREE.CanvasTexture(cv);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 4;

        // Load the SVG via Image element (with CORS), then draw to canvas
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const pad = 36;
          ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
          tex.needsUpdate = true;
        };
        img.onerror = () => {
          // Fallback: draw a colored letter
          ctx.fillStyle = `#${color}`;
          ctx.font = 'bold 110px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(slug.charAt(0).toUpperCase(), size/2, size/2 + 6);
          tex.needsUpdate = true;
        };
        img.src = `https://cdn.simpleicons.org/${slug}/${color}`;

        return tex;
      }

      // Distribute logos on a Fibonacci sphere shell
      const N = TECH_LOGOS.length;
      const R = 6.2;
      const forms = [];

      for (let i = 0; i < N; i++){
        const tech = TECH_LOGOS[i];
        const phi   = Math.acos(-1 + (2 * i + 1) / N);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const x = R * Math.cos(theta) * Math.sin(phi);
        const y = R * Math.sin(theta) * Math.sin(phi);
        const z = R * Math.cos(phi);

        const tex = makeIconTexture(tech.slug, tech.color);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          opacity: 0.95,
        });

        const size = 1.9 + Math.random() * 0.4;
        const geo = new THREE.PlaneGeometry(size, size);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        mesh.userData = {
          base: new THREE.Vector3(x, y, z),
          floatSpd: 0.4 + Math.random() * 0.5,
          floatAmt: 0.25 + Math.random() * 0.35,
          offset: Math.random() * Math.PI * 2,
        };
        scene.add(mesh);
        forms.push(mesh);
      }

      // Outer wireframe sphere accent
      const wireGeo = new THREE.IcosahedronGeometry(R + 0.8, 1);
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0xff4d2e, wireframe: true, transparent: true, opacity: 0.07,
      });
      const wire = new THREE.Mesh(wireGeo, wireMat);
      scene.add(wire);

      // Inner glow sphere
      const innerGeo = new THREE.IcosahedronGeometry(2.0, 2);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xff4d2e, wireframe: true, transparent: true, opacity: 0.10,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      scene.add(inner);

      // Mouse parallax (only when section is in view)
      let tmx = 0, tmy = 0, mx = 0, my = 0;
      const stackEl = $('#stack');
      window.addEventListener('mousemove', e => {
        tmx = (e.clientX / window.innerWidth - 0.5) * 2;
        tmy = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });

      let running = true;
      let inView = true;
      if ('IntersectionObserver' in window && stackEl){
        const io = new IntersectionObserver(es => {
          es.forEach(en => { inView = en.isIntersecting; });
        }, { threshold: 0 });
        io.observe(stackEl);
      }

      const start = performance.now();
      function render(){
        if (!running) return;
        const t = (performance.now() - start) * 0.001;

        if (inView){
          mx += (tmx - mx) * 0.04;
          my += (tmy - my) * 0.04;
          camera.position.x = mx * 1.5;
          camera.position.y = -my * 1.0;
          camera.lookAt(0, 0, 0);

          // Slow auto-rotation of the whole logo cluster
          scene.rotation.y = t * 0.06 + mx * 0.4;
          scene.rotation.x = my * 0.25;

          forms.forEach(f => {
            const u = f.userData;
            // Float around the base position
            f.position.y = u.base.y + Math.sin(t * u.floatSpd + u.offset) * u.floatAmt;
            f.position.x = u.base.x + Math.cos(t * u.floatSpd * 0.7 + u.offset) * u.floatAmt * 0.6;
            // Billboard — always face the camera
            f.lookAt(camera.position);
          });

          wire.rotation.x += 0.001;
          wire.rotation.y += 0.0014;
          inner.rotation.x -= 0.002;
          inner.rotation.y -= 0.0015;
        }

        renderer.render(scene, camera);
        requestAnimationFrame(render);
      }
      render();

      // Scroll-driven camera dolly (push closer as user scrolls into the section)
      if (window.gsap && window.ScrollTrigger){
        camera.position.z = 16;
        gsap.to(camera.position, {
          z: 9,
          ease: 'none',
          scrollTrigger: {
            trigger: stackEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          }
        });
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden){ running = false; }
        else if (!running){ running = true; requestAnimationFrame(render); }
      });

      window.addEventListener('resize', () => {
        W = parent.offsetWidth; H = parent.offsetHeight;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(W, H);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      });
    } catch (e){
      console.warn('Stack scene skipped:', e);
    }
  }

  /* =============================================
     SMOOTH ANCHORS (Lenis-aware)
     ============================================= */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href.startsWith('#case/')) return; // case deep-links handled separately
      if (href.length > 1 && document.querySelector(href)){
        e.preventDefault();
        const target = document.querySelector(href);
        if (lenis){
          lenis.scrollTo(target, { offset: -80, duration: 1.4 });
        } else {
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
      }
    });
  });

  /* =============================================
     HERO SCROLL BUTTON — jump to next section (ticker / work)
     ============================================= */
  const heroScrollBtn = $('.hero-scroll');
  if (heroScrollBtn){
    heroScrollBtn.addEventListener('click', () => {
      // Prefer the ticker if present, fallback to #work
      const target = $('.ticker') || $('#work');
      if (!target) return;
      if (lenis){
        lenis.scrollTo(target, { offset: -80, duration: 1.4 });
      } else {
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    });
  }

  /* =============================================
     CURSOR TARGETS + MAGNETIC BUTTONS — reusable
     ============================================= */
  function attachCursorTargets(root = document){
    if (!fine || reduced || !cursor) return;
    root.querySelectorAll('a, button, .proj, .faq-item, [data-cursor]').forEach(el => {
      if (el.dataset.cursorBound) return;
      el.dataset.cursorBound = '1';
      el.addEventListener('mouseenter', () => {
        cursorRing.classList.add('hover');
        const txt = el.dataset.cursor;
        if (txt && cursorText){
          cursorText.textContent = txt;
          cursorText.classList.add('show');
          cursorRing.classList.add('has-text');
        }
      });
      el.addEventListener('mouseleave', () => {
        cursorRing.classList.remove('hover', 'has-text');
        if (cursorText) cursorText.classList.remove('show');
      });
    });
  }

  function attachMagnets(root = document){
    if (!fine || reduced) return;
    root.querySelectorAll('.magnet').forEach(btn => {
      if (btn.dataset.magnetBound) return;
      btn.dataset.magnetBound = '1';
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        if (window.gsap){
          gsap.to(btn, { x: x * 0.25, y: y * 0.4, duration: 0.4, ease: 'power3.out' });
        } else {
          btn.style.transform = `translate(${x * 0.25}px, ${y * 0.4}px)`;
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (window.gsap){
          gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
        } else {
          btn.style.transform = '';
        }
      });
    });
  }

  /* =============================================
     CASE STUDY MODAL
     ============================================= */
  const CASES = [
    {
      id: 'smartassist',
      tag: 'AI · SaaS',
      title: 'SmartAssist',
      subtitle: 'AI for sales teams',
      tagline: 'A GPT-powered assistant that drafts proposals, summarizes calls, and keeps the CRM in sync — letting sales teams move at the pace of conversation.',
      visualGradient: ['#ff4d2e', '#7b1c0a'],
      visualText: 'AI',
      heroStats: [
        { v: '<em>38%</em>', k: 'Cycle reduction' },
        { v: '4 mo', k: 'Concept → launch' },
        { v: '$120K', k: 'Annual savings' },
      ],
      problem: 'Sales reps spent 40% of their week on after-call admin: writing follow-ups, updating CRM fields, drafting proposals. Pipeline data was always 24-48h stale, and reps duplicated effort across the team.',
      solution: 'A custom GPT-4 assistant that listens to call recordings (with consent), extracts deal-relevant signals, drafts personalized follow-ups in the rep\'s voice, and writes back to Salesforce in real time. Built around a strict data boundary: nothing leaves the customer\'s tenant.',
      approach: [
        'Designed the data flow to keep all PII inside the customer\'s VPC. The LLM receives only abstracted context tokens.',
        'Built a custom prompt orchestration layer with caching, retry, and per-customer prompt overrides.',
        'Shipped a Chrome extension + native Salesforce app so reps stay in their existing workflow.',
        'Set up real-time evaluation harness — every prompt change runs against 200 golden examples before deploy.',
      ],
      results: [
        { v: '<em>38%</em>', k: 'Sales cycle' },
        { v: '<em>5x</em>', k: 'Proposals/day' },
        { v: '<em>92%</em>', k: 'Rep adoption' },
        { v: '<em>4.8</em>/5', k: 'CSAT score' },
      ],
      tech: ['FastAPI', 'GPT-4', 'PostgreSQL', 'Next.js', 'Salesforce SDK', 'Redis', 'Docker'],
      role: 'Lead Engineer · End-to-end ownership',
      timeline: '2025 · 4 months · Concept → Launch',
    },
    {
      id: 'orderbot',
      tag: 'Bot · Commerce',
      title: 'OrderBot',
      subtitle: 'Telegram storefront',
      tagline: 'A multi-vendor commerce engine inside Telegram. Browsing, payments, delivery, and AI customer support — all without leaving the chat.',
      visualGradient: ['#1d6f4a', '#0a2a1c'],
      visualText: 'TG',
      heroStats: [
        { v: '<em>50K+</em>', k: 'Daily users' },
        { v: '120+', k: 'Vendors onboarded' },
        { v: '<em>$1.4M</em>', k: 'GMV in year 1' },
      ],
      problem: 'Local merchants needed a sales channel where their customers already lived (Telegram), but standard bot frameworks stopped at "send order to admin." No vendor isolation, no real payments, no delivery routing, no support tooling.',
      solution: 'A multi-tenant bot platform: each vendor gets a custom catalog, branded mini-app, Stripe payment terminal, and an AI agent that answers product questions in the customer\'s language. Built on aiogram with a sharded Redis cache layer for low-latency menus.',
      approach: [
        'Designed a vendor-isolated data model so each merchant\'s catalog, orders, and analytics never leak.',
        'Built a delivery routing engine that matches orders to nearby couriers using Redis Geo + PostGIS.',
        'Trained per-vendor RAG agents on product catalogs so AI support answers feel native.',
        'Created an admin dashboard for merchants — order management, refunds, analytics, marketing automations.',
      ],
      results: [
        { v: '<em>50K+</em>', k: 'Daily active' },
        { v: '<em>120+</em>', k: 'Active vendors' },
        { v: '<em>1.4M</em>$', k: 'GMV / year' },
        { v: '<em>89%</em>', k: 'Repeat orders' },
      ],
      tech: ['aiogram', 'Stripe', 'Redis', 'PostgreSQL', 'PostGIS', 'OpenAI', 'Docker', 'Kubernetes'],
      role: 'Founder · Architect',
      timeline: '2025 · Ongoing',
    },
    {
      id: 'eduflow',
      tag: 'Web · EdTech',
      title: 'EduFlow',
      subtitle: 'Modern LMS',
      tagline: 'A learning platform with adaptive paths, live cohorts, and proctored exams. Designed from the ground up for cohort-based learning.',
      visualGradient: ['#7c5cff', '#1f0a4a'],
      visualText: 'LMS',
      heroStats: [
        { v: '<em>20K+</em>', k: 'Active learners' },
        { v: '180+', k: 'Courses delivered' },
        { v: '<em>94%</em>', k: 'Completion rate' },
      ],
      problem: 'Existing LMS platforms were built for self-paced solo learners. Cohort-based programs needed live video, real-time discussion, peer review, exam proctoring — none of which existed in one place.',
      solution: 'A purpose-built LMS where the schedule, the cohort chat, the live session, and the assignment are one continuous experience. Adaptive paths adjust to learner pace; proctoring uses webcam + screen + AI flag review.',
      approach: [
        'Built the live session engine on WebRTC mesh, scaling to 200-person rooms with sub-300ms latency.',
        'Designed an adaptive-path engine that re-routes learners based on per-module quiz performance.',
        'Shipped browser-based proctoring with webcam tracking, screen recording, and a human review queue.',
        'Created a course authoring tool so non-technical instructors could build interactive content.',
      ],
      results: [
        { v: '<em>20K+</em>', k: 'Learners' },
        { v: '<em>180</em>', k: 'Courses' },
        { v: '<em>94%</em>', k: 'Completion' },
        { v: '<em>4.7</em>/5', k: 'Avg rating' },
      ],
      tech: ['Next.js', 'Django', 'PostgreSQL', 'WebRTC', 'Redis', 'AWS', 'S3', 'Stripe'],
      role: 'Founder · Lead Engineer',
      timeline: '2024 · 6 months · Idea → 10K users',
    },
    {
      id: 'finapi',
      tag: 'API · Fintech',
      title: 'FinAPI',
      subtitle: 'Payments engine',
      tagline: 'A high-throughput payments backbone with idempotent ledger, webhook orchestration, and 99.98% uptime SLA.',
      visualGradient: ['#0f4dff', '#02123d'],
      visualText: 'API',
      heroStats: [
        { v: '<em>99.98%</em>', k: 'Uptime SLA' },
        { v: '8K rps', k: 'Peak throughput' },
        { v: '<em>p99</em> &lt; 80ms', k: 'Latency' },
      ],
      problem: 'A regional fintech needed a payments backend that would survive provider outages, double-spend attempts, webhook stampedes, and audit demands — without rewriting the consumer apps.',
      solution: 'An idempotent ledger that treats every payment as an append-only event, with deterministic state derivation. Webhook delivery is queued, retried, and dead-lettered. The system survives any single provider failure via dynamic routing.',
      approach: [
        'Designed the ledger as event-sourced with snapshots, so a 5-year audit trail is always reproducible.',
        'Built a webhook orchestrator with exponential backoff, signature verification, and replay protection.',
        'Implemented multi-provider routing — Stripe, Adyen, local PSP — with automatic failover on circuit-break.',
        'Set up Kafka-based event streaming so downstream analytics never blocks the payment path.',
      ],
      results: [
        { v: '<em>99.98%</em>', k: 'Uptime' },
        { v: '<em>8K</em> rps', k: 'Peak' },
        { v: '<em>0</em>', k: 'Lost transactions' },
        { v: '<em>80ms</em>', k: 'p99 latency' },
      ],
      tech: ['FastAPI', 'PostgreSQL', 'Kafka', 'Redis', 'Kubernetes', 'Prometheus', 'Grafana'],
      role: 'Lead Engineer · Architect',
      timeline: '2024 · 5 months · Design → Production',
    },
    {
      id: 'marketplace',
      tag: 'SaaS · B2B',
      title: 'MarketPlace',
      subtitle: 'B2B vendor hub',
      tagline: 'A vendor marketplace with smart search, escrow payments, and reputation system. $2M+ GMV in the first year.',
      visualGradient: ['#c9ff00', '#2a3a00'],
      visualText: 'B2B',
      heroStats: [
        { v: '<em>$2M+</em>', k: 'Year-1 GMV' },
        { v: '850+', k: 'Active vendors' },
        { v: '<em>4.8</em>/5', k: 'Buyer NPS' },
      ],
      problem: 'A vertical marketplace needed escrow, vendor reputation, and discovery — but generic platforms (Shopify, Mirakl) didn\'t fit the niche workflow, and a custom build had to ship in 12 weeks before competitor launch.',
      solution: 'A focused B2B marketplace where every transaction is escrow-held until acceptance, vendor reputation is computed from verified outcomes, and search uses Elastic with a custom ranking layer that weighs vendor reliability.',
      approach: [
        'Designed the escrow ledger so funds are released by signed buyer acceptance + automatic time-out fallback.',
        'Built reputation as a derived metric — never editable, computed from verified signals (delivery, disputes, repeat).',
        'Set up Elastic with a custom relevance signal that ranks established vendors higher in cold queries.',
        'Shipped a vendor onboarding wizard with document verification and KYB through a third-party API.',
      ],
      results: [
        { v: '<em>$2M+</em>', k: 'GMV' },
        { v: '<em>850</em>', k: 'Vendors' },
        { v: '<em>4.8</em>/5', k: 'Buyer NPS' },
        { v: '<em>0.4%</em>', k: 'Dispute rate' },
      ],
      tech: ['Next.js', 'Django', 'Elasticsearch', 'Stripe Connect', 'PostgreSQL', 'Redis', 'AWS'],
      role: 'Lead Engineer · Founding team',
      timeline: '2025 · 12 weeks · MVP → Public launch',
    },
  ];

  const caseModal      = $('#caseModal');
  const caseShell      = caseModal ? caseModal.querySelector('.case-shell') : null;
  const caseScroll     = $('#caseScroll');
  const caseContent    = $('#caseContent');
  const caseIndexEl    = $('#caseIndex');
  const caseTotalEl    = $('#caseTotal');
  const casePrev       = $('#casePrev');
  const caseNext       = $('#caseNext');
  const caseClose      = $('#caseClose');
  const caseProgressEl = $('#caseProgress i');

  let activeCaseIndex = -1;
  let lastFocused = null;
  let scrollYBeforeOpen = 0;

  if (caseTotalEl) caseTotalEl.textContent = String(CASES.length).padStart(2, '0');

  function renderCase(idx){
    const data = CASES[idx];
    if (!data || !caseContent) return;

    // Resolve translation lazily: window.t is wired up by the i18n block
    // (initialized later in this IIFE). At click-time it's always available.
    const tt = (k) => (typeof window.t === 'function' ? window.t(k) : k);

    const stats = data.heroStats.map(s => `
      <div><span class="v">${s.v}</span><span class="k">${s.k}</span></div>
    `).join('');

    const approach = (data.approach || []).map(a => `<p class="case-p">— ${a}</p>`).join('');

    const results = (data.results || []).map(r => `
      <div class="case-result">
        <span class="v">${r.v}</span>
        <span class="k">${r.k}</span>
      </div>
    `).join('');

    const tech = (data.tech || []).map(t => `<li>${t}</li>`).join('');

    caseContent.innerHTML = `
      <header class="case-hero">
        <span class="case-tag">${data.tag}</span>
        <h2 class="case-title" id="caseTitle">${data.title}<em> — ${data.subtitle}</em></h2>
        <p class="case-tagline">${data.tagline}</p>

        <div class="case-visual" style="--cg1:${data.visualGradient[0]};--cg2:${data.visualGradient[1]}">
          <span class="case-visual-text">${data.visualText}</span>
        </div>

        <div class="case-hero-stats">${stats}</div>
      </header>

      <section class="case-section">
        <div class="case-h"><span class="case-h-num">/ 01</span><h3>${tt('case.section.problem')}</h3></div>
        <p class="case-p">${data.problem}</p>
      </section>

      <section class="case-section">
        <div class="case-h"><span class="case-h-num">/ 02</span><h3>${tt('case.section.solution')}</h3></div>
        <p class="case-p">${data.solution}</p>
      </section>

      <section class="case-section">
        <div class="case-h"><span class="case-h-num">/ 03</span><h3>${tt('case.section.built')}</h3></div>
        ${approach}
      </section>

      <section class="case-section">
        <div class="case-h"><span class="case-h-num">/ 04</span><h3>${tt('case.section.outcome')}</h3></div>
        <div class="case-results">${results}</div>
      </section>

      <section class="case-section">
        <div class="case-h"><span class="case-h-num">/ 05</span><h3>${tt('case.section.tech')}</h3></div>
        <ul class="case-tech">${tech}</ul>
        <p class="case-p" style="margin-top:24px;color:var(--muted);font-family:var(--font-mono);font-size:12px;letter-spacing:.15em;text-transform:uppercase">
          ${data.role} &nbsp;·&nbsp; ${data.timeline}
        </p>
      </section>

      <div class="case-cta">
        <span class="case-cta-text">${tt('case.cta.text')}</span>
        <a href="mailto:azamatkhakimov366@gmail.com?subject=${encodeURIComponent('Inquiry: ' + data.title)}" class="btn btn-solid magnet" data-cursor="Email">
          <span>${tt('case.cta.btn')}</span>
          <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 11L11 3M5 3h6v6" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>
        </a>
      </div>
    `;

    if (caseIndexEl) caseIndexEl.textContent = String(idx + 1).padStart(2, '0');
    if (casePrev) casePrev.disabled = idx === 0;
    if (caseNext) caseNext.disabled = idx === CASES.length - 1;

    activeCaseIndex = idx;
    if (caseScroll) caseScroll.scrollTop = 0;
    updateCaseProgress();

    // Wire up newly-rendered elements
    attachCursorTargets(caseContent);
    attachMagnets(caseContent);

    // Update URL without triggering scroll
    const url = `${window.location.pathname}#case/${data.id}`;
    if (window.location.hash !== `#case/${data.id}`){
      history.replaceState({ caseId: data.id }, '', url);
    }
  }

  function openCase(idx){
    if (!caseModal) return;
    if (idx < 0 || idx >= CASES.length) return;
    lastFocused = document.activeElement;

    // iOS-safe scroll lock: capture position, fix body, restore on close
    scrollYBeforeOpen = window.scrollY || window.pageYOffset || 0;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollYBeforeOpen}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.classList.add('case-locked');

    caseModal.classList.add('is-open');
    caseModal.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();

    renderCase(idx);

    // Focus management — push focus into modal
    requestAnimationFrame(() => {
      if (caseScroll) caseScroll.focus();
    });
  }

  function closeCase(){
    if (!caseModal || activeCaseIndex === -1) return;

    caseModal.classList.remove('is-open');
    caseModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('case-locked');

    // Restore scroll position (iOS Safari)
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    window.scrollTo(0, scrollYBeforeOpen);

    if (lenis) lenis.start();

    activeCaseIndex = -1;

    // Restore URL
    if (window.location.hash.startsWith('#case/')){
      history.replaceState(null, '', window.location.pathname);
    }

    // Restore focus
    if (lastFocused && typeof lastFocused.focus === 'function'){
      try { lastFocused.focus(); } catch(e){ /* element may have been removed */ }
    }
  }

  function nextCase(){
    if (activeCaseIndex < CASES.length - 1) renderCase(activeCaseIndex + 1);
  }
  function prevCase(){
    if (activeCaseIndex > 0) renderCase(activeCaseIndex - 1);
  }

  // Re-render the open case when language changes so labels follow
  document.addEventListener('lang:change', () => {
    if (caseModal && caseModal.classList.contains('is-open') && activeCaseIndex >= 0){
      renderCase(activeCaseIndex);
    }
  });

  function updateCaseProgress(){
    if (!caseScroll || !caseProgressEl) return;
    const max = caseScroll.scrollHeight - caseScroll.clientHeight;
    const p = max > 0 ? (caseScroll.scrollTop / max) * 100 : 0;
    caseProgressEl.style.width = p + '%';
  }

  // Trigger from project cards
  $$('.proj[data-project]').forEach(card => {
    const id = card.dataset.project;
    const idx = CASES.findIndex(c => c.id === id);
    if (idx === -1) return;
    card.style.cursor = 'pointer';
    card.addEventListener('click', e => {
      e.preventDefault();
      openCase(idx);
    });
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Open case study: ${CASES[idx].title}`);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        openCase(idx);
      }
    });
  });

  // Modal controls
  if (caseClose) caseClose.addEventListener('click', closeCase);
  if (caseNext)  caseNext.addEventListener('click', nextCase);
  if (casePrev)  casePrev.addEventListener('click', prevCase);

  // Click outside (overlay) closes
  $$('[data-close]').forEach(el => el.addEventListener('click', closeCase));
  // Stop click on shell from bubbling to overlay
  if (caseShell){
    caseShell.addEventListener('click', e => e.stopPropagation());
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (!caseModal || !caseModal.classList.contains('is-open')) return;
    if (e.key === 'Escape'){ e.preventDefault(); closeCase(); }
    else if (e.key === 'ArrowRight'){ e.preventDefault(); nextCase(); }
    else if (e.key === 'ArrowLeft'){ e.preventDefault(); prevCase(); }
  });

  // Scroll progress inside case
  if (caseScroll){
    caseScroll.addEventListener('scroll', () => {
      requestAnimationFrame(updateCaseProgress);
    }, { passive: true });
  }

  // Focus trap
  if (caseModal){
    caseModal.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || !caseModal.classList.contains('is-open')) return;
      const focusables = caseModal.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last  = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first){
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last){
        e.preventDefault();
        first.focus();
      }
    });
  }

  // Deep-link: open case if URL has #case/<id>
  function checkDeepLink(){
    const hash = window.location.hash;
    if (hash.startsWith('#case/')){
      const id = hash.replace('#case/', '');
      const idx = CASES.findIndex(c => c.id === id);
      if (idx !== -1){
        openCase(idx);
        return true;
      }
    }
    return false;
  }
  // Note: checkDeepLink() is called from dismissLoader() once the loader finishes.
  window.addEventListener('hashchange', () => {
    if (window.location.hash.startsWith('#case/')){
      checkDeepLink();
    } else if (caseModal && caseModal.classList.contains('is-open')){
      closeCase();
    }
  });

  /* =============================================
     THEME TOGGLE (dark / light) — persists to localStorage
     ============================================= */
  const themeBtn = $('#themeToggle');
  function applyTheme(theme){
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('folio.theme', theme); } catch(e){}
    // Update meta theme-color so the mobile chrome bar matches
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f5f1e8' : '#0a0a0b');
    // Notify any subscribers (hero shader updates colors live)
    document.dispatchEvent(new CustomEvent('theme:change', { detail: { theme } }));
  }
  if (themeBtn){
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'light' ? 'dark' : 'light');
    });
  }
  // Listen to system changes if user hasn't picked manually
  const mql = window.matchMedia('(prefers-color-scheme: light)');
  if (mql && typeof mql.addEventListener === 'function'){
    mql.addEventListener('change', e => {
      let saved = null;
      try { saved = localStorage.getItem('folio.theme'); } catch(_){}
      if (!saved) applyTheme(e.matches ? 'light' : 'dark');
    });
  }

  /* =============================================
     I18N — UZ / RU / EN
     - Walks [data-i18n] (innerHTML) and [data-i18n-attr] (attribute)
     - Persists choice to localStorage 'folio.lang'
     - Default UZ; auto-detect from navigator.language on first visit
     - Dispatches 'lang:change' so dynamic content (case modal) can re-render
     ============================================= */
  const DICT = {
    uz: {
      // nav
      'nav.work':            'Ishlar',
      'nav.atelier':         'Atelier',
      'nav.process':         'Jarayon',
      'nav.contact':         'Aloqa',
      'nav.themeToggle':     'Mavzuni almashtirish',
      'mm.email':            'Pochta',
      'mm.telegram':         'Telegram',
      'mm.github':           'GitHub',

      // live widget
      'live.label':          'Hozir quryapman',

      // hero
      'hero.available':      'Bo‘shman · Q2 2026',
      'hero.bio':            '<strong>Bilol Khakimov</strong> — fullstack muhandis va <em>VioraLab</em> studiyasi asoschisi. Premium raqamli mahsulotlar: AI tizimlar, web platformalar, telegram imperiyalari.',
      'hero.stat.years':     'Yillar mahorat',
      'hero.stat.shipped':   'Ishga tushirilgan',
      'hero.stat.curiosity': 'Qiziquvchanlik',
      'hero.scroll':         'Pastga',

      // work
      'work.num':            '02 / Ishlar',
      'work.title':          '<span>Tanlangan</span> <em>ishga tushirishlar</em><span class="accent">.</span>',
      'work.lead':           'So‘nggi ishlarning kichik bir qismi. Har biri shu studiyada boshidan oxirigacha rejalashtirildi, dizayn qilindi, yozildi va ishga tushirildi.',
      'work.archive':        'To‘liq arxivni ko‘rish',

      // projects
      'proj.smartassist.desc': 'Sotuvlar jamoasi uchun GPT yordamchi. Takliflar yozadi, qo‘ng‘iroqlarni qisqa bayon qiladi va CRMni real vaqtda yangilaydi. Sotuv siklini 38% ga qisqartirdi.',
      'proj.smartassist.role': 'Bosh muhandis',
      'proj.smartassist.meta': 'g‘oyadan ishga tushirishgacha',
      'proj.orderbot.desc':    'Telegramda ko‘p sotuvchili savdo. Stripe integratsiyasi, yetkazib berish marshruti, AI mijozlar yordami. Har kuni 50K+ foydalanuvchi.',
      'proj.orderbot.meta':    'kunlik foydalanuvchilar',
      'proj.eduflow.desc':     'Moslashuvchan o‘qish yo‘llari, jonli kurslar va nazoratli imtihonlari bo‘lgan ta’lim platformasi. G‘oyadan masshtabgacha — to‘liq egalik.',
      'proj.eduflow.meta':     'o‘quvchilar',
      'proj.finapi.desc':      'Idempotent ledger, webhook orkestratsiyasi va 99.98% uptime SLA bilan yuqori o‘tkazuvchanlikdagi to‘lov tizimi.',
      'proj.finapi.meta':      'uptime',
      'proj.marketplace.desc': 'Aqlli qidiruv, escrow to‘lovlari va reputatsiya tizimi bilan vendor bozori. Birinchi yilda $2M+ GMV.',
      'proj.marketplace.meta': 'GMV',
      'role.founder':        'Asoschi',
      'role.lead':           'Bosh muhandis',

      // atelier
      'atelier.num':         '03 / Atelier',
      'atelier.title':       '<em>Qo‘l bilan</em> qurilgan<span class="accent">.</span>',
      'atelier.lead':        'Bir kishilik atelier. Bir odam tizimni loyihalaydi, kodni yozadi, deployni qiladi va support pochtasiga javob beradi. Topshirishlar yo‘q — bahonalar ham.',
      'atelier.p1':          'To‘rt yil ichida o‘ttizdan ortiq mahsulot ishga tushirilgan: 200 kishilik jamoalar foydalanadigan AI yordamchilar, millionlab pul aylantiradigan bozorlar, to‘lovlarni quvvatlantiruvchi fintech APIlar, shaharlarga xizmat qiluvchi taxi platformalar, o‘n minglab odamga yetib boruvchi Telegram botlar.',
      'atelier.p2':          'Loyihalarni kam olaman — yaxshi qilish uchun. Har biri haftalik demo, shaffof hisob-kitob va bir kun ichida javob beruvchi tirik odam bilan keladi.',

      // kv
      'kv.role':             'Rol',
      'kv.role.v':           'Asoschi · Muhandis',
      'kv.studio':           'Studiya',
      'kv.stack':            'Stek',
      'kv.languages':        'Tillar',
      'kv.based':            'Joylashuv',
      'kv.openfor':          'Qabul qilaman',
      'kv.openfor.v':        'Mahsulot · Kontrakt',

      // stack
      'stack.num':           '04 / Stek',
      'stack.title':         'Men <em>ishonadigan</em> vositalar<span class="accent">.</span>',

      // process
      'process.num':         '05 / Jarayon',
      'process.title':       'Qanday <em>ishlaymiz</em><span class="accent">.</span>',
      'proc.1.h':            'Tanishuv <em>qo‘ng‘iroq</em>',
      'proc.1.p':            '30 daqiqada hammasini moslashtiramiz. Maqsadlar, cheklovlar, orzu natija — eskiz qilishdan oldin yozib olinadi.',
      'proc.1.t':            '~ 30 daq',
      'proc.2.h':            'Ko‘lam <em>va reja</em>',
      'proc.2.p':            'Batafsil taklif: funksiyalar, bosqichlar, narx. 48 soat ichida qo‘lingizda — mayda shrift yo‘q.',
      'proc.2.t':            '~ 48 soat',
      'proc.3.h':            'Dizayn <em>bosqichi</em>',
      'proc.3.p':            'Kod boshlanmasdan UX oqimlari va UI Figmada. Qurish uchun pul to‘lashdan oldin mahsulotni ko‘rasiz.',
      'proc.3.t':            '1—2 hafta',
      'proc.4.h':            'Build <em>sprintlari</em>',
      'proc.4.p':            'Haftalik demo, jonli kirish, shaffof progress. “Ishon, tez orada bo‘ladi” deyish yo‘q.',
      'proc.4.t':            '2—8 hafta',
      'proc.5.h':            'Ishga tushirish <em>va topshirish</em>',
      'proc.5.p':            'QA, deploy, hujjatlar, treningga. Repo sizniki, infra sizniki, bilim sizniki.',
      'proc.5.t':            '~ 1 hafta',
      'proc.6.h':            'Doimiy <em>parvarish</em>',
      'proc.6.p':            'Texnik xizmat, yangi funksiyalar, masshtablash — oylik retainer yoki sprint asosida.',
      'proc.6.t':            'Ixtiyoriy',

      // pricing
      'pricing.num':         '06 / Hisob-kitob',
      'pricing.title':       'Loyihangizni <em>taxminan baholang</em><span class="accent">.</span>',
      'pricing.lead':        'Ko‘lam asosida tezkor hisob. Yakuniy narx tanishuv qo‘ng‘irog‘idan keyin.',
      'pricing.type':        'Loyiha turi',
      'pricing.type.ai':     'AI mahsulot',
      'pricing.type.web':    'Web platforma',
      'pricing.type.bot':    'Telegram bot',
      'pricing.type.auto':   'Avtomatlashtirish',
      'pricing.from':        'kamida',
      'pricing.scope':       'Ko‘lam',
      'pricing.timeline':    'Muddat',
      'pricing.addons':      'Qo‘shimchalar',
      'pricing.estimate':    'Taxminiy investitsiya',
      'pricing.continue':    'Shu ko‘lam bilan davom etish',
      'pricing.disclaimer':  'Indikativ diapazon. Yakuniy narx tanishuvdan keyin 48 soat ichida.',
      'scope.mvp':           'MVP',
      'scope.light':         'Yengil',
      'scope.standard':      'Standart',
      'scope.complex':       'Murakkab',
      'scope.enterprise':    'Korporativ',
      'time.rush':           'Tez',
      'time.rush.sub':       '2–3 hafta',
      'time.standard':       'Standart',
      'time.standard.sub':   '4–8 hafta',
      'time.relaxed':        'Bemalol',
      'time.relaxed.sub':    '8+ hafta',
      'addon.design':        'UI/UX dizayn noldan',
      'addon.brand':         'Brend identifikatsiyasi va logotip',
      'addon.ai':            'AI / GPT integratsiyasi',
      'addon.ops':           'DevOps / CI / cloud sozlash',
      'addon.care':          '3 oylik texnik xizmat',
      'breakdown.core':      'Asosiy ish',

      // testimonials
      'testi.num':           '07 / Fikrlar',
      'testi.title':         'Mijozlar <em>nima deydi</em><span class="accent">.</span>',
      'testi.lead':          'Birga ishlagan asoschilar va jamoalarning ochiq so‘zlari.',
      'trusted.label':       'Ushbu jamoalar ishonadi',

      // quote
      'quote.body':          'Bu <em>oygi</em> ishlaydigan MVP <em>kelasi yili</em> jilolangan platformadan ko‘ra qimmatlidir.',
      'quote.foot':          'Tamoyil 01 / 04',

      // faq
      'faq.num':             '08 / FAQ',
      'faq.title':           'Tez-tez beriladigan <em>savollar</em><span class="accent">.</span>',
      'faq.1.q':             'Odatdagi loyiha qancha vaqt oladi?',
      'faq.1.a':             'MVPlar 2–4 hafta ichida ishga tushadi. To‘liq platformalar — 6–12 hafta. Botlar — 1–2 hafta. Baholar realistik, optimistik emas — kech va’da berib erta yetkazib berish ma’qul.',
      'faq.2.q':             'Texnik bo‘lmagan asoschilar bilan ishlaysizmi?',
      'faq.2.a':             'Mijozlarimning ko‘pchiligi shunday. G‘oyalarni texnik shartlarga o‘giraman va har bir qarorni oddiy tilda tushuntiraman. Jargon yo‘q, balandlik yo‘q.',
      'faq.3.q':             'Narx qanday?',
      'faq.3.a':             'Aniq ko‘lam uchun qat’iy narx, doimiy ish uchun oylik retainer. Botlar $500 dan, web platformalar $2K dan, murakkab AI mahsulotlar $5K dan.',
      'faq.4.q':             'Kod meniki bo‘ladimi?',
      'faq.4.a':             '100%. Repo, deploy, Figma, hujjatlar — barchasi sizniki. Hech qanday vendor lock-in yo‘q. Ishni davom ettirish uchun istalgan muhandisni yollay olasiz.',
      'faq.5.q':             'Mavjud jamoaga qo‘shila olasizmi?',
      'faq.5.a':             'Ha. Mavjud muhandislar, dizaynerlar va PMlar bilan yaxshi mos kelaman — 3 haftalik moslashish kerak emas. Bir kunda PR, bir haftada natija.',
      'faq.6.q':             'Natija menga yoqmasa-chi?',
      'faq.6.a':             'Har bosqichda iteratsiya qilamiz — kutilmagan katta taqdimotlar yo‘q. Yo‘nalish noto‘g‘ri bo‘lsa, birinchi haftada uni ushlaymiz. Sizning fikringiz har bir sprintni shakllantiradi.',

      // contact
      'contact.num':         '09 / Suhbatlashaylik',
      'contact.title':       '<span>Loyihangiz</span> <em>bormi</em><span class="accent">?</span><br><span>Qani,</span> <em>quramiz</em><span class="accent">.</span>',
      'contact.name':        'Ismingiz',
      'contact.name.ph':     'Aliya Karimova',
      'contact.email':       'Pochta',
      'contact.email.ph':    'aliya@kompaniya.com',
      'contact.type':        'Loyiha turi',
      'contact.type.placeholder': 'Turini tanlang',
      'contact.type.other':  'Boshqa narsa',
      'contact.budget':      'Byudjet',
      'contact.budget.placeholder': 'Diapazonni tanlang',
      'contact.budget.unsure': 'Hali aniq emas',
      'contact.message':     'Loyiha haqida yozing',
      'contact.message.ph':  'Maqsadlar, muddat, va men bilishim kerak bo‘lgan boshqa narsalar...',
      'contact.submit':      'So‘rov yuborish',
      'contact.submit.loading': 'Yuborilmoqda…',
      'contact.note':        '24 soat ichida javob. Spam yo‘q, avtomatik javoblar yo‘q.',
      'contact.aside.call':  'Qo‘ng‘iroq ma’qulmi?',
      'contact.aside.telegram': 'Telegramda yozing',
      'contact.aside.email': 'To‘g‘ridan-to‘g‘ri pochta',
      'contact.trust.replies': '24 soat ichida javob',
      'contact.trust.open':  'Q2 / 2026 — ochiq',
      'contact.err.required': 'Majburiy',
      'contact.err.email':    'Pochta xato',
      'contact.err.message':  'Bir oz batafsilroq yozing (10+ belgi)',
      'contact.status.fix':   'Belgilangan maydonlarni to‘g‘rilang.',
      'contact.status.opening': 'Email mijozingiz ochilmoqda…',
      'contact.status.drafted': 'Email mijozingizda yaratildi. Yuborish uchun “Send” bosing.',
      'contact.status.gotIt':   'Rahmat — qabul qilindi.',

      // footer
      'ft.tagline':          'Bir kishilik atelier. Ambitsiyali jamoalar uchun premium raqamli mahsulotlar.',
      'ft.studio':           'Studiya',
      'ft.connect':          'Aloqa',
      'ft.office':           'Ofis',
      'ft.office.city':      'Toshkent, UZ',
      'ft.office.hours':     '09:00 — 22:00 UZT',
      'ft.office.open':      'Q2 / 2026 — ochiq',
      'ft.designed':         'Toshkentda dizayn qilindi va qurildi',
      'ft.available':        'Bo‘sh',

      // newsletter
      'nl.heading':          '<em class="nl-accent">Choraklik</em> xat oling.',
      'nl.copy':             'Mavsumda bir marta qisqa xat yuboraman — nima qurayotganim, nimani o‘rganayotganim, kimni izlayotganim haqida. Spam yo‘q, suv yo‘q.',
      'nl.placeholder':      'siz@studio.com',
      'nl.emailLabel':       'Pochta manzili',
      'nl.subscribe':        'Obuna',
      'nl.subscribe.loading': 'Obuna bo‘lyapti…',
      'nl.thanks':           'Obuna uchun rahmat.',
      'nl.error.email':      'To‘g‘ri pochtani kiriting.',
      'nl.success':          'Siz ro‘yxatdasiz. Mavsumda ko‘rishguncha.',
      'nl.reassure.unsubscribe': '🔒 Istalgan vaqt obunani bekor qilasiz',
      'nl.reassure.tracking':    'Tracking pikseli yo‘q',
      'nl.reassure.frequency':   'Yiliga to‘rt marta',

      // easter egg
      'egg.text':            'Topdingiz <em>uni</em>.',
      'egg.sub':             'Konami kodi ochildi',
      'egg.sub.reduced':     'Easter egg topildi',
      'egg.again':           'Yana topdingiz <em>uni</em>.',

      // case study modal
      'case.section.problem':  'Muammo',
      'case.section.solution': 'Yechim',
      'case.section.built':    'Qanday <em>qurganman</em>',
      'case.section.outcome':  'Natija',
      'case.section.tech':     'Ishlatilgan <em>texnologiyalar</em>',
      'case.cta.text':         'Shunga <em>o‘xshash</em> narsa kerakmi?',
      'case.cta.btn':          'Loyihani boshlash',
    },

    ru: {
      // nav
      'nav.work':            'Работы',
      'nav.atelier':         'Ателье',
      'nav.process':         'Процесс',
      'nav.contact':         'Контакт',
      'nav.themeToggle':     'Сменить тему',
      'mm.email':            'Почта',
      'mm.telegram':         'Telegram',
      'mm.github':           'GitHub',

      // live widget
      'live.label':          'Сейчас делаю',

      // hero
      'hero.available':      'Открыт · Q2 2026',
      'hero.bio':            '<strong>Bilol Khakimov</strong> — fullstack-инженер и основатель студии <em>VioraLab</em>. Премиальные цифровые продукты: AI-системы, веб-платформы, телеграм-империи.',
      'hero.stat.years':     'Годы практики',
      'hero.stat.shipped':   'Запущенных продуктов',
      'hero.stat.curiosity': 'Любопытство',
      'hero.scroll':         'Вниз',

      // work
      'work.num':            '02 / Работы',
      'work.title':          '<span>Избранные</span> <em>запуски</em><span class="accent">.</span>',
      'work.lead':           'Небольшой срез последних работ. Каждая спроектирована, написана и запущена в этой студии — от и до.',
      'work.archive':        'Полный архив',

      // projects
      'proj.smartassist.desc': 'GPT-ассистент для отделов продаж. Готовит коммерческие, резюмирует звонки, обновляет CRM в реальном времени. Цикл сделки сократился на 38%.',
      'proj.smartassist.role': 'Lead-инженер',
      'proj.smartassist.meta': 'от идеи до запуска',
      'proj.orderbot.desc':    'Мульти-вендорная коммерция в Telegram. Stripe, маршрутизация доставки, AI-поддержка. 50K+ пользователей в день.',
      'proj.orderbot.meta':    'пользователей в день',
      'proj.eduflow.desc':     'Образовательная платформа: адаптивные траектории, живые когорты, прокторинг экзаменов. От скетча до масштаба — полная ответственность.',
      'proj.eduflow.meta':     'учеников',
      'proj.finapi.desc':      'Высоконагруженный платёжный бэкбон с идемпотентным реестром, оркестрацией вебхуков и SLA 99.98%.',
      'proj.finapi.meta':      'аптайм',
      'proj.marketplace.desc': 'B2B-маркетплейс с умным поиском, эскроу-платежами и системой репутации. $2M+ GMV за первый год.',
      'proj.marketplace.meta': 'GMV',
      'role.founder':        'Основатель',
      'role.lead':           'Lead-инженер',

      // atelier
      'atelier.num':         '03 / Ателье',
      'atelier.title':       '<em>Сделано</em> вручную<span class="accent">.</span>',
      'atelier.lead':        'Ателье из одного. Один человек проектирует систему, пишет код, выкатывает деплой и отвечает на письма саппорта. Передач нет — отговорок тоже.',
      'atelier.p1':          'Четыре года работы. Тридцать с лишним выпущенных продуктов: AI-ассистенты для команд по 200 человек, маркетплейсы с миллионными оборотами, fintech API за платежами, такси-платформы для городов, Telegram-боты с десятками тысяч пользователей.',
      'atelier.p2':          'Беру меньше проектов, чтобы делать их хорошо. Каждый получает еженедельные демо, прозрачные счета и живого человека, который отвечает в течение дня.',

      // kv
      'kv.role':             'Роль',
      'kv.role.v':           'Основатель · Инженер',
      'kv.studio':           'Студия',
      'kv.stack':            'Стек',
      'kv.languages':        'Языки',
      'kv.based':            'Локация',
      'kv.openfor':          'Открыт к',
      'kv.openfor.v':        'Продукт · Контракт',

      // stack
      'stack.num':           '04 / Стек',
      'stack.title':         'Инструменты, которым <em>я доверяю</em><span class="accent">.</span>',

      // process
      'process.num':         '05 / Процесс',
      'process.title':       'Как мы <em>работаем</em><span class="accent">.</span>',
      'proc.1.h':            'Знакомство <em>созвон</em>',
      'proc.1.p':            '30 минут, чтобы свериться. Цели, ограничения, идеальный результат — записываем до того, как что-то рисуем.',
      'proc.1.t':            '~ 30 мин',
      'proc.2.h':            'Скоуп <em>и план</em>',
      'proc.2.p':            'Подробное предложение: фичи, этапы, цены. У вас на руках в течение 48 часов, без мелкого шрифта.',
      'proc.2.t':            '~ 48 ч',
      'proc.3.h':            'Этап <em>дизайна</em>',
      'proc.3.p':            'UX-флоу и UI в Figma до начала кода. Видите продукт прежде, чем платите за разработку.',
      'proc.3.t':            '1—2 недели',
      'proc.4.h':            'Спринты <em>разработки</em>',
      'proc.4.p':            'Еженедельные демо, живой доступ, прозрачный прогресс. Никаких «поверь, скоро будет».',
      'proc.4.t':            '2—8 недель',
      'proc.5.h':            'Запуск <em>и передача</em>',
      'proc.5.p':            'QA, деплой, документация, обучение. Репозиторий ваш, инфраструктура ваша, знания ваши.',
      'proc.5.t':            '~ 1 неделя',
      'proc.6.h':            'Постоянная <em>поддержка</em>',
      'proc.6.p':            'Поддержка, новые фичи, масштабирование — на месячном ретейнере или по спринтам.',
      'proc.6.t':            'Опционально',

      // pricing
      'pricing.num':         '06 / Оценка',
      'pricing.title':       'Прикиньте <em>ваш проект</em><span class="accent">.</span>',
      'pricing.lead':        'Быстрая оценка по объёму. Финальная цифра — после знакомственного созвона.',
      'pricing.type':        'Тип проекта',
      'pricing.type.ai':     'AI-продукт',
      'pricing.type.web':    'Веб-платформа',
      'pricing.type.bot':    'Telegram-бот',
      'pricing.type.auto':   'Автоматизация',
      'pricing.from':        'от',
      'pricing.scope':       'Объём',
      'pricing.timeline':    'Сроки',
      'pricing.addons':      'Дополнения',
      'pricing.estimate':    'Ориентировочный бюджет',
      'pricing.continue':    'Продолжить с этим объёмом',
      'pricing.disclaimer':  'Индикативный диапазон. Финальная цена в течение 48 часов после созвона.',
      'scope.mvp':           'MVP',
      'scope.light':         'Лёгкий',
      'scope.standard':      'Стандарт',
      'scope.complex':       'Сложный',
      'scope.enterprise':    'Энтерпрайз',
      'time.rush':           'Срочно',
      'time.rush.sub':       '2–3 недели',
      'time.standard':       'Стандарт',
      'time.standard.sub':   '4–8 недель',
      'time.relaxed':        'Спокойно',
      'time.relaxed.sub':    '8+ недель',
      'addon.design':        'UI/UX-дизайн с нуля',
      'addon.brand':         'Бренд и логотип',
      'addon.ai':            'AI / GPT-интеграция',
      'addon.ops':           'DevOps / CI / облако',
      'addon.care':          '3 месяца поддержки',
      'breakdown.core':      'Основная разработка',

      // testimonials
      'testi.num':           '07 / Слова',
      'testi.title':         'Что говорят <em>клиенты</em><span class="accent">.</span>',
      'testi.lead':          'Честные слова основателей и команд, для которых я делал.',
      'trusted.label':       'Нам доверяют команды из',

      // quote
      'quote.body':          'Работающий MVP <em>в этом месяце</em> ценнее отполированной платформы <em>через год</em>.',
      'quote.foot':          'Принцип 01 / 04',

      // faq
      'faq.num':             '08 / FAQ',
      'faq.title':           'Частые <em>вопросы</em><span class="accent">.</span>',
      'faq.1.q':             'Сколько обычно длится проект?',
      'faq.1.a':             'MVP — 2–4 недели. Полные платформы — 6–12 недель. Боты — 1–2 недели. Оценки реалистичные, не оптимистичные — лучше пообещать меньше и сдать раньше.',
      'faq.2.q':             'Работаете с не-техническими основателями?',
      'faq.2.a':             'Большинство моих клиентов такие. Перевожу идеи в спецификации и объясняю каждое решение простым языком. Без жаргона и снисходительности.',
      'faq.3.q':             'Как устроены цены?',
      'faq.3.a':             'Фикс на чёткий объём, месячный ретейнер на регулярную работу. Боты от $500, веб-платформы от $2K, сложные AI-продукты от $5K.',
      'faq.4.q':             'Код останется у меня?',
      'faq.4.a':             '100%. Репозиторий, деплой, Figma, документация — всё ваше. Никакой привязки к подрядчику. Любой инженер сможет продолжить работу.',
      'faq.5.q':             'Можете влиться в существующую команду?',
      'faq.5.a':             'Да. Хорошо встраиваюсь в команды инженеров, дизайнеров и PM — без трёхнедельного разгона. PR в первый день, прогресс в первой неделе.',
      'faq.6.q':             'А если результат не понравится?',
      'faq.6.a':             'Итерируем на каждом этапе — никаких сюрпризов в финале. Если едем не туда, ловим это на первой неделе. Ваш фидбэк формирует каждый спринт.',

      // contact
      'contact.num':         '09 / Поговорим',
      'contact.title':       '<span>Есть</span> <em>проект</em><span class="accent">?</span><br><span>Давайте</span> <em>сделаем</em><span class="accent">.</span>',
      'contact.name':        'Ваше имя',
      'contact.name.ph':     'Анна Иванова',
      'contact.email':       'Email',
      'contact.email.ph':    'anna@company.com',
      'contact.type':        'Тип проекта',
      'contact.type.placeholder': 'Выберите тип',
      'contact.type.other':  'Что-то другое',
      'contact.budget':      'Бюджет',
      'contact.budget.placeholder': 'Выберите диапазон',
      'contact.budget.unsure': 'Пока не уверен',
      'contact.message':     'Расскажите о проекте',
      'contact.message.ph':  'Цели, сроки, всё, что мне стоит знать...',
      'contact.submit':      'Отправить заявку',
      'contact.submit.loading': 'Отправляю…',
      'contact.note':        'Отвечу в течение 24 ч. Без спама и автоответчиков.',
      'contact.aside.call':  'Удобнее созвон?',
      'contact.aside.telegram': 'Написать в Telegram',
      'contact.aside.email': 'Прямой email',
      'contact.trust.replies': 'Ответ в 24 часа',
      'contact.trust.open':  'Q2 / 2026 — открыт',
      'contact.err.required': 'Обязательно',
      'contact.err.email':    'Неверный email',
      'contact.err.message':  'Чуть подробнее (10+ символов)',
      'contact.status.fix':   'Поправьте подсвеченные поля.',
      'contact.status.opening': 'Открываю ваш почтовый клиент…',
      'contact.status.drafted': 'Письмо подготовлено в почтовом клиенте. Нажмите «Отправить».',
      'contact.status.gotIt':   'Спасибо — получил.',

      // footer
      'ft.tagline':          'Ателье из одного. Премиальные цифровые продукты для амбициозных команд по всему миру.',
      'ft.studio':           'Студия',
      'ft.connect':          'Связаться',
      'ft.office':           'Офис',
      'ft.office.city':      'Ташкент, UZ',
      'ft.office.hours':     '09:00 — 22:00 UZT',
      'ft.office.open':      'Q2 / 2026 — открыт',
      'ft.designed':         'Спроектировано и собрано в Ташкенте',
      'ft.available':        'Открыт',

      // newsletter
      'nl.heading':          '<em class="nl-accent">Сезонная</em> рассылка.',
      'nl.copy':             'Раз в сезон отправляю короткое письмо — что строю, что узнаю, кого ищу. Без спама и воды.',
      'nl.placeholder':      'вы@studio.com',
      'nl.emailLabel':       'Email-адрес',
      'nl.subscribe':        'Подписаться',
      'nl.subscribe.loading': 'Подписываю…',
      'nl.thanks':           'Спасибо за подписку.',
      'nl.error.email':      'Введите корректный email.',
      'nl.success':          'Вы в списке. Увидимся в сезон.',
      'nl.reassure.unsubscribe': '🔒 Отписаться можно в любой момент',
      'nl.reassure.tracking':    'Без трекинговых пикселей',
      'nl.reassure.frequency':   'Четыре раза в год',

      // easter egg
      'egg.text':            'Вы нашли <em>это</em>.',
      'egg.sub':             'Konami-код активирован',
      'egg.sub.reduced':     'Пасхалка найдена',
      'egg.again':           'Снова нашли <em>это</em>.',

      // case study modal
      'case.section.problem':  'Проблема',
      'case.section.solution': 'Решение',
      'case.section.built':    'Как я <em>собрал</em>',
      'case.section.outcome':  'Результат',
      'case.section.tech':     'Использованные <em>технологии</em>',
      'case.cta.text':         'Хотите <em>такое же</em>?',
      'case.cta.btn':          'Начать проект',
    },

    en: {
      // nav
      'nav.work':            'Work',
      'nav.atelier':         'Atelier',
      'nav.process':         'Process',
      'nav.contact':         'Contact',
      'nav.themeToggle':     'Toggle theme',
      'mm.email':            'Email',
      'mm.telegram':         'Telegram',
      'mm.github':           'GitHub',

      // live widget
      'live.label':          'Now building',

      // hero
      'hero.available':      'Available · Q2 2026',
      'hero.bio':            '<strong>Bilol Khakimov</strong> — fullstack engineer and founder of the <em>VioraLab</em> studio. Premium digital products: AI systems, web platforms, Telegram empires.',
      'hero.stat.years':     'Years of craft',
      'hero.stat.shipped':   'Shipped products',
      'hero.stat.curiosity': 'Curiosity',
      'hero.scroll':         'Scroll',

      // work
      'work.num':            '02 / Work',
      'work.title':          '<span>Selected</span> <em>launches</em><span class="accent">.</span>',
      'work.lead':           "A small slice of recent work. Each one was scoped, designed, built, and shipped end-to-end from this studio.",
      'work.archive':        'See full archive',

      // projects
      'proj.smartassist.desc': 'GPT-powered assistant for sales teams. Drafts proposals, summarizes calls, and updates CRM in real time. Cut sales cycle by 38%.',
      'proj.smartassist.role': 'Lead Engineer',
      'proj.smartassist.meta': 'concept → launch',
      'proj.orderbot.desc':    'Multi-vendor commerce on Telegram. Stripe integration, delivery routing, AI customer support. Serves 50K+ users daily.',
      'proj.orderbot.meta':    'daily users',
      'proj.eduflow.desc':     'Learning platform with adaptive paths, live cohorts, and proctored exams. From sketch to scale, end-to-end ownership.',
      'proj.eduflow.meta':     'learners',
      'proj.finapi.desc':      'High-throughput payments backbone with idempotent ledger, webhook orchestration, and 99.98% uptime SLA.',
      'proj.finapi.meta':      'uptime',
      'proj.marketplace.desc': 'Vendor marketplace with smart search, escrow payments, and reputation system. $2M+ GMV in first year.',
      'proj.marketplace.meta': 'GMV',
      'role.founder':        'Founder',
      'role.lead':           'Lead Engineer',

      // atelier
      'atelier.num':         '03 / Atelier',
      'atelier.title':       '<em>Built</em> by hand<span class="accent">.</span>',
      'atelier.lead':        'An atelier of one. Same person designs the system, writes the code, ships the deploy, and answers the support email. The handoffs are gone — and so are the excuses.',
      'atelier.p1':          'Four years in. Thirty-plus shipped products: AI assistants used by teams of 200, marketplaces moving millions, fintech APIs powering payments, taxi platforms serving cities, Telegram bots reaching tens of thousands.',
      'atelier.p2':          'I take fewer projects to do them well. Each one gets weekly demos, transparent invoicing, and a real human who replies in under a day.',

      // kv
      'kv.role':             'Role',
      'kv.role.v':           'Founder · Engineer',
      'kv.studio':           'Studio',
      'kv.stack':            'Stack',
      'kv.languages':        'Languages',
      'kv.based':            'Based in',
      'kv.openfor':          'Open for',
      'kv.openfor.v':        'Product · Contract',

      // stack
      'stack.num':           '04 / Stack',
      'stack.title':         'Tools <em>I trust</em><span class="accent">.</span>',

      // process
      'process.num':         '05 / Process',
      'process.title':       'How we <em>work</em><span class="accent">.</span>',
      'proc.1.h':            'Discovery <em>call</em>',
      'proc.1.p':            '30 minutes to align. Goals, constraints, dream outcome — written down before anything is sketched.',
      'proc.1.t':            '~ 30 min',
      'proc.2.h':            'Scope <em>& plan</em>',
      'proc.2.p':            'Detailed proposal: features, milestones, pricing. In your hands within 48 hours, no fine print.',
      'proc.2.t':            '~ 48 h',
      'proc.3.h':            'Design <em>phase</em>',
      'proc.3.p':            'UX flows + UI in Figma before code starts. You see the product before paying for the build.',
      'proc.3.t':            '1—2 weeks',
      'proc.4.h':            'Build <em>sprints</em>',
      'proc.4.p':            "Weekly demos, live access, transparent progress. No \"trust me, it's coming.\"",
      'proc.4.t':            '2—8 weeks',
      'proc.5.h':            'Launch <em>& handover</em>',
      'proc.5.p':            'QA, deploy, docs, training. Repo is yours, infra is yours, knowledge is yours.',
      'proc.5.t':            '~ 1 week',
      'proc.6.h':            'Ongoing <em>care</em>',
      'proc.6.p':            'Maintenance, new features, scaling — on a monthly retainer or per-sprint basis.',
      'proc.6.t':            'Optional',

      // pricing
      'pricing.num':         '06 / Estimate',
      'pricing.title':       'Ballpark <em>your project</em><span class="accent">.</span>',
      'pricing.lead':        'A quick estimate based on scope. Final quote comes after a discovery call.',
      'pricing.type':        'Project type',
      'pricing.type.ai':     'AI Product',
      'pricing.type.web':    'Web Platform',
      'pricing.type.bot':    'Telegram Bot',
      'pricing.type.auto':   'Automation',
      'pricing.from':        'from',
      'pricing.scope':       'Scope',
      'pricing.timeline':    'Timeline',
      'pricing.addons':      'Add-ons',
      'pricing.estimate':    'Estimated investment',
      'pricing.continue':    'Continue with this scope',
      'pricing.disclaimer':  'Indicative range. Final quote within 48h after discovery.',
      'scope.mvp':           'MVP',
      'scope.light':         'Light',
      'scope.standard':      'Standard',
      'scope.complex':       'Complex',
      'scope.enterprise':    'Enterprise',
      'time.rush':           'Rush',
      'time.rush.sub':       '2–3 weeks',
      'time.standard':       'Standard',
      'time.standard.sub':   '4–8 weeks',
      'time.relaxed':        'Relaxed',
      'time.relaxed.sub':    '8+ weeks',
      'addon.design':        'UI/UX design from scratch',
      'addon.brand':         'Brand identity & logo',
      'addon.ai':            'AI / GPT integration',
      'addon.ops':           'DevOps / CI / cloud setup',
      'addon.care':          '3-month maintenance retainer',
      'breakdown.core':      'Core build',

      // testimonials
      'testi.num':           '07 / Words',
      'testi.title':         'What clients <em>say</em><span class="accent">.</span>',
      'testi.lead':          "Honest words from founders and teams I've shipped for.",
      'trusted.label':       'Trusted by teams at',

      // quote
      'quote.body':          'A working MVP <em>this month</em> is worth more than a polished platform <em>next year</em>.',
      'quote.foot':          'Principle 01 / 04',

      // faq
      'faq.num':             '08 / FAQ',
      'faq.title':           'Common <em>questions</em><span class="accent">.</span>',
      'faq.1.q':             'How long does a typical project take?',
      'faq.1.a':             'MVPs ship in 2–4 weeks. Full platforms in 6–12 weeks. Bots in 1–2 weeks. Estimates are realistic, not optimistic — better to under-promise and ship early than the other way around.',
      'faq.2.q':             'Do you work with non-tech founders?',
      'faq.2.a':             'Most of my clients are. I translate ideas into specs and walk through every decision in plain language. No jargon, no condescension.',
      'faq.3.q':             'What does pricing look like?',
      'faq.3.a':             'Fixed-price for defined scope, monthly retainer for ongoing work. Bots from $500, web platforms from $2K, complex AI products from $5K.',
      'faq.4.q':             'Will I own the code?',
      'faq.4.a':             '100%. Repo, deployment, Figma, docs — all yours. No vendor lock-in, ever. You can hire any engineer to continue the work.',
      'faq.5.q':             'Can you join an existing team?',
      'faq.5.a':             "Yes. I integrate well with existing engineers, designers, and PMs — and I don't need a 3-week ramp-up. Same-day pull requests, week-one progress.",
      'faq.6.q':             "What if I don't like the result?",
      'faq.6.a':             "We iterate at every milestone — no big reveal surprises. If we're heading in the wrong direction, we catch it in week one. Your feedback shapes every sprint.",

      // contact
      'contact.num':         "09 / Let's talk",
      'contact.title':       '<span>Have a</span> <em>project</em><span class="accent">?</span><br><span>Let\'s</span> <em>build it</em><span class="accent">.</span>',
      'contact.name':        'Your name',
      'contact.name.ph':     'Jane Doe',
      'contact.email':       'Email',
      'contact.email.ph':    'jane@company.com',
      'contact.type':        'Project type',
      'contact.type.placeholder': 'Select type',
      'contact.type.other':  'Something else',
      'contact.budget':      'Budget',
      'contact.budget.placeholder': 'Select range',
      'contact.budget.unsure': 'Not sure yet',
      'contact.message':     'Tell me about it',
      'contact.message.ph':  'Goals, timeline, anything else I should know...',
      'contact.submit':      'Send inquiry',
      'contact.submit.loading': 'Sending…',
      'contact.note':        'Reply within 24h. No spam, no autoresponders.',
      'contact.aside.call':  'Prefer a call?',
      'contact.aside.telegram': 'Book on Telegram',
      'contact.aside.email': 'Direct email',
      'contact.trust.replies': 'Replies under 24h',
      'contact.trust.open':  'Q2 / 2026 — open',
      'contact.err.required': 'Required',
      'contact.err.email':    'Invalid email',
      'contact.err.message':  'Tell me a bit more (10+ chars)',
      'contact.status.fix':   'Please fix the highlighted fields.',
      'contact.status.opening': 'Opening your email client…',
      'contact.status.drafted': 'Drafted in your email client. Hit send to deliver.',
      'contact.status.gotIt':   'Thanks — got it.',

      // footer
      'ft.tagline':          'Atelier of one. Premium digital products for ambitious teams worldwide.',
      'ft.studio':           'Studio',
      'ft.connect':          'Connect',
      'ft.office':           'Office',
      'ft.office.city':      'Tashkent, UZ',
      'ft.office.hours':     '09:00 — 22:00 UZT',
      'ft.office.open':      'Q2 / 2026 — open',
      'ft.designed':         'Designed and built in Tashkent',
      'ft.available':        'Available',

      // newsletter
      'nl.heading':          'Get a <em class="nl-accent">quarterly</em> note.',
      'nl.copy':             "Once a season I send a short letter — what I'm building, what I'm learning, who I'm hiring for. No spam, no fluff.",
      'nl.placeholder':      'you@studio.com',
      'nl.emailLabel':       'Email address',
      'nl.subscribe':        'Subscribe',
      'nl.subscribe.loading': 'Subscribing…',
      'nl.thanks':           'Thanks for subscribing.',
      'nl.error.email':      'Please enter a valid email.',
      'nl.success':          "You're on the list. See you in a season.",
      'nl.reassure.unsubscribe': '🔒 Unsubscribe anytime',
      'nl.reassure.tracking':    'No tracking pixels',
      'nl.reassure.frequency':   'Sent four times a year',

      // easter egg
      'egg.text':            'You found <em>it</em>.',
      'egg.sub':             'Konami code unlocked',
      'egg.sub.reduced':     'Easter egg discovered',
      'egg.again':           'You found <em>it</em> again.',

      // case study modal
      'case.section.problem':  'The <em>problem</em>',
      'case.section.solution': 'The <em>solution</em>',
      'case.section.built':    'How I <em>built it</em>',
      'case.section.outcome':  'The <em>outcome</em>',
      'case.section.tech':     'Tech <em>used</em>',
      'case.cta.text':         'Want something <em>like this</em>?',
      'case.cta.btn':          'Start a project',
    },
  };

  const LANG_KEY = 'folio.lang';
  let currentLang = 'uz';

  function detectLang(){
    let saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch(_){}
    if (saved && DICT[saved]) return saved;
    const nav = (navigator.language || navigator.userLanguage || 'uz').toLowerCase();
    if (nav.indexOf('ru') === 0) return 'ru';
    if (nav.indexOf('en') === 0) return 'en';
    return 'uz';
  }

  function t(key){
    const dict = DICT[currentLang] || DICT.uz;
    if (key in dict) return dict[key];
    if (key in DICT.en) return DICT.en[key];
    return key;
  }

  function applyLanguage(code){
    if (!DICT[code]) code = 'uz';
    currentLang = code;
    document.documentElement.setAttribute('lang', code);
    try { localStorage.setItem(LANG_KEY, code); } catch(_){}

    // Walk text nodes
    $$('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (!key) return;
      const value = t(key);
      if (value == null) return;
      el.innerHTML = value;
    });

    // Walk attribute translations
    $$('[data-i18n-attr]').forEach(el => {
      const spec = el.getAttribute('data-i18n-attr');
      if (!spec) return;
      spec.split(',').forEach(pair => {
        const [attr, key] = pair.split(':').map(s => s && s.trim());
        if (!attr || !key) return;
        const value = t(key);
        if (value == null) return;
        el.setAttribute(attr, value);
      });
    });

    // Update active button state on both switchers
    $$('.lang-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.lang === code);
      btn.setAttribute('aria-pressed', btn.dataset.lang === code ? 'true' : 'false');
    });

    // Notify dynamic content (case study modal, calc breakdown, etc.)
    document.dispatchEvent(new CustomEvent('lang:change', { detail: { lang: code } }));
  }

  // Wire up language switcher buttons
  $$('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.lang;
      if (code) applyLanguage(code);
    });
  });

  // Expose for testing & for renderCase / calc / forms to look up keys
  window.t = t;
  window.applyLanguage = applyLanguage;
  window.__i18n = { DICT, get current(){ return currentLang; } };

  // Initial apply
  applyLanguage(detectLang());


  /* =============================================
     PRICING CALCULATOR
     - Live estimate from type * scope * time + add-ons
     - Updates panel in real time
     - Continue → prefills contact form & scrolls to it
     ============================================= */
  const calc = $('#pricing');
  if (calc){
    const typeOpts = $$('.calc-opt[data-group="type"]', calc);
    const timeOpts = $$('.calc-opt-mini[data-group="time"]', calc);
    const slider = $('#scopeSlider');
    const scopeLbl = $('#scopeLbl');
    const addons = $$('.calc-addon input', calc);
    const lowEl = $('#calcLow');
    const highEl = $('#calcHigh');
    const noteEl = $('#calcNote');
    const breakdownEl = $('#calcBreakdown');
    const continueBtn = $('#calcContinue');

    const SCOPE_LABELS = ['MVP', 'Light', 'Standard', 'Complex', 'Enterprise'];
    const SCOPE_KEYS   = ['scope.mvp', 'scope.light', 'scope.standard', 'scope.complex', 'scope.enterprise'];
    const SCOPE_MULT = [0.7, 0.85, 1.0, 1.45, 2.1];

    const TYPE_LABELS = {
      ai:   'AI product',
      web:  'Web platform',
      bot:  'Telegram bot',
      auto: 'Automation',
    };
    const TYPE_KEYS = {
      ai:   'pricing.type.ai',
      web:  'pricing.type.web',
      bot:  'pricing.type.bot',
      auto: 'pricing.type.auto',
    };
    const TIME_LABELS = {
      rush:     'Rush (2–3 wks)',
      standard: 'Standard (4–8 wks)',
      relaxed:  'Relaxed (8+ wks)',
    };
    const TIME_KEYS = {
      rush:     ['time.rush', 'time.rush.sub'],
      standard: ['time.standard', 'time.standard.sub'],
      relaxed:  ['time.relaxed', 'time.relaxed.sub'],
    };

    const tt = (k) => (typeof window.t === 'function' ? window.t(k) : k);
    function scopeLabel(idx){ return tt(SCOPE_KEYS[idx] || 'scope.standard'); }
    function typeLabel(key){ return tt(TYPE_KEYS[key] || 'pricing.type.web'); }
    function timeLabel(key){
      const pair = TIME_KEYS[key] || TIME_KEYS.standard;
      return `${tt(pair[0])} (${tt(pair[1])})`;
    }

    function getActive(group){
      const list = group === 'type' ? typeOpts : timeOpts;
      return list.find(o => o.classList.contains('is-active')) || list[0];
    }

    function formatMoney(n){
      if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1).replace(/\.0$/, '') + 'K';
      return String(n);
    }

    function updateSliderFill(){
      if (!slider) return;
      const min = +slider.min || 1;
      const max = +slider.max || 5;
      const v = +slider.value;
      const p = ((v - min) / (max - min)) * 100;
      slider.style.setProperty('--p', p + '%');
    }

    function compute(){
      const tBtn = getActive('type');
      const timeBtn = getActive('time');
      const base = +tBtn.dataset.base || 3500;
      const mult = +timeBtn.dataset.mult || 1;
      const scopeIdx = (+slider.value) - 1;
      const scopeMult = SCOPE_MULT[scopeIdx] || 1;

      let core = base * scopeMult * mult;

      // Add-ons
      const activeAddons = addons.filter(a => a.checked);
      const addonsTotal = activeAddons.reduce((s, a) => s + (+a.dataset.add || 0), 0);

      const total = core + addonsTotal;
      // Range: ±18% around the central estimate
      const low = Math.round(total * 0.82 / 100) * 100;
      const high = Math.round(total * 1.18 / 100) * 100;

      lowEl.textContent  = '$' + formatMoney(low);
      highEl.textContent = '$' + formatMoney(high);
      // First number doesn't repeat $
      lowEl.textContent = formatMoney(low);

      const typeKey = tBtn.dataset.value;
      const timeKey = timeBtn.dataset.value;
      noteEl.textContent = `${typeLabel(typeKey)} · ${scopeLabel(scopeIdx)} · ${timeLabel(timeKey)}`;

      // Breakdown
      breakdownEl.innerHTML = `
        <div class="breakdown-row"><span>${tt('breakdown.core')}</span><span>$${formatMoney(Math.round(core/100)*100)}</span></div>
        ${activeAddons.length ? activeAddons.map(a => `
          <div class="breakdown-row"><span>+ ${a.parentElement.querySelector('.addon-text').textContent}</span><span>+$${formatMoney(+a.dataset.add)}</span></div>
        `).join('') : ''}
      `;

      // Update scope label
      if (scopeLbl) scopeLbl.textContent = scopeLabel(scopeIdx);

      // Stash a summary on the button so Continue can build the prefill
      if (continueBtn){
        continueBtn.dataset.summary = JSON.stringify({
          type:   typeLabel(typeKey),
          typeKey,
          scope:  scopeLabel(scopeIdx),
          time:   timeLabel(timeKey),
          range:  `$${formatMoney(low)} — $${formatMoney(high)}`,
          addons: activeAddons.map(a => a.parentElement.querySelector('.addon-text').textContent),
        });
      }
    }

    // Group selection
    function selectInGroup(group, target){
      const list = group === 'type' ? typeOpts : timeOpts;
      list.forEach(o => o.classList.toggle('is-active', o === target));
      compute();
    }
    typeOpts.forEach(b => b.addEventListener('click', () => selectInGroup('type', b)));
    timeOpts.forEach(b => b.addEventListener('click', () => selectInGroup('time', b)));

    if (slider){
      slider.addEventListener('input', () => { updateSliderFill(); compute(); });
      updateSliderFill();
    }
    addons.forEach(a => a.addEventListener('change', compute));

    // Continue → prefill contact form, scroll, focus first field
    if (continueBtn){
      continueBtn.addEventListener('click', () => {
        const summary = continueBtn.dataset.summary ? JSON.parse(continueBtn.dataset.summary) : null;
        const fType = $('#fType');
        const fBudget = $('#fBudget');
        const fMessage = $('#fMessage');
        const fName = $('#fName');

        if (summary){
          // Map calc type → form select option (use language-agnostic typeKey)
          const typeMapByKey = {
            ai:   'AI Product',
            web:  'Web Platform',
            bot:  'Telegram Bot',
            auto: 'Automation',
          };
          const formTypeValue = typeMapByKey[summary.typeKey];
          if (fType && formTypeValue){
            fType.value = formTypeValue;
            const wrap = fType.closest('.field');
            if (wrap){ wrap.classList.remove('is-invalid'); wrap.classList.add('is-valid'); }
          }
          // Pick a budget tier closest to the estimate range
          if (fBudget){
            const lowK = parseFloat(String(summary.range).replace(/[^\d.]/g, '').split('—')[0] || '0');
            let target = '$5K — $10K';
            if (lowK <= 5)        target = '$2K — $5K';
            else if (lowK <= 10)  target = '$5K — $10K';
            else if (lowK <= 25)  target = '$10K — $25K';
            else                  target = '$25K+';
            fBudget.value = target;
            const wrap = fBudget.closest('.field');
            if (wrap){ wrap.classList.remove('is-invalid'); wrap.classList.add('is-valid'); }
          }
          if (fMessage){
            const lines = [
              `Project: ${summary.type}`,
              `Scope: ${summary.scope}`,
              `Timeline: ${summary.time}`,
              `Estimated range: ${summary.range}`,
            ];
            if (summary.addons && summary.addons.length){
              lines.push('Add-ons: ' + summary.addons.join(', '));
            }
            lines.push('', '— Notes:');
            fMessage.value = lines.join('\n');
            const counterEl = $('#fMsgCount');
            if (counterEl) counterEl.textContent = String(fMessage.value.length);
          }
        }

        // Scroll to contact and focus name
        const target = $('#contact');
        if (target){
          if (lenis) lenis.scrollTo(target, { offset: -80, duration: 1.2 });
          else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
          setTimeout(() => { if (fName) fName.focus(); }, lenis ? 1300 : 700);
        }
      });
    }

    // Initial compute
    compute();

    // Re-compute when language changes so labels (note, breakdown, scope) translate
    document.addEventListener('lang:change', compute);
  }

  /* =============================================
     LIVE "NOW BUILDING" WIDGET
     - Rotates through current work items
     - Smooth fade/slide transition
     - Pauses when tab hidden (and reduced-motion = no rotation)
     ============================================= */
  const liveWidget = $('#liveWidget');
  const liveRotator = $('#liveRotator');

  if (liveWidget && liveRotator){
    const ITEMS = [
      'FastAPI checkout flow',
      'GPT-4 RAG agent',
      'Next.js dashboard refactor',
      'Stripe escrow integration',
      'WebGL portfolio',
      'Telegram mini-app',
      'PostgreSQL ledger schema',
    ];

    // Reveal widget after loader settles
    setTimeout(() => liveWidget.classList.add('is-ready'), 1600);

    let currentIdx = 0;
    let timer = null;
    const ROTATE_MS = 3500;

    function rotate(){
      const oldEl = liveRotator.querySelector('.live-item');
      const nextIdx = (currentIdx + 1) % ITEMS.length;
      const newEl = document.createElement('span');
      newEl.className = 'live-item is-in';
      newEl.textContent = ITEMS[nextIdx];
      liveRotator.appendChild(newEl);

      // Force reflow so the transition kicks in
      // eslint-disable-next-line no-unused-expressions
      newEl.offsetHeight;

      requestAnimationFrame(() => {
        if (oldEl){
          oldEl.classList.remove('is-active');
          oldEl.classList.add('is-out');
        }
        newEl.classList.remove('is-in');
        newEl.classList.add('is-active');
      });

      // Cleanup the old node after the transition completes
      setTimeout(() => { if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl); }, 700);
      currentIdx = nextIdx;
    }

    function start(){
      if (reduced) return;          // Don't rotate if user prefers reduced motion
      if (timer) return;
      timer = setInterval(rotate, ROTATE_MS);
    }
    function stop(){
      if (timer){ clearInterval(timer); timer = null; }
    }

    // Initial active state
    const first = liveRotator.querySelector('.live-item');
    if (first) first.classList.add('is-active');

    // Start after the widget is visible
    setTimeout(start, 2400);

    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());

    // Update accessible label so screen readers always know what's "now"
    liveWidget.setAttribute('aria-live', 'polite');
  }

  /* =============================================
     TESTIMONIALS CAROUSEL
     - Native scroll-snap (with custom controls)
     - Autoplay (paused on hover/visibility/interact)
     - Dot pagination synced with scroll
     - 3D tilt on hover (desktop)
     ============================================= */
  const testiTrack = $('#testiTrack');
  const testiDotsEl = $('#testiDots');
  const testiPrev = $('#testiPrev');
  const testiNext = $('#testiNext');

  if (testiTrack){
    const cards = $$('.testi-card', testiTrack);
    let activeIdx = 0;
    let userInteracted = false;
    let autoplayTimer = null;

    // Build dots
    if (testiDotsEl){
      cards.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Testimonial ${i + 1} of ${cards.length}`);
        if (i === 0){ dot.classList.add('is-active'); dot.setAttribute('aria-selected', 'true'); }
        dot.addEventListener('click', () => goTo(i, true));
        testiDotsEl.appendChild(dot);
      });
    }

    function getCardWidth(){
      if (!cards[0]) return 0;
      const r1 = cards[0].getBoundingClientRect();
      const r2 = cards[1] ? cards[1].getBoundingClientRect() : null;
      return r2 ? (r2.left - r1.left) : r1.width;
    }

    function goTo(idx, fromUser){
      if (idx < 0) idx = cards.length - 1;
      if (idx >= cards.length) idx = 0;
      const target = cards[idx];
      if (!target) return;
      // Use scrollLeft for precise control even with scroll-snap
      const trackRect = testiTrack.getBoundingClientRect();
      const cardRect = target.getBoundingClientRect();
      const offset = cardRect.left - trackRect.left + testiTrack.scrollLeft;
      // Center the card within the visible track
      const center = offset - (testiTrack.clientWidth - cardRect.width) / 2;
      testiTrack.scrollTo({ left: Math.max(0, center), behavior: 'smooth' });
      if (fromUser) userInteracted = true;
    }

    function updateActive(){
      // Find which card center is closest to track center
      const trackCenter = testiTrack.scrollLeft + testiTrack.clientWidth / 2;
      let best = 0, bestDist = Infinity;
      cards.forEach((c, i) => {
        const cardCenter = c.offsetLeft + c.offsetWidth / 2;
        const d = Math.abs(cardCenter - trackCenter);
        if (d < bestDist){ bestDist = d; best = i; }
      });
      if (best === activeIdx) return;
      activeIdx = best;
      if (testiDotsEl){
        Array.from(testiDotsEl.children).forEach((d, i) => {
          d.classList.toggle('is-active', i === activeIdx);
          d.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
        });
      }
    }

    // Sync dots while scrolling
    let scrollTicking = false;
    testiTrack.addEventListener('scroll', () => {
      if (!scrollTicking){
        requestAnimationFrame(() => { updateActive(); scrollTicking = false; });
        scrollTicking = true;
      }
    }, { passive: true });

    if (testiPrev) testiPrev.addEventListener('click', () => goTo(activeIdx - 1, true));
    if (testiNext) testiNext.addEventListener('click', () => goTo(activeIdx + 1, true));

    // Keyboard ←/→ when track is focused
    testiTrack.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft'){ e.preventDefault(); goTo(activeIdx - 1, true); }
      else if (e.key === 'ArrowRight'){ e.preventDefault(); goTo(activeIdx + 1, true); }
    });
    testiTrack.setAttribute('tabindex', '0');

    // Autoplay (5s) — pauses on hover, focus-within, off-screen, or after interaction
    function startAutoplay(){
      stopAutoplay();
      autoplayTimer = setInterval(() => {
        if (userInteracted) return;
        goTo((activeIdx + 1) % cards.length, false);
      }, 5500);
    }
    function stopAutoplay(){
      if (autoplayTimer){ clearInterval(autoplayTimer); autoplayTimer = null; }
    }

    testiTrack.addEventListener('mouseenter', stopAutoplay);
    testiTrack.addEventListener('mouseleave', () => { if (!userInteracted) startAutoplay(); });
    testiTrack.addEventListener('focusin', stopAutoplay);
    document.addEventListener('visibilitychange', () => document.hidden ? stopAutoplay() : startAutoplay());

    // Start autoplay only when section is in view
    const testiSection = $('#testimonials');
    if ('IntersectionObserver' in window && testiSection){
      const io = new IntersectionObserver(es => {
        es.forEach(en => en.isIntersecting ? startAutoplay() : stopAutoplay());
      }, { threshold: 0.3 });
      io.observe(testiSection);
    } else {
      startAutoplay();
    }

    // 3D tilt on hover (desktop, no reduced-motion)
    if (fine && !reduced){
      cards.forEach(card => {
        card.addEventListener('mousemove', e => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          const tx = (y - 0.5) * 6;   // tilt X (around X-axis)
          const ty = (x - 0.5) * -6;  // tilt Y (around Y-axis)
          if (window.gsap){
            gsap.to(card, { rotateX: tx, rotateY: ty, duration: 0.5, ease: 'power3.out' });
          } else {
            card.style.transform = `rotateX(${tx}deg) rotateY(${ty}deg)`;
          }
        });
        card.addEventListener('mouseleave', () => {
          if (window.gsap){
            gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
          } else {
            card.style.transform = '';
          }
        });
      });
    }

    // Initial dot sync after layout
    requestAnimationFrame(updateActive);
    window.addEventListener('resize', () => requestAnimationFrame(updateActive));
  }

  /* =============================================
     CONTACT FORM (inline lead capture)
     - Real-time validation
     - Honeypot spam protection
     - Mailto fallback (no backend wired yet)
     - Character counter
     - Loading & success states
     ============================================= */
  const form = $('#contactForm');

  if (form){
    const fields = {
      name:    form.querySelector('#fName'),
      email:   form.querySelector('#fEmail'),
      type:    form.querySelector('#fType'),
      budget:  form.querySelector('#fBudget'),
      message: form.querySelector('#fMessage'),
    };
    const honeypot = form.querySelector('input[name="website"]');
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitText = $('#fSubmitText');
    const statusEl = $('#formStatus');
    const counterEl = $('#fMsgCount');

    const MAX_MESSAGE = 1000;
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

    // Character counter for message
    if (fields.message && counterEl){
      fields.message.setAttribute('maxlength', MAX_MESSAGE);
      const updateCounter = () => {
        const len = fields.message.value.length;
        counterEl.textContent = String(len);
        const parent = counterEl.parentElement;
        parent.classList.toggle('is-near', len > MAX_MESSAGE * 0.85 && len <= MAX_MESSAGE);
        parent.classList.toggle('is-over', len >= MAX_MESSAGE);
      };
      fields.message.addEventListener('input', updateCounter);
      updateCounter();
    }

    // Validation rules
    function validateField(key){
      const el = fields[key];
      if (!el) return true;
      const wrap = el.closest('.field');
      const errEl = form.querySelector(`[data-error-for="${el.id}"]`);
      const v = el.value.trim();
      let error = '';

      if (!v){
        error = (typeof window.t === 'function') ? window.t('contact.err.required') : 'Required';
      } else if (key === 'email' && !EMAIL_RE.test(v)){
        error = (typeof window.t === 'function') ? window.t('contact.err.email') : 'Invalid email';
      } else if (key === 'message' && v.length < 10){
        error = (typeof window.t === 'function') ? window.t('contact.err.message') : 'Tell me a bit more (10+ chars)';
      }

      if (wrap){
        wrap.classList.toggle('is-invalid', !!error);
        wrap.classList.toggle('is-valid', !error && !!v);
      }
      if (errEl) errEl.textContent = error;
      return !error;
    }

    function validateAll(){
      let ok = true;
      Object.keys(fields).forEach(k => { if (!validateField(k)) ok = false; });
      return ok;
    }

    // Validate on blur (subtle, not aggressive while typing)
    Object.keys(fields).forEach(k => {
      const el = fields[k];
      if (!el) return;
      el.addEventListener('blur', () => validateField(k));
      // Once a field has been marked invalid, re-validate on each input
      el.addEventListener('input', () => {
        const wrap = el.closest('.field');
        if (wrap && wrap.classList.contains('is-invalid')) validateField(k);
      });
    });

    // Status helpers
    function setStatus(message, type){
      if (!statusEl) return;
      statusEl.textContent = message;
      statusEl.classList.remove('is-success', 'is-error', 'is-info');
      statusEl.classList.add('is-visible', 'is-' + type);
    }
    function clearStatus(){
      if (!statusEl) return;
      statusEl.classList.remove('is-visible', 'is-success', 'is-error', 'is-info');
      statusEl.textContent = '';
    }

    function setLoading(loading){
      if (!submitBtn) return;
      submitBtn.classList.toggle('is-loading', loading);
      submitBtn.disabled = loading;
      if (submitText){
        const tt = (k, fb) => (typeof window.t === 'function' ? window.t(k) : fb);
        submitText.textContent = loading
          ? tt('contact.submit.loading', 'Sending…')
          : tt('contact.submit', 'Send inquiry');
      }
    }

    // Build mailto URL (used as graceful fallback when no backend exists)
    function buildMailto(data){
      const subject = `Project inquiry — ${data.type} (${data.budget})`;
      const body = [
        `From: ${data.name} <${data.email}>`,
        `Project type: ${data.type}`,
        `Budget: ${data.budget}`,
        '',
        data.message,
        '',
        '— Sent from bilol.dev contact form',
      ].join('\n');
      return `mailto:azamatkhakimov366@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      clearStatus();

      // Honeypot — silently drop bots
      if (honeypot && honeypot.value){
        // Pretend success so bots think they got through
        setStatus(typeof window.t === 'function' ? window.t('contact.status.gotIt') : 'Thanks — got it.', 'success');
        return;
      }

      if (!validateAll()){
        setStatus(typeof window.t === 'function' ? window.t('contact.status.fix') : 'Please fix the highlighted fields.', 'error');
        // Focus first invalid
        const firstInvalid = form.querySelector('.field.is-invalid input, .field.is-invalid select, .field.is-invalid textarea');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const data = {
        name:    fields.name.value.trim(),
        email:   fields.email.value.trim(),
        type:    fields.type.value,
        budget:  fields.budget.value,
        message: fields.message.value.trim(),
      };

      setLoading(true);
      setStatus(typeof window.t === 'function' ? window.t('contact.status.opening') : 'Opening your email client…', 'info');

      // No backend wired yet — open mailto as a graceful default. The button
      // is reset shortly after so the user can resubmit if needed.
      const mailto = buildMailto(data);

      // Tiny artificial delay so the user perceives feedback (and the email
      // client has a moment to launch on slower devices)
      setTimeout(() => {
        window.location.href = mailto;
      }, 320);

      setTimeout(() => {
        setLoading(false);
        setStatus(typeof window.t === 'function' ? window.t('contact.status.drafted') : 'Drafted in your email client. Hit send to deliver.', 'success');
        form.reset();
        Object.values(fields).forEach(el => {
          if (!el) return;
          const wrap = el.closest('.field');
          if (wrap) wrap.classList.remove('is-valid', 'is-invalid');
        });
        if (counterEl) counterEl.textContent = '0';
      }, 1500);
    });

    // Reset status when user starts typing again
    Object.values(fields).forEach(el => {
      if (!el) return;
      el.addEventListener('focus', () => {
        if (statusEl && statusEl.classList.contains('is-error')) clearStatus();
      });
    });
  }

  /* ========== NEWSLETTER SIGNUP ========== */
  (function setupNewsletter(){
    const form = $('#newsletterForm');
    const statusEl = $('#newsletterStatus');
    if (!form || !statusEl) return;

    const wrap = form.parentElement;
    const input = form.querySelector('.nl-input');
    const submit = form.querySelector('.nl-submit');
    const submitLabel = submit ? submit.querySelector('.nl-submit-label') : null;
    const honey = form.querySelector('input[name="company"]');
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    const STORAGE_KEY = 'folio.newsletter';
    const DONE_KEY = 'folio.newsletterDone';

    function setStatus(msg, kind){
      statusEl.textContent = msg || '';
      statusEl.classList.remove('is-error', 'is-success', 'is-visible');
      if (!msg) return;
      statusEl.classList.add('is-visible');
      if (kind === 'error') statusEl.classList.add('is-error');
      if (kind === 'success') statusEl.classList.add('is-success');
    }
    function clearStatus(){
      statusEl.textContent = '';
      statusEl.classList.remove('is-error', 'is-success', 'is-visible');
      form.classList.remove('is-invalid');
    }
    function setLoading(on){
      if (!submit) return;
      submit.disabled = !!on;
      if (submitLabel){
        const tt = (k, fb) => (typeof window.t === 'function' ? window.t(k) : fb);
        submitLabel.textContent = on ? tt('nl.subscribe.loading', 'Subscribing…') : tt('nl.subscribe', 'Subscribe');
      }
    }
    function showThankYou(){
      const thanks = document.createElement('div');
      thanks.className = 'nl-thanks';
      const msg = (typeof window.t === 'function') ? window.t('nl.thanks') : 'Thanks for subscribing.';
      thanks.innerHTML = '<i aria-hidden="true"></i><span>' + msg + '</span>';
      form.replaceWith(thanks);
      statusEl.remove();
    }

    // Already subscribed? Replace form with thank-you state.
    let alreadyDone = false;
    try { alreadyDone = localStorage.getItem(DONE_KEY) === '1'; } catch(_){}
    if (alreadyDone){ showThankYou(); return; }

    // Reset error state on typing/focus
    if (input){
      input.addEventListener('input', () => {
        if (statusEl.classList.contains('is-error')) clearStatus();
      });
    }

    form.addEventListener('submit', e => {
      e.preventDefault();

      // Honeypot — silently drop bot submissions
      if (honey && honey.value.trim() !== '') return;

      const email = (input && input.value || '').trim();
      if (!EMAIL_RE.test(email)){
        form.classList.add('is-invalid');
        setStatus(typeof window.t === 'function' ? window.t('nl.error.email') : 'Please enter a valid email.', 'error');
        if (input) input.focus();
        return;
      }

      setLoading(true);
      setStatus(typeof window.t === 'function' ? window.t('nl.subscribe.loading') : 'Subscribing…', '');

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ email, ts: Date.now() }));
      } catch(_){}

      setTimeout(() => {
        try { localStorage.setItem(DONE_KEY, '1'); } catch(_){}
        setStatus(typeof window.t === 'function' ? window.t('nl.success') : "You're on the list. See you in a season.", 'success');
        if (input) input.value = '';
        setTimeout(() => {
          setLoading(false);
          showThankYou();
        }, 2000);
      }, 800);
    });

    // ESC clears any visible error status
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && statusEl.classList.contains('is-error')) clearStatus();
    });
  })();

  /* =============================================
     EASTER EGG — Konami code + 5-tap brand mark
     - Sequence: ↑ ↑ ↓ ↓ ← → ← → B A
     - Spawns 2D confetti, shows centered overlay
     - Respects prefers-reduced-motion
     - Persists trigger count to localStorage
     ============================================= */
  (function eggInit(){
    const overlay = $('#eggOverlay');
    const canvas  = $('#eggCanvas');
    const textEl  = $('#eggText');
    const subEl   = $('#eggSub');
    const navMark = $('.nav-mark');
    if (!overlay || !canvas) return;

    const SEQUENCE = [
      'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
      'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
      'b', 'a'
    ];
    const PALETTE = ['#ff4d2e', '#ffaa00', '#c9ff00', '#7c5cff', '#f2efe8'];
    const RESET_MS = 2000;
    const DISMISS_MS = 4000;
    const REDUCED_MS = 2000;

    let buffer = [];
    let resetTimer = null;
    let active = false;
    let rafId = null;
    let dismissTimer = null;
    let particles = [];
    let lastFrame = 0;
    let running = false;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas(){
      canvas.width  = Math.floor(window.innerWidth  * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width  = window.innerWidth  + 'px';
      canvas.style.height = window.innerHeight + 'px';
    }

    function spawnParticles(count){
      const w = canvas.width, h = canvas.height;
      particles = [];
      for (let i = 0; i < count; i++){
        particles.push({
          x: w * (0.2 + Math.random() * 0.6),
          y: h * (0.2 + Math.random() * 0.2),
          vx: (Math.random() - 0.5) * 6 * dpr,
          vy: (Math.random() * -8 - 4) * dpr,
          g:  (0.18 + Math.random() * 0.12) * dpr,
          size: (5 + Math.random() * 7) * dpr,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.32,
          color: PALETTE[(Math.random() * PALETTE.length) | 0],
          life: 0,
          ttl: 3000 + Math.random() * 1000,
          shape: Math.random() < 0.5 ? 'rect' : 'circ'
        });
      }
    }

    function step(now){
      if (!active || !running){ rafId = null; return; }
      const dt = Math.min(48, now - (lastFrame || now));
      lastFrame = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++){
        const p = particles[i];
        p.life += dt;
        p.vy += p.g;
        p.x  += p.vx;
        p.y  += p.vy;
        p.rot += p.vr;
        const alpha = Math.max(0, 1 - p.life / p.ttl);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect'){
          ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size * 0.55);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // prune dead
      particles = particles.filter(p => p.life < p.ttl && p.y < canvas.height + 80);
      rafId = requestAnimationFrame(step);
    }

    function trigger(){
      if (active) return;
      active = true;
      // Update count and message
      let count = 0;
      try { count = parseInt(localStorage.getItem('folio.eggCount') || '0', 10) || 0; } catch(_){}
      count += 1;
      try { localStorage.setItem('folio.eggCount', String(count)); } catch(_){}
      const tt = (k, fb) => (typeof window.t === 'function' ? window.t(k) : fb);
      if (count > 1){
        textEl.innerHTML = tt('egg.again', 'You found <em>it</em> again.') + ' <span style="font-family:var(--font-mono,monospace);font-size:0.42em;letter-spacing:0.05em;color:rgba(242,239,232,0.7);">×' + count + '</span>';
      } else {
        textEl.innerHTML = tt('egg.text', 'You found <em>it</em>.');
      }
      if (subEl) subEl.textContent = reduced
        ? tt('egg.sub.reduced', 'Easter egg discovered')
        : tt('egg.sub', 'Konami code unlocked');

      overlay.hidden = false;
      overlay.setAttribute('aria-hidden', 'false');
      // Force reflow then add class for transition
      void overlay.offsetWidth;
      overlay.classList.add('is-visible');

      if (!reduced){
        resizeCanvas();
        spawnParticles(80 + Math.floor(Math.random() * 70));
        running = true;
        lastFrame = 0;
        rafId = requestAnimationFrame(step);
      }

      const ms = reduced ? REDUCED_MS : DISMISS_MS;
      dismissTimer = setTimeout(dismiss, ms);
    }

    function dismiss(){
      if (!active) return;
      overlay.classList.remove('is-visible');
      if (dismissTimer){ clearTimeout(dismissTimer); dismissTimer = null; }
      running = false;
      setTimeout(() => {
        active = false;
        if (rafId){ cancelAnimationFrame(rafId); rafId = null; }
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles = [];
        overlay.hidden = true;
        overlay.setAttribute('aria-hidden', 'true');
      }, 600);
    }

    function isTypingTarget(t){
      if (!t) return false;
      const tag = (t.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (t.isContentEditable) return true;
      return false;
    }

    function matchesNext(key){
      const expected = SEQUENCE[buffer.length];
      if (!expected) return false;
      // Case-insensitive for letter keys
      if (expected.length === 1) return key.toLowerCase() === expected.toLowerCase();
      return key === expected;
    }

    document.addEventListener('keydown', (e) => {
      if (active && e.key === 'Escape'){ dismiss(); return; }
      if (isTypingTarget(e.target)) return;
      if (matchesNext(e.key)){
        buffer.push(e.key);
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => { buffer = []; }, RESET_MS);
        if (buffer.length === SEQUENCE.length){
          buffer = [];
          if (resetTimer){ clearTimeout(resetTimer); resetTimer = null; }
          trigger();
        }
      } else {
        buffer = [];
        if (resetTimer){ clearTimeout(resetTimer); resetTimer = null; }
        // If the wrong key happens to be the start of the sequence, seed it
        if (matchesNext(e.key)){
          buffer.push(e.key);
          resetTimer = setTimeout(() => { buffer = []; }, RESET_MS);
        }
      }
    }, { passive: true });

    // Mobile alternative: 5 taps on .nav-mark within 2s
    if (navMark){
      let taps = 0;
      let tapTimer = null;
      navMark.addEventListener('click', (e) => {
        taps += 1;
        if (tapTimer) clearTimeout(tapTimer);
        tapTimer = setTimeout(() => { taps = 0; }, 2000);
        if (taps >= 5){
          taps = 0;
          if (tapTimer){ clearTimeout(tapTimer); tapTimer = null; }
          e.preventDefault();
          trigger();
        }
      });
    }

    window.addEventListener('resize', () => { if (active && !reduced) resizeCanvas(); });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden){ running = false; }
      else if (active && !reduced){
        running = true;
        lastFrame = 0;
        if (!rafId) rafId = requestAnimationFrame(step);
      }
    });
  })();

  /* =============================================
     SERVICE WORKER (PWA)
     - Registers from /v3/sw.js with /v3/ scope
     - Auto-skips when running on file://
     ============================================= */
  if ('serviceWorker' in navigator && location.protocol !== 'file:'){
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { scope: './' })
        .catch(err => console.warn('SW registration skipped:', err.message));
    });
  }

})();
