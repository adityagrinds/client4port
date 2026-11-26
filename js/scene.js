/* =========================================================
   3D TURBOFAN — procedural jet engine
   Twisted fan · 6-stage compressor (N2) · annular combustor
   3-stage turbine (glows with throttle) · exhaust plume · intake flow
   Nacelle splits for a cutaway; stages explode along the axis.
   Exposes window.GEAR = { S, pointer }
   ========================================================= */
(function () {
  const canvas = document.getElementById('gl');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = () => innerWidth < 900;
  const LIME = 0xc8ff3e, CYAN = 0x6ad7ff;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.style.display = 'none';
    window.GEAR = { S: { intro: 0 }, pointer: { x: 0, y: 0 }, failed: true };
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, 22);

  /* ---------- studio environment ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x020306);
  const panel = (hex, k, w, h, p) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); env.add(m);
  };
  panel('#ffffff', 4.5, 16, 3, [0, 9, 3]);
  panel('#ffffff', 2.0, 3, 10, [9, 0, 6]);
  panel('#6ad7ff', 2.6, 3, 12, [-10, 0, 3]);
  panel('#c8ff3e', 0.9, 3, 10, [10, 2, -4]);
  panel('#ffffff', 1.3, 24, 2, [0, -7, 9]);
  scene.environment = pmrem.fromScene(env, 0.035).texture;

  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(5, 9, 10); scene.add(key);
  const rim = new THREE.PointLight(CYAN, 45, 45, 2); rim.position.set(-9, -1, 5); scene.add(rim);
  const rim2 = new THREE.PointLight(LIME, 18, 40, 2); rim2.position.set(9, 6, -6); scene.add(rim2);
  scene.add(new THREE.AmbientLight(0xffffff, 0.08));

  /* ---------- materials ---------- */
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ metalness: 1, transparent: true }, o));
  const titanium = M({ color: 0xb8c0cc, roughness: 0.22 });
  const dark = M({ color: 0x1e232c, roughness: 0.4 });
  const bladeMat = M({ color: 0x9aa5b4, roughness: 0.18, side: THREE.DoubleSide });
  const nacelleMat = M({ color: 0xd9dee6, roughness: 0.28, metalness: 0.85, side: THREE.DoubleSide });
  const hotMat = M({ color: 0x8a6d55, roughness: 0.3, emissive: 0xff5a1a, emissiveIntensity: 0 });
  const fuelMat = new THREE.MeshStandardMaterial({ color: 0x0a1420, emissive: CYAN, emissiveIntensity: 1, transparent: true });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const wireMat = new THREE.LineBasicMaterial({ color: LIME, transparent: true, opacity: 0 });
  const skelMat = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.18 });
  const solids = [titanium, dark, bladeMat, hotMat, fuelMat];

  const edges = (mesh, thr = 30) => { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thr), wireMat)); return mesh; };
  const lathe = (pts, seg = 64, phiS = 0, phiL = Math.PI * 2) => {
    const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg, phiS, phiL);
    g.rotateX(Math.PI / 2); // lathe Y-axis → engine Z-axis (intake at +Z)
    return g;
  };
  const ringZ = (R, t, mat, seg = 64) => new THREE.Mesh(new THREE.TorusGeometry(R, t, 12, seg), mat);

  const rig = new THREE.Group(), engine = new THREE.Group();
  rig.add(engine); scene.add(rig);
  const parts = []; // exploded view along axis
  const addPart = (obj, dz, parent = engine) => { parent.add(obj); parts.push({ obj, base: obj.position.clone(), dz }); return obj; };

  /* ---------- fan (N1) ---------- */
  const fan = new THREE.Group(); fan.position.z = 3.1;
  const fanWrap = new THREE.Group(); fanWrap.add(fan); addPart(fanWrap, 2.6);
  const FAN_N = 22, ROOT = 0.5, LEN = 1.55;
  const bladeGeo = new THREE.BoxGeometry(0.62, LEN, 0.045, 1, 12, 1);
  bladeGeo.translate(0, ROOT + LEN / 2, 0);
  {
    const pa = bladeGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      const t = (y - ROOT) / LEN;
      const w = 0.75 + 0.45 * t;   // wider toward the tip
      const a = 0.25 + 0.75 * t;   // twist root → tip
      const xx = x * w;
      pa.setXYZ(i, xx * Math.cos(a) - z * Math.sin(a), y, xx * Math.sin(a) + z * Math.cos(a));
    }
    bladeGeo.computeVertexNormals();
  }
  for (let k = 0; k < FAN_N; k++) {
    const b = edges(new THREE.Mesh(bladeGeo, bladeMat), 50);
    b.rotation.z = (k / FAN_N) * Math.PI * 2; fan.add(b);
  }
  fan.add(edges(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.5, 40).rotateX(Math.PI / 2), dark), 40));
  // spinner with painted spiral
  const spinner = new THREE.Group(); spinner.position.z = 3.35;
  const spinnerWrap = new THREE.Group(); spinnerWrap.add(spinner); addPart(spinnerWrap, 3.4);
  spinner.add(new THREE.Mesh(lathe([[0.001, 0.85], [0.18, 0.78], [0.36, 0.55], [0.5, 0.25], [0.56, 0]], 48), titanium));
  const spiralPts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, z = 0.85 * (1 - t) + 0.01, r = 0.57 * Math.sqrt(t) + 0.004, a = t * Math.PI * 2.2;
    spiralPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z));
  }
  spinner.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 80, 0.025, 6), new THREE.MeshBasicMaterial({ color: LIME })));

  /* ---------- compressor (N2): rotors + static stator rings ---------- */
  const comp = [];
  const smallBlade = new THREE.BoxGeometry(0.16, 1, 0.025);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler();
  function bladeRing(n, rIn, rOut, pitch, mat) {
    const inst = new THREE.InstancedMesh(smallBlade, mat, n);
    const len = rOut - rIn, r = rIn + len / 2;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      tmpE.set(0, pitch, a, 'ZYX'); tmpQ.setFromEuler(tmpE);
      tmpP.set(-Math.sin(a) * r, Math.cos(a) * r, 0); tmpS.set(1, len, 1);
      tmpM.compose(tmpP, tmpQ, tmpS); inst.setMatrixAt(k, tmpM);
    }
    return inst;
  }
  for (let s = 0; s < 6; s++) {
    const z = 2.35 - s * 0.38, rOut = 1.5 - s * 0.1, rIn = 0.55;
    const stage = new THREE.Group(); stage.position.z = z;
    stage.add(edges(new THREE.Mesh(new THREE.CylinderGeometry(rIn + 0.05, rIn + 0.05, 0.12, 32).rotateX(Math.PI / 2), titanium), 40));
    stage.add(bladeRing(30 + s * 2, rIn, rOut, 0.55, bladeMat));
    const wrap = new THREE.Group(); wrap.add(stage); addPart(wrap, 1.2 + (5 - s) * 0.28);
    comp.push(stage);
    const st = ringZ(rOut + 0.02, 0.025, dark); st.position.z = z - 0.19; addPart(st, 1.1 + (5 - s) * 0.28);
  }

  /* ---------- combustor ---------- */
  const comb = new THREE.Group(); comb.position.z = -0.55; addPart(comb, 0);
  comb.add(edges(new THREE.Mesh(lathe([[0.7, 0.45], [1.25, 0.4], [1.35, 0], [1.25, -0.5], [0.75, -0.55], [0.7, 0.45]], 56), hotMat), 40));
  const flameRing = ringZ(1.02, 0.17, flameMat, 80); flameRing.position.z = -0.1; comb.add(flameRing);
  const nozzles = [];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const nz = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), fuelMat.clone());
    nz.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0.42); comb.add(nz); nozzles.push(nz); solids.push(nz.material);
  }
  const combLight = new THREE.PointLight(CYAN, 0, 8, 2); combLight.position.z = -0.4; comb.add(combLight);

  /* ---------- turbine (hot) ---------- */
  const turb = [];
  for (let s = 0; s < 3; s++) {
    const z = -1.35 - s * 0.38, rOut = 1.05 + s * 0.12, rIn = 0.5;
    const stage = new THREE.Group(); stage.position.z = z;
    stage.add(edges(new THREE.Mesh(new THREE.CylinderGeometry(rIn + 0.05, rIn + 0.05, 0.12, 32).rotateX(Math.PI / 2), hotMat), 40));
    stage.add(bladeRing(40, rIn, rOut, -0.7, hotMat));
    const wrap = new THREE.Group(); wrap.add(stage); addPart(wrap, -1.0 - s * 0.35);
    turb.push(stage);
  }

  /* ---------- shaft, exhaust cone, nozzle ---------- */
  const shaft = edges(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.6, 24).rotateX(Math.PI / 2), titanium), 40);
  shaft.position.z = 0.2; engine.add(shaft);
  const cone = edges(new THREE.Mesh(lathe([[0.62, -2.45], [0.55, -2.9], [0.32, -3.4], [0.04, -3.85]], 48), dark), 40);
  addPart(cone, -2.4);
  const nozzleRing = ringZ(1.48, 0.05, titanium, 96); nozzleRing.position.z = -2.95; addPart(nozzleRing, -2.0);

  /* ---------- nacelle (splits into top / bottom halves for the cutaway) ---------- */
  const NAC = [[2.05, 3.75], [2.22, 3.62], [2.3, 3.3], [2.3, 2.2], [2.16, 0.6], [1.95, -0.9], [1.72, -2.2], [1.55, -2.95]];
  const nacTop = new THREE.Group(), nacBot = new THREE.Group();
  nacTop.add(new THREE.Mesh(lathe(NAC, 48, Math.PI / 2, Math.PI), nacelleMat));
  nacBot.add(new THREE.Mesh(lathe(NAC, 48, -Math.PI / 2, Math.PI), nacelleMat));
  engine.add(nacTop, nacBot);
  const lip = ringZ(2.12, 0.07, titanium, 96); lip.position.z = 3.72; engine.add(lip);
  const ribs = new THREE.Group(); engine.add(ribs);
  NAC.forEach(([r, z], i) => {
    if (i % 2) return;
    const pts = [...Array(97)].map((_, k) => new THREE.Vector3(Math.cos((k / 96) * Math.PI * 2) * r, Math.sin((k / 96) * Math.PI * 2) * r, z));
    ribs.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), skelMat));
  });

  /* ---------- flow particles: intake streaks + exhaust plume ---------- */
  function flowPoints(count, intake) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      seed[i] = Math.random();
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r; pos[i * 3 + 2] = 0;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uFlow: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uAmt: { value: 0 } },
      vertexShader: `
        attribute float seed; uniform float uFlow; uniform float uPx; varying float vT;
        void main(){
          float t = fract(seed * 7.13 + uFlow * (0.6 + seed * 0.5));
          vec3 p = position;
          ${intake
            ? 'p.xy *= mix(3.6, 1.9, t); p.z = mix(11.0, 3.4, t);'
            : 'p.xy *= mix(1.3, 2.4, t) * (0.6 + 0.4 * seed); p.z = mix(-3.0, -11.0, t);'}
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.2 + seed * 2.6) * uPx * (20.0 / -mv.z) * ${intake ? '1.0' : '(1.0 + t * 1.8)'};
          vT = t;
        }`,
      fragmentShader: `
        uniform float uAmt; varying float vT;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          ${intake
            ? 'vec3 c = vec3(0.75, 0.95, 1.0); float f = sin(vT * 3.1416);'
            : 'vec3 c = mix(vec3(0.85, 1.0, 0.5), vec3(0.42, 0.84, 1.0), vT); float f = 1.0 - vT;'}
          gl_FragColor = vec4(c, a * f * uAmt * 0.55);
        }`
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    return pts;
  }
  const intakeFlow = flowPoints(coarse ? 350 : 900, true); engine.add(intakeFlow);
  const plume = flowPoints(coarse ? 500 : 1400, false); engine.add(plume);

  /* ---------- ambient dust ---------- */
  const PCOUNT = coarse ? 400 : 1100;
  const dGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(PCOUNT * 3), dseed = new Float32Array(PCOUNT);
  for (let i = 0; i < PCOUNT; i++) {
    const r = 7 + Math.random() * 22, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    dpos[i * 3] = r * Math.sin(p) * Math.cos(t); dpos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t) * 0.6; dpos[i * 3 + 2] = r * Math.cos(p) - 6;
    dseed[i] = Math.random();
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dGeo.setAttribute('seed', new THREE.BufferAttribute(dseed, 1));
  const dMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uAlpha: { value: 1 } },
    vertexShader: `attribute float seed; uniform float uTime; uniform float uPx; varying float vS;
      void main(){ vec3 p = position; p.y += sin(uTime*0.3 + seed*30.0)*0.6; p.x += cos(uTime*0.2 + seed*20.0)*0.4;
      vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (1.0 + seed*2.2) * uPx * (22.0 / -mv.z); vS = seed; }`,
    fragmentShader: `varying float vS; uniform float uAlpha;
      void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d);
      vec3 c = mix(vec3(0.78,1.0,0.24), vec3(0.42,0.84,1.0), step(0.5,vS)); gl_FragColor = vec4(c, a*0.45*uAlpha); }`
  });
  const dust = new THREE.Points(dGeo, dMat); scene.add(dust);

  /* ---------- state ---------- */
  const S = { x: -3.6, y: 0.1, z: -2, scale: 1.05, rx: 0.12, ry: 0.72, rz: 0.05, explode: 0, split: 0, wire: 0, solid: 1, speed: 3, boost: 0, intro: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 600 ? 34 : w < 900 ? 28 : 22;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let n1 = 0, flow = 0, visible = true, boostS = 0;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    boostS += (S.boost - boostS) * 0.1; S.boost *= 0.9;
    const spd = (S.speed + boostS) * (0.15 + 0.85 * S.intro);
    const throttle = Math.min(spd / 14, 1);
    n1 += dt * spd;
    flow += dt * (0.15 + spd * 0.09);
    const scrollSpin = scrollY * 0.003;

    // N1 spool (fan + LP turbine) and faster N2 spool (compressor + HP turbine)
    fan.rotation.z = -(n1 + scrollSpin);
    spinner.rotation.z = fan.rotation.z;
    comp.forEach((c, i) => { c.rotation.z = -(n1 * 1.65 + scrollSpin) - i * 0.2; });
    turb.forEach((c, i) => { c.rotation.z = i === 0 ? -(n1 * 1.65 + scrollSpin) : -(n1 + scrollSpin) - i * 0.3; });
    shaft.rotation.z = fan.rotation.z;

    // exploded view along the axis + nacelle cutaway
    const ex = S.explode;
    for (const p of parts) p.obj.position.set(p.base.x, p.base.y, p.base.z + p.dz * ex);
    nacTop.position.y = 2.8 * S.split; nacBot.position.y = -2.8 * S.split;
    lip.position.y = 2.8 * S.split;

    // heat + combustion
    hotMat.emissiveIntensity = 0.15 + throttle * 1.8;
    flameMat.opacity = (0.25 + throttle * 0.65) * (0.85 + Math.sin(t * 40) * 0.15) * S.intro;
    combLight.intensity = (5 + throttle * 30) * S.solid;
    nozzles.forEach((nz, i) => { nz.material.emissiveIntensity = 0.6 + throttle * 2.5 + Math.sin(t * 30 + i) * 0.4; });
    intakeFlow.material.uniforms.uFlow.value = flow;
    plume.material.uniforms.uFlow.value = flow * 1.4;
    intakeFlow.material.uniforms.uAmt.value = (0.25 + throttle) * S.intro;
    plume.material.uniforms.uAmt.value = (0.15 + throttle * 1.3) * S.intro;

    for (const m of solids) m.opacity = S.solid;
    nacelleMat.opacity = S.solid * (1 - S.split * 0.55);
    wireMat.opacity = S.wire;
    skelMat.opacity = 0.08 + S.wire * 0.4;

    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    const k = small() ? 0.45 : 1;
    rig.position.set(S.x * k, S.y + Math.sin(t * 0.6) * 0.12, S.z);
    rig.scale.setScalar(S.scale * (0.5 + 0.5 * S.intro));
    rig.rotation.set(S.rx + pointer.sy * 0.1, S.ry + pointer.sx * 0.22 + (1 - S.intro) * 1.4, S.rz);
    engine.rotation.z = Math.sin(t * 70) * 0.003 * throttle; // high-thrust shudder

    dust.rotation.y = t * 0.02 + pointer.sx * 0.05;
    dMat.uniforms.uTime.value = t; dMat.uniforms.uAlpha.value = S.intro;
    renderer.render(scene, camera);
  }
  tick();

  window.GEAR = { S, pointer };
})();
