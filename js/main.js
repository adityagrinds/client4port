/* =========================================================
   MAIN — preloader, intro, smooth scroll, scroll choreography
   ========================================================= */
(function () {
  gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.GEAR || { S: {} };
  const S = G.S;

  /* ---------------- render projects ---------------- */
  const track = $('#projectsTrack');
  const P = window.PROJECTS;
  track.innerHTML = P.map((p, i) => `
    <article class="pcard" data-id="${p.id}" style="--c:${p.accent}">
      <div class="pcard-accent"></div>
      <div class="pcard-media" data-cursor="view" data-open="${p.id}">
        <span class="pcard-no">${p.no}</span>
        <img src="${p.cover}" alt="${p.title}" loading="${i < 2 ? 'eager' : 'lazy'}" />
      </div>
      <div class="pcard-body">
        <p class="mono">Project ${p.no} / ${String(P.length).padStart(2, '0')}</p>
        <h3>${p.title}</h3>
        <p>${p.short}</p>
        <div class="tags">${p.tags.map((t) => `<span>${t}</span>`).join('')}</div>
        <button class="pcard-btn" data-open="${p.id}">View the build <i>→</i></button>
      </div>
    </article>`).join('') + `
    <div class="pcard-end"><h3>Next build<br/><span class="serif">in the works…</span></h3></div>`;

  /* ---------------- contact links from config ---------------- */
  const C = window.CONFIG || {};
  const links = [];
  if (C.email) links.push([`mailto:${C.email}`, C.email]);
  if (C.phone) links.push([`tel:${C.phone.replace(/\s/g, '')}`, C.phone]);
  if (C.linkedin) links.push([C.linkedin, 'LinkedIn ↗']);
  if (C.instagram) links.push([C.instagram, 'Instagram ↗']);
  if (C.github) links.push([C.github, 'GitHub ↗']);
  $('#contactLinks').innerHTML = links.map(([h, t]) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`).join('');
  const cta = $('#contactCta');
  if (C.email) cta.href = `mailto:${C.email}`;
  else if (links[0]) { cta.href = links[0][0]; cta.target = '_blank'; }
  else cta.href = '#hero';
  $('#year').textContent = new Date().getFullYear();

  /* ---------------- live clock (IST) ---------------- */
  const clock = $('#heroClock');
  const tickClock = () => {
    clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }) + ' IST';
  };
  tickClock(); setInterval(tickClock, 1000);

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else (typeof target === 'string' ? $(target) : target)?.scrollIntoView({ behavior: 'smooth' });
  };
  $$('[data-link]').forEach((a) => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    e.preventDefault();
    document.body.classList.remove('menu-open');
    lenis && lenis.start();
    scrollTo(href);
  }));
  $('#burger').addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) gsap.from('.mobile-menu nav a', { yPercent: 100, opacity: 0, stagger: 0.06, duration: 0.8, ease: 'expo.out', delay: 0.25 });
  });

  /* ---------------- split text ---------------- */
  const nmFirst = SplitText.create('.nm-first', { type: 'chars' });
  const nmLast = SplitText.create('.nm-last', { type: 'chars', mask: 'chars' });
  const megas = $$('.split-chars').map((el) => SplitText.create(el, { type: 'chars', mask: 'chars' }));
  const about = SplitText.create('#aboutText', { type: 'words' });

  /* ---------------- preloader ---------------- */
  const imgs = [$('#heroPhoto'), ...$$('.pcard img').slice(0, 2)];
  let loaded = 0;
  const total = imgs.length + 1;
  const bump = () => loaded++;
  imgs.forEach((im) => (im.complete ? bump() : (im.addEventListener('load', bump), im.addEventListener('error', bump))));
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(bump);

  const countEl = $('#preCount'), barEl = $('#preBar'), statusEl = $('#preStatus');
  const statuses = ['Bleed air open', 'Starter engaged', 'Fuel flow nominal', 'Light-off', 'Stable idle'];
  const prog = { v: 0 };
  const minTime = reduced ? 0.3 : 2.2;
  const t0 = performance.now();
  let introStarted = false;
  gsap.set(barEl, { scaleX: 0 });

  (function loop() {
    const elapsed = (performance.now() - t0) / 1000;
    const real = loaded / total;
    const target = Math.min(real, elapsed / minTime);
    prog.v += (target - prog.v) * 0.08;
    if (target >= 1 && prog.v > 0.995) prog.v = 1;
    countEl.textContent = String(Math.round(prog.v * 100)).padStart(3, '0');
    barEl.style.transform = `scaleX(${prog.v})`;
    statusEl.textContent = statuses[Math.min(statuses.length - 1, Math.floor(prog.v * (statuses.length - 1) + 0.0001))];
    if (prog.v >= 1) { if (!introStarted) { introStarted = true; setTimeout(intro, 200); } return; }
    requestAnimationFrame(loop);
  })();
  setTimeout(() => { if (!introStarted) { loaded = total; } }, 9000); // safety

  /* ---------------- camera aperture (iris) ---------------- */
  const iris = $('#iris'), phColor = $('#heroPhoto'), fstopEl = $('#fstop');
  for (let i = 0; i < 8; i++) {
    const b = document.createElement('div');
    b.className = 'blade'; b.style.setProperty('--i', i);
    iris.appendChild(b);
  }
  // lens barrel ticks + f-stop scale
  const NS = 'http://www.w3.org/2000/svg', ticks = $('#lensTicks');
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2, long = i % 10 === 0;
    const l = document.createElementNS(NS, 'line');
    const r1 = long ? 178 : 184, r2 = 192;
    l.setAttribute('x1', 200 + Math.cos(a) * r1); l.setAttribute('y1', 200 + Math.sin(a) * r1);
    l.setAttribute('x2', 200 + Math.cos(a) * r2); l.setAttribute('y2', 200 + Math.sin(a) * r2);
    l.setAttribute('stroke', 'currentColor'); l.setAttribute('stroke-width', long ? 1.4 : 0.7); l.setAttribute('opacity', long ? 0.9 : 0.45);
    ticks.appendChild(l);
  }
  ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '22'].forEach((f, i) => {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', 200 + Math.cos(a) * 160); t.setAttribute('y', 200 + Math.sin(a) * 160 + 3);
    t.setAttribute('text-anchor', 'middle'); t.textContent = f;
    ticks.appendChild(t);
  });
  const FST = [22, 16, 11, 8, 5.6, 4, 2.8, 2, 1.4];
  const ap = { p: 0.04, q: 0 };
  const renderIris = () => {
    const R = iris.clientWidth / 2;
    iris.style.setProperty('--r', ap.p * R * 1.06 + 'px');
    iris.style.setProperty('--tw', ap.p * 40 + 'deg');
    iris.style.opacity = ap.p >= 0.999 && ap.q > 0.5 ? 0 : 1;
    const rad = ap.p * R + ap.q * R * 9;
    phColor.style.clipPath = `circle(${rad.toFixed(1)}px at 50% 34%)`;
    fstopEl.textContent = FST[Math.min(8, Math.floor(ap.p * 8.999))];
  };
  renderIris();
  addEventListener('resize', renderIris);

  /* ---------------- intro ---------------- */
  gsap.set(nmFirst.chars, { opacity: 0, yPercent: 35, filter: 'blur(16px)' });
  gsap.set('.nm-first', { fontWeight: 100 });
  gsap.set(nmLast.chars, { yPercent: 110, rotate: 10 });
  gsap.set('.lens-ring', { opacity: 0, scale: 0.7, rotate: -120 });
  gsap.set('.photo-glow', { opacity: 0, scale: 0.4 });
  gsap.set(['.hero-kicker', '.hero-role', '.hero-specs', '.hero-scroll', '.ph-hud', '.nav'], { opacity: 0 });

  function intro() {
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: () => {
        document.body.classList.remove('is-loading');
        $('#preloader').remove();
        lenis && lenis.start();
        buildHeroOut();
        ScrollTrigger.refresh();
      }
    });
    tl.to('.pre-inner', { opacity: 0, y: -30, duration: 0.6, ease: 'power3.in' })
      .to('.pre-top', { yPercent: -100, duration: 1.3, ease: 'expo.inOut' }, '-=.1')
      .to('.pre-bot', { yPercent: 100, duration: 1.3, ease: 'expo.inOut' }, '<')
      .to(S, { intro: 1, duration: 2.8, ease: 'expo.out' }, '<.3')
      // lens barrel spins into place
      .to('.lens-ring', { opacity: 1, scale: 1, rotate: 0, duration: 1.8, ease: 'expo.out' }, '<.1')
      .to('.ph-hud', { opacity: 1, duration: 0.6 }, '<.3')
      // aperture blades rotate open, f/22 → f/1.4
      .to(ap, { p: 1, duration: 1.9, ease: 'power3.inOut', onUpdate: renderIris }, '<.2')
      .to('.photo-glow', { opacity: 1, scale: 1, duration: 2, ease: 'power2.out' }, '<.6')
      // first name: blur → sharp while the variable weight swells
      .to(nmFirst.chars, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.4, stagger: 0.06, ease: 'power3.out' }, '<-.4')
      .to('.nm-first', { fontWeight: 420, duration: 2.4, ease: 'power2.inOut' }, '<')
      .to(nmLast.chars, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.045 }, '<.35')
      // aperture fully open → frame expands to full portrait
      .to(ap, { q: 1, duration: 1.1, ease: 'power2.in', onUpdate: renderIris }, '>-.6')
      .to('.lens-ring', { opacity: 0.32, duration: 1 }, '<')
      .to('.hero-kicker', { opacity: 1, duration: 0.5 }, '<')
      .add(() => gsap.to('.hero-kicker', { duration: 1.2, scrambleText: { text: $('.hero-kicker').textContent, chars: 'MAYNKSHEOR01', speed: 0.5 } }), '<')
      .fromTo('.hero-role', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1 }, '<.2')
      .fromTo('.hero-specs', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1 }, '<.1')
      .add(() => $$('.hero-specs dd').forEach((d, i) => gsap.to(d, { duration: 1, delay: i * 0.1, scrambleText: { text: d.textContent, chars: '0123456789SNMEU', speed: 0.6 } })), '<')
      .to(['.nav', '.hero-scroll'], { opacity: 1, duration: 1, stagger: 0.1 }, '<.2')
      .add(() => gsap.to('.lens-ring', { rotate: 360, duration: 90, ease: 'none', repeat: -1 }));
    if (reduced) tl.progress(1);
  }

  /* ---------------- cursor ---------------- */
  if (fine) {
    const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('pointerover', (e) => {
      const v = e.target.closest('[data-cursor="view"]');
      const h = e.target.closest('a, button, input, .knob, .prox-object, .magnetic');
      cur.classList.toggle('is-view', !!v);
      cur.classList.toggle('is-hover', !v && !!h);
    });

    // photo depth parallax — strips & colour layer drift like layered plates
    const phX = gsap.quickTo('#heroPhotoWrap', 'x', { duration: 1.2, ease: 'power3' });
    const phR = gsap.quickTo('#heroPhotoWrap', 'rotateY', { duration: 1.2, ease: 'power3' });
    gsap.set('#heroPhotoWrap', { transformPerspective: 1400 });
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return;
      const nx = e.clientX / innerWidth - 0.5;
      phX(nx * -24); phR(nx * 10);
    });

    // magnetic
    $$('.magnetic').forEach((m) => {
      const xTo = gsap.quickTo(m, 'x', { duration: 0.6, ease: 'elastic.out(1,.4)' });
      const yTo = gsap.quickTo(m, 'y', { duration: 0.6, ease: 'elastic.out(1,.4)' });
      m.addEventListener('pointermove', (e) => {
        const r = m.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      m.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });

    // 3D tilt
    $$('.pcard, .tilt').forEach((c) => {
      const rX = gsap.quickTo(c, 'rotateX', { duration: 0.8, ease: 'power3' });
      const rY = gsap.quickTo(c, 'rotateY', { duration: 0.8, ease: 'power3' });
      gsap.set(c, { transformPerspective: 1200 });
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        rY(((e.clientX - r.left) / r.width - 0.5) * 8);
        rX(-((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      c.addEventListener('pointerleave', () => { rX(0); rY(0); });
    });
  }

  /* ---------------- global scroll bits ---------------- */
  gsap.to('.scroll-progress span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

  // velocity → gear spin + marquee
  const mq = gsap.to('.marquee-track', { xPercent: -50, ease: 'none', duration: 22, repeat: -1 });
  let mqDir = 1;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const v = self.getVelocity();
      S.boost = Math.min(Math.abs(v) / 120, 18);
      if (self.direction !== mqDir) { mqDir = self.direction; }
      gsap.to(mq, { timeScale: mqDir * (1 + Math.min(Math.abs(v) / 300, 5)), duration: 0.2, overwrite: true, onComplete: () => gsap.to(mq, { timeScale: mqDir, duration: 1 }) });
    }
  });

  /* ---------------- hero out (aperture closes as you leave) ---------------- */
  function buildHeroOut() {
    const heroOut = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    heroOut.to('.nm-first', { xPercent: -14, opacity: 0.15, ease: 'none' }, 0)
      .to('.nm-last', { xPercent: 12, ease: 'none' }, 0)
      .to('.hero-photo', { yPercent: 12, scale: 0.92, ease: 'none' }, 0)
      .fromTo(ap, { p: 1, q: 1 }, { p: 0.25, q: 0, ease: 'none', immediateRender: false, onUpdate: renderIris }, 0)
      .to('.lens-ring', { scale: 0.75, opacity: 0.6, ease: 'none' }, 0)
      .to(['.hero-specs', '.hero-scroll', '.hero-kicker', '.hero-role', '.ph-hud'], { opacity: 0, y: -40, ease: 'none' }, 0)
      .to('.hero-grid', { opacity: 0, ease: 'none' }, 0);
  }

  /* ---------------- about ---------------- */
  gsap.to(about.words, {
    opacity: 1, stagger: 0.08, ease: 'none',
    scrollTrigger: { trigger: '#aboutText', start: 'top 80%', end: 'bottom 45%', scrub: true }
  });
  $$('[data-count]').forEach((el) => {
    const end = +el.dataset.count, o = { v: 0 };
    gsap.to(o, {
      v: end, duration: 1.8, ease: 'power3.out',
      onUpdate: () => (el.textContent = String(Math.round(o.v)).padStart(2, '0')),
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });
  gsap.from('.stat', { y: 60, opacity: 0, stagger: 0.1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.stats', start: 'top 85%' } });

  /* ---------------- section labels scramble ---------------- */
  $$('.section-head .label, .projects-intro > .label, .contact > .label').forEach((el) => {
    const txt = el.textContent;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(el, { duration: 1.1, scrambleText: { text: txt, chars: 'XO01/#_', speed: 0.5 } }) });
  });

  /* ---------------- mega titles ---------------- */
  megas.forEach((sp) => {
    gsap.from(sp.chars, {
      yPercent: 110, rotate: 6, duration: 1.4, ease: 'expo.out', stagger: 0.04,
      scrollTrigger: { trigger: sp.chars[0].closest('.mega'), start: 'top 85%' }
    });
  });

  /* ---------------- projects ---------------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const pin = $('.projects-pin');
    const dist = () => track.scrollWidth - innerWidth;
    const hz = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => {
          const v = gsap.utils.clamp(-4, 4, self.getVelocity() / -400);
          gsap.to('.pcard', { skewX: v, duration: 0.5, ease: 'power3', overwrite: 'auto' });
        }
      }
    });
    $$('.pcard').forEach((card, idx) => {
      gsap.fromTo(card.querySelector('img'), { xPercent: -10 }, {
        xPercent: 10, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: hz, start: 'left right', end: 'right left', scrub: true }
      });
      gsap.from(card.querySelector('.pcard-accent'), { scaleX: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: card, containerAnimation: hz, start: 'left 80%' } });
      gsap.from(card.querySelectorAll('.pcard-body > *'), { x: 60, opacity: 0, stagger: 0.07, duration: 1.1, ease: 'expo.out',
        scrollTrigger: idx === 0 ? { trigger: pin, start: 'top 70%' } : { trigger: card, containerAnimation: hz, start: 'left 70%' } });
    });
    return () => gsap.set('.pcard', { skewX: 0 });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.pcard').forEach((card) => {
      gsap.from(card, { y: 80, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%' } });
      gsap.fromTo(card.querySelector('img'), { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
  gsap.from('.pcard-end h3', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.pcard-end', start: 'top 85%' } });

  /* ---------------- lab ---------------- */
  const pp = $('#pipePath');
  if (pp) {
    const len = pp.getTotalLength();
    gsap.set(pp, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(pp, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.pipeline', start: 'top 80%', end: 'bottom 55%', scrub: true } });
  }
  gsap.fromTo('.pipeline', { '--pipe': 0 }, { '--pipe': 1, ease: 'none', scrollTrigger: { trigger: '.pipeline', start: 'top 80%', end: 'bottom 50%', scrub: true } });
  gsap.from('.pipe-node', { y: 50, opacity: 0, stagger: 0.15, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.pipeline', start: 'top 80%' } });
  $$('.sim').forEach((s) => {
    gsap.from(s, { y: 100, opacity: 0, rotateX: -12, transformPerspective: 1200, transformOrigin: '50% 0%', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 88%' } });
  });
  gsap.from('.lab-sub', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.lab-sub', start: 'top 90%' } });

  /* ---------------- journey ---------------- */
  gsap.from('.edu-card', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.edu-card', start: 'top 85%' } });
  gsap.from('.edu-card > *:not(.edu-gear)', { y: 40, opacity: 0, stagger: 0.08, duration: 1.2, ease: 'expo.out', delay: 0.5, scrollTrigger: { trigger: '.edu-card', start: 'top 85%' } });
  gsap.from('.skill-list li', { x: 60, opacity: 0, stagger: 0.06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.skills', start: 'top 80%' } });
  mm.add('(min-width: 901px)', () => {
    gsap.to('.tl-line span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 80%', end: 'bottom 60%', scrub: true } });
  });
  mm.add('(max-width: 900px)', () => {
    gsap.to('.tl-line span', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 75%', end: 'bottom 60%', scrub: true } });
  });
  gsap.from('.tl-item', { y: 40, opacity: 0, stagger: 0.12, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.timeline', start: 'top 82%' } });

  /* ---------------- contact ---------------- */
  gsap.from('.contact-big .line > span', { yPercent: 110, rotate: 3, stagger: 0.12, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: '.contact-big', start: 'top 80%' } });
  gsap.from('.cta', { scale: 0, rotate: -90, duration: 1.4, ease: 'elastic.out(1,.6)', scrollTrigger: { trigger: '.contact-big', start: 'top 60%' } });
  gsap.from('.contact-row a', { y: 30, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.contact-row', start: 'top 90%' } });

  /* ---------------- 3D turbofan choreography ---------------- */
  if (!G.failed) {
    const states = [
      // turbofan: hero 3/4 intake → cutaway → stare down the intake → x-ray exploded → exhaust view → full thrust
      ['#hero',     { x: -3.6, y: 0.1,  z: -2,  scale: 1.05, rx: 0.12, ry: 0.72,  rz: 0.05, explode: 0,   split: 0,   wire: 0,    solid: 1,    speed: 3 }],
      ['#about',    { x: 3.4,  y: 0,    z: -2,  scale: 1,    rx: 0.1,  ry: 1.571, rz: 0,    explode: 0.25, split: 1,  wire: 0.7,  solid: 0.55, speed: 2 }],
      ['#projects', { x: 0,    y: 0,    z: 3,   scale: 1.5,  rx: 0,    ry: 0.02,  rz: 0,    explode: 0,   split: 0,   wire: 0.25, solid: 0.35, speed: 7 }],
      ['#lab',      { x: 4.4,  y: 0,    z: -4,  scale: 0.95, rx: 0.2,  ry: -1.571, rz: 0,   explode: 1,   split: 1,   wire: 1,    solid: 0.1,  speed: 2.5 }],
      ['#journey',  { x: -4.6, y: 0.2,  z: -5,  scale: 0.95, rx: 0.3,  ry: 2.5,   rz: 0.1,  explode: 0.4, split: 0.3, wire: 0.3,  solid: 0.6,  speed: 4 }],
      ['#contact',  { x: 0.5,  y: -0.2, z: -2,  scale: 1.05, rx: 0.14, ry: 1.25,  rz: 0,    explode: 0,   split: 0,   wire: 0,    solid: 1,    speed: 14 }]
    ];
    Object.assign(S, states[0][1]);
    for (let i = 1; i < states.length; i++) {
      gsap.fromTo(S, { ...states[i - 1][1] }, {
        ...states[i][1], ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: states[i][0], start: 'top bottom', end: i === 2 ? 'top 30%' : 'top 25%', scrub: 1.2 }
      });
    }
  }

  /* ---------------- modal ---------------- */
  const modal = $('#modal'), panel = $('.modal-panel'), content = $('#modalContent');
  let current = -1, modalTl = null;
  gsap.set(panel, { xPercent: 100 });
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function highlight(code) {
    return esc(code).replace(
      /(\/\/.*$)|("(?:[^"\\]|\\.)*")|\b(const|int|void|long|float|for|if|else|return|when|set|to)\b|\b(pinMode|digitalWrite|digitalRead|analogRead|analogWrite|pulseIn|delayMicroseconds|delay|map|Serial\.\w+|setup|loop)\b|\b(\d+(?:\.\d+)?|HIGH|LOW|OUTPUT|INPUT|A0)\b/gm,
      (m, c, s, k, f, n) => c ? `<span class="c">${c}</span>` : s ? `<span class="s">${s}</span>` : k ? `<span class="k">${k}</span>` : f ? `<span class="f">${f}</span>` : `<span class="n">${n}</span>`
    );
  }
  function fill(i) {
    const p = P[i], prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
    const media = p.media.map((m, j) => {
      const wide = p.media.length === 1 || (j === 0 && p.media.length % 2 === 1);
      return m.type === 'video'
        ? `<figure class="${wide ? 'wide' : ''}"><video src="${m.src}" poster="${m.poster}" controls muted loop playsinline preload="metadata"></video><figcaption>▶ ${m.caption}</figcaption></figure>`
        : `<figure class="${wide ? 'wide' : ''}"><img src="${m.src}" alt="${m.caption}" loading="lazy"/><figcaption>${m.caption}</figcaption></figure>`;
    }).join('');
    content.innerHTML = `
      <p class="m-no">${p.no} / ${String(P.length).padStart(2, '0')}</p>
      <h2 class="m-title">${p.title}</h2>
      <div class="tags">${p.tags.map((t) => `<span>${t}</span>`).join('')}</div>
      <p class="m-desc" style="margin-top:24px">${p.desc}</p>
      <div class="m-media">${media}</div>
      <div class="m-sec"><h4>How it works</h4><div class="m-steps">${p.steps.map(([b, t]) => `<div class="m-step"><b>${b}</b><p>${t}</p></div>`).join('')}</div></div>
      <div class="m-sec"><h4>Bill of materials</h4><div class="m-parts">${p.parts.map((x) => `<span>${x}</span>`).join('')}</div></div>
      <div class="m-sec"><h4>Core logic</h4><pre class="m-code"><code>${highlight(p.code)}</code></pre></div>
      <div class="m-nav">
        <button data-go="${(i - 1 + P.length) % P.length}"><span class="mono">← Previous</span><b>${prev.title}</b></button>
        <button data-go="${(i + 1) % P.length}"><span class="mono">Next →</span><b>${next.title}</b></button>
      </div>`;
    content.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => swap(+b.dataset.go)));
    const v = content.querySelector('video'); if (v) v.play().catch(() => {});
    panel.scrollTop = 0;
  }
  function animateIn() {
    gsap.from(content.children, { y: 50, opacity: 0, stagger: 0.06, duration: 1, ease: 'expo.out', delay: 0.15 });
  }
  function openModal(id) {
    current = P.findIndex((p) => p.id === id);
    if (current < 0) return;
    fill(current);
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
    document.documentElement.style.overflow = 'hidden';
    modalTl && modalTl.kill();
    modalTl = gsap.timeline()
      .to('.modal-bg', { opacity: 1, duration: 0.5 })
      .to(panel, { xPercent: 0, duration: 1, ease: 'expo.out' }, 0);
    animateIn();
    $('#modalClose').focus({ preventScroll: true });
  }
  function closeModal() {
    if (!modal.classList.contains('open')) return;
    content.querySelectorAll('video').forEach((v) => v.pause());
    modalTl && modalTl.kill();
    modalTl = gsap.timeline({ onComplete: () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); content.innerHTML = ''; } })
      .to(panel, { xPercent: 100, duration: 0.7, ease: 'expo.in' })
      .to('.modal-bg', { opacity: 0, duration: 0.4 }, '-=.3');
    document.documentElement.style.overflow = '';
    lenis && lenis.start();
  }
  function swap(i) {
    gsap.to(content, { opacity: 0, y: -20, duration: 0.35, ease: 'power2.in', onComplete: () => {
      current = i; fill(i); gsap.set(content, { opacity: 1, y: 0 }); animateIn();
    } });
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); openModal(o.dataset.open); }
  });
  $('#modalClose').addEventListener('click', closeModal);
  $('.modal-bg').addEventListener('click', closeModal);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); document.body.classList.remove('menu-open'); lenis && lenis.start(); }
    if (modal.classList.contains('open') && e.key === 'ArrowRight') swap((current + 1) % P.length);
    if (modal.classList.contains('open') && e.key === 'ArrowLeft') swap((current - 1 + P.length) % P.length);
  });

  /* refresh once everything (images) has loaded */
  addEventListener('load', () => ScrollTrigger.refresh());
})();
