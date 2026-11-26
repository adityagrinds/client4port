/* =========================================================
   THE LAB — live simulations of each build's logic
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- SIM 1: Proximity alarm ---------- */
  (function prox() {
    const stage = $('#proxStage'), obj = $('#proxObject'), thrEl = $('#proxThreshold');
    const led = $('#proxLed'), dOut = $('#proxDist'), tOut = $('#proxThr');
    const pot = $('#proxPot'), serial = $('#proxSerial'), waves = $('#proxWaves'), ruler = $('#proxRuler');
    if (!stage) return;
    const MIN = 2, MAX = 40, ORIGIN = 64;
    let dist = 22, thr = +pot.value, dragging = false;

    const px = (cm) => ORIGIN + ((cm - MIN) / (MAX - MIN)) * (stage.clientWidth - ORIGIN - 80);
    const cmFromPx = (x) => MIN + ((x - ORIGIN) / (stage.clientWidth - ORIGIN - 80)) * (MAX - MIN);

    function buildRuler() {
      ruler.innerHTML = '';
      const step = stage.clientWidth < 560 ? 10 : 5;
      for (let c = step; c < MAX; c += step) {
        const s = document.createElement('span');
        s.textContent = c + 'cm';
        s.style.left = (px(c) - ORIGIN) + 'px';
        ruler.appendChild(s);
      }
    }
    function render() {
      obj.style.left = px(dist) + 'px';
      thrEl.style.left = px(thr) + 'px';
      const hit = dist < thr;
      led.classList.toggle('on', hit);
      obj.classList.toggle('hit', hit);
      dOut.textContent = dist.toFixed(1);
      tOut.textContent = thr;
      obj.setAttribute('aria-valuenow', dist.toFixed(1));
      pot.style.setProperty('--p', ((thr - pot.min) / (pot.max - pot.min)) * 100 + '%');
    }
    function setFromEvent(e) {
      const r = stage.getBoundingClientRect();
      dist = clamp(cmFromPx(e.clientX - r.left - 35), MIN, MAX);
      render();
    }
    obj.addEventListener('pointerdown', (e) => { dragging = true; obj.setPointerCapture(e.pointerId); e.preventDefault(); });
    obj.addEventListener('pointermove', (e) => dragging && setFromEvent(e));
    obj.addEventListener('pointerup', () => (dragging = false));
    stage.addEventListener('pointerdown', (e) => { if (e.target === obj) return; setFromEvent(e); });
    obj.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') dist = clamp(dist - 1, MIN, MAX);
      if (e.key === 'ArrowRight') dist = clamp(dist + 1, MIN, MAX);
      render();
    });
    pot.addEventListener('input', () => { thr = +pot.value; render(); });

    // sonar pulses
    let inView = false;
    new IntersectionObserver(([en]) => (inView = en.isIntersecting)).observe(stage);
    setInterval(() => {
      if (!inView) return;
      const w = document.createElement('span');
      waves.appendChild(w);
      const travel = px(dist) - ORIGIN;
      const sz = (n) => ({ width: n + 'px', height: n + 'px', margin: `${-n / 2}px 0 0 ${-n / 2}px` });
      const far = Math.max(travel * 2, 40);
      w.animate([
        { ...sz(20), opacity: 0.9 },
        { ...sz(far), opacity: 0.7, offset: 0.5 },
        { ...sz(far * 0.3), opacity: 0 }
      ], { duration: 1100, easing: 'linear' }).onfinish = () => w.remove();
    }, 380);

    // serial monitor log
    setInterval(() => {
      if (!inView) return;
      const jitter = dist + (Math.random() - 0.5) * 0.3;
      const line = document.createElement('div');
      line.textContent = `Distance: ${jitter.toFixed(2)} cm   Threshold: ${thr} cm`;
      if (jitter < thr) line.className = 'hit';
      serial.appendChild(line);
      while (serial.children.length > 7) serial.firstChild.remove();
    }, 300);

    addEventListener('resize', () => { buildRuler(); render(); });
    buildRuler(); render();
  })();

  /* ---------- reusable rotary knob ---------- */
  function knob(el, initial, onChange) {
    const MIN_A = -135, MAX_A = 135;
    let val = initial; // 0..1023
    let dragging = false, startY = 0, startX = 0, startVal = 0;
    const set = (v) => {
      val = clamp(Math.round(v), 0, 1023);
      const a = MIN_A + (val / 1023) * (MAX_A - MIN_A);
      el.querySelector('i').style.transform = `rotate(${a}deg)`;
      el.style.setProperty('--deg', ((val / 1023) * 270) + 'deg');
      el.setAttribute('aria-valuenow', val);
      onChange(val);
    };
    el.addEventListener('pointerdown', (e) => {
      dragging = true; startY = e.clientY; startX = e.clientX; startVal = val;
      el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const d = (startY - e.clientY) + (e.clientX - startX);
      set(startVal + d * 4);
    });
    el.addEventListener('pointerup', () => { dragging = false; el.style.cursor = ''; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); set(val - Math.sign(e.deltaY) * 40); }, { passive: false });
    el.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowRight'].includes(e.key)) { set(val + 32); e.preventDefault(); }
      if (['ArrowDown', 'ArrowLeft'].includes(e.key)) { set(val - 32); e.preventDefault(); }
    });
    set(initial);
    return { set, get: () => val };
  }

  /* ---------- SIM 2: PWM dimmer ---------- */
  (function dim() {
    const el = $('#dimKnob'); if (!el) return;
    const led = $('#dimLed'), raw = $('#dimRaw'), pwmV = $('#dimPwmVal'), duty = $('#dimDuty');
    const cv = $('#dimPwm'), ctx = cv.getContext('2d');
    let pwm = 127, phase = 0, inView = false;
    new IntersectionObserver(([en]) => (inView = en.isIntersecting)).observe(cv);

    function size() {
      const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2);
      cv.width = r.width * d; cv.height = r.height * d;
    }
    function draw() {
      requestAnimationFrame(draw);
      if (!inView) return;
      phase += 0.6;
      const w = cv.width, h = cv.height, d = Math.min(devicePixelRatio, 2);
      ctx.clearRect(0, 0, w, h);
      const period = 90 * d, dc = pwm / 255;
      const hi = h * 0.22, lo = h * 0.78;
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, lo); ctx.lineTo(w, lo); ctx.stroke();
      ctx.strokeStyle = '#c8ff3e'; ctx.lineWidth = 2 * d; ctx.shadowColor = '#c8ff3e'; ctx.shadowBlur = 8 * d;
      ctx.beginPath();
      const off = phase % period;
      for (let x = -period; x < w + period; x += period) {
        const sx = x - off;
        const onEnd = sx + period * dc;
        if (dc > 0) { ctx.moveTo(sx, lo); ctx.lineTo(sx, hi); ctx.lineTo(onEnd, hi); ctx.lineTo(onEnd, lo); }
        ctx.lineTo(sx + period, lo);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `${10 * d}px JetBrains Mono, monospace`;
      ctx.fillText('5V', 4 * d, hi - 4 * d); ctx.fillText('0V', 4 * d, lo + 12 * d);
    }
    knob(el, 512, (v) => {
      pwm = Math.round((v / 1023) * 255);
      raw.textContent = v; pwmV.textContent = pwm; duty.textContent = Math.round((pwm / 255) * 100);
      const k = pwm / 255;
      led.style.background = `rgb(${58 + 197 * k}, ${18 + 41 * k}, ${6 + 20 * k})`;
      led.style.boxShadow = k > 0.02
        ? `0 0 ${12 * k}px rgba(255,59,26,${k}), 0 0 ${60 * k}px rgba(255,59,26,${0.8 * k}), 0 0 ${140 * k}px rgba(255,59,26,${0.5 * k})`
        : 'none';
    });
    addEventListener('resize', size); size(); draw();
  })();

  /* ---------- SIM 3: LED level meter ---------- */
  (function bar() {
    const el = $('#barKnob'); if (!el) return;
    const leds = [...document.querySelectorAll('#barLeds .led')], raw = $('#barRaw'), cnt = $('#barCount');
    knob(el, 300, (v) => {
      const level = Math.round((v / 1023) * 4);
      leds.forEach((l, i) => l.classList.toggle('on', i < level));
      raw.textContent = v; cnt.textContent = level;
    });
  })();

  /* ---------- SIM 4: Calculator ---------- */
  (function calc() {
    const a = $('#calcA'), b = $('#calcB'), out = $('#calcResult');
    if (!a) return;
    document.querySelectorAll('.calc-ops button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const x = parseFloat(a.value), y = parseFloat(b.value);
        if (isNaN(x) || isNaN(y)) { out.textContent = 'Enter numbers'; return; }
        let r;
        switch (btn.dataset.op) {
          case '+': r = x + y; break;
          case '-': r = x - y; break;
          case '*': r = x * y; break;
          case '/': r = y === 0 ? 'Undefined' : x / y; break;
        }
        if (typeof r === 'number') r = +r.toFixed(6);
        if (window.gsap && typeof r === 'number') {
          const o = { v: 0 };
          gsap.to(o, { v: r, duration: 0.6, ease: 'power3.out', onUpdate: () => (out.textContent = Number.isInteger(r) ? Math.round(o.v) : o.v.toFixed(2)), onComplete: () => (out.textContent = r) });
        } else out.textContent = r;
      });
    });
  })();

  /* ---------- glow follows pointer in sim cards ---------- */
  document.querySelectorAll('.sim').forEach((s) => {
    s.addEventListener('pointermove', (e) => {
      const r = s.getBoundingClientRect();
      s.style.setProperty('--mx', e.clientX - r.left + 'px');
      s.style.setProperty('--my', e.clientY - r.top + 'px');
    });
  });
})();
