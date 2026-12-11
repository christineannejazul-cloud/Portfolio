(() => {
  /* ============================================================
     0. IDLE BACKGROUND DESIGN TOGGLE ON HOVER
  ============================================================ */
  const bgAmbient = document.getElementById('bg-ambient');
  if (bgAmbient) {
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        if (!bgAmbient.classList.contains('is-hovering')) {
          bgAmbient.classList.add('is-hovering');
        }
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      bgAmbient.classList.remove('is-hovering');
    });
  }

  /* ============================================================
     0B. LOWKEY AMBIENT BACKGROUND SPARKLES
  ============================================================ */
  const sparkleCanvas = document.getElementById('bg-sparkles');
  if (sparkleCanvas) {
    const sCtx = sparkleCanvas.getContext('2d');
    const reduceSparkle = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SPARKLE_COUNT = 48;
    const sparks = [];
    let sWidth = 0;
    let sHeight = 0;

    function resizeSparkles() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sWidth = window.innerWidth;
      sHeight = window.innerHeight;
      sparkleCanvas.width = Math.round(sWidth * dpr);
      sparkleCanvas.height = Math.round(sHeight * dpr);
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeSparkles();
    window.addEventListener('resize', resizeSparkles);

    const palette = [
      '246, 237, 232',
      '242, 198, 190',
      '255, 233, 214',
    ];

    for (let i = 0; i < SPARKLE_COUNT; i++) {
      const isGlint = i % 4 === 0;
      sparks.push({
        x: Math.random() * sWidth,
        y: Math.random() * sHeight,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -(0.04 + Math.random() * 0.1),
        size: isGlint ? 2.4 + Math.random() * 2.2 : 0.7 + Math.random() * 1.0,
        maxAlpha: isGlint ? 0.24 + Math.random() * 0.18 : 0.12 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        speed: 0.45 + Math.random() * 0.75,
        isGlint,
        rgb: palette[i % palette.length],
      });
    }

    function drawGlint(x, y, r, rgba) {
      sCtx.fillStyle = rgba;
      sCtx.beginPath();
      sCtx.moveTo(x, y - r);
      sCtx.quadraticCurveTo(x, y, x + r, y);
      sCtx.quadraticCurveTo(x, y, x, y + r);
      sCtx.quadraticCurveTo(x, y, x - r, y);
      sCtx.quadraticCurveTo(x, y, x, y - r);
      sCtx.fill();
    }

    let startTs = performance.now();
    function renderSparkles(now) {
      const t = (now - startTs) * 0.001;
      sCtx.clearRect(0, 0, sWidth, sHeight);

      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        if (!reduceSparkle) {
          sp.x += sp.vx;
          sp.y += sp.vy;
          if (sp.y < -10) sp.y = sHeight + 10;
          if (sp.x < -10) sp.x = sWidth + 10;
          if (sp.x > sWidth + 10) sp.x = -10;
        }

        const wave = reduceSparkle
          ? 0.65
          : Math.pow(0.5 + 0.5 * Math.sin(t * sp.speed + sp.phase), 2.2);
        const alpha = sp.maxAlpha * wave;
        if (alpha < 0.015) continue;

        const rgba = `rgba(${sp.rgb}, ${alpha.toFixed(3)})`;
        if (sp.isGlint) {
          drawGlint(sp.x, sp.y, sp.size * (0.7 + 0.3 * wave), rgba);
        } else {
          sCtx.fillStyle = rgba;
          sCtx.beginPath();
          sCtx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
          sCtx.fill();
        }
      }

      if (!reduceSparkle) {
        requestAnimationFrame(renderSparkles);
      }
    }

    requestAnimationFrame(renderSparkles);
  }

  /* ============================================================
     1. ACTIVE SECTION TRACKING (HEADER NAV + FOOTER COUNTER)
  ============================================================ */
  const sections = Array.from(document.querySelectorAll('main .section'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const counterEl = document.getElementById('section-counter');

  const setActiveSection = (id, indexLabel) => {
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.section === id);
    });
    if (counterEl && indexLabel) {
      counterEl.textContent = indexLabel;
    }
  };

  if (window.location.hash) {
    const initialTarget = document.querySelector(window.location.hash);
    if (initialTarget) {
      window.scrollTo({ top: initialTarget.offsetTop, behavior: 'instant' });
      setActiveSection(initialTarget.id, initialTarget.dataset.index);
    }
  }

  const updateActiveOnScroll = () => {
    if (window.scrollY < 40) {
      setActiveSection(sections[0].id, sections[0].dataset.index);
      return;
    }
    const mid = window.scrollY + Math.min(window.innerHeight * 0.45, 420);
    let current = sections[0];
    for (const sec of sections) {
      if (sec.offsetTop <= mid) {
        current = sec;
      }
    }
    if (current) {
      setActiveSection(current.id, current.dataset.index);
    }
  };

  if (sections.length) {
    window.addEventListener('scroll', updateActiveOnScroll, { passive: true });
    if (!window.location.hash) {
      updateActiveOnScroll();
    }
  }

  /* ============================================================
     2. 3D WIREFRAME MORPHING FIGURES CANVAS (CYCLES EVERY 10s)
  ============================================================ */
  const canvas = document.getElementById('knot-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const figureLabelEl = document.getElementById('figure-label');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const U_STEPS = 120; // longitudinal segments along closed curve
  const V_STEPS = 16;  // cross-section tube segments

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function normalize(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  // Build seamless closed tubular wireframe mesh using Parallel Transport frame
  function buildTubeMesh(curveFn, tubeRadiusFn, twistTurns = 0) {
    const eps = 0.001;
    const centers = [];
    const tangents = [];

    for (let i = 0; i < U_STEPS; i++) {
      const t = (i / U_STEPS) * Math.PI * 2;
      centers.push(curveFn(t));
      const pNext = curveFn(t + eps);
      const pPrev = curveFn(t - eps);
      tangents.push(
        normalize([
          pNext[0] - pPrev[0],
          pNext[1] - pPrev[1],
          pNext[2] - pPrev[2],
        ])
      );
    }

    const normals = [];
    const binormals = [];
    const t0 = tangents[0];
    const seed = Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let n = normalize(cross(t0, seed));
    let b = normalize(cross(t0, n));
    normals.push(n);
    binormals.push(b);

    for (let i = 1; i <= U_STEPS; i++) {
      const tPrev = tangents[i - 1];
      const tCurr = tangents[i % U_STEPS];
      const axis = cross(tPrev, tCurr);
      const axisLen = Math.hypot(axis[0], axis[1], axis[2]);
      if (axisLen > 1e-6) {
        const k = [axis[0] / axisLen, axis[1] / axisLen, axis[2] / axisLen];
        const cosA = Math.max(-1, Math.min(1, dot(tPrev, tCurr)));
        const angle = Math.acos(cosA);
        const sinA = Math.sin(angle);
        const kCrossN = cross(k, n);
        const kDotN = dot(k, n);
        n = normalize([
          n[0] * cosA + kCrossN[0] * sinA + k[0] * kDotN * (1 - cosA),
          n[1] * cosA + kCrossN[1] * sinA + k[1] * kDotN * (1 - cosA),
          n[2] * cosA + kCrossN[2] * sinA + k[2] * kDotN * (1 - cosA),
        ]);
      }
      n = normalize([
        n[0] - tCurr[0] * dot(n, tCurr),
        n[1] - tCurr[1] * dot(n, tCurr),
        n[2] - tCurr[2] * dot(n, tCurr),
      ]);
      b = normalize(cross(tCurr, n));
      if (i < U_STEPS) {
        normals.push(n);
        binormals.push(b);
      }
    }

    const twistAngle = Math.atan2(dot(n, binormals[0]), dot(n, normals[0]));
    const rings = [];

    for (let i = 0; i < U_STEPS; i++) {
      const p = centers[i];
      const t = (i / U_STEPS) * Math.PI * 2;
      const corr = -(i / U_STEPS) * twistAngle + t * twistTurns;
      const cosC = Math.cos(corr);
      const sinC = Math.sin(corr);
      const ni = [
        normals[i][0] * cosC + binormals[i][0] * sinC,
        normals[i][1] * cosC + binormals[i][1] * sinC,
        normals[i][2] * cosC + binormals[i][2] * sinC,
      ];
      const bi = [
        binormals[i][0] * cosC - normals[i][0] * sinC,
        binormals[i][1] * cosC - normals[i][1] * sinC,
        binormals[i][2] * cosC - normals[i][2] * sinC,
      ];

      const ring = [];
      for (let j = 0; j < V_STEPS; j++) {
        const phi = (j / V_STEPS) * Math.PI * 2;
        const [rx, ry] = tubeRadiusFn(t, phi);
        const cosP = Math.cos(phi) * rx;
        const sinP = Math.sin(phi) * ry;

        ring.push([
          p[0] + cosP * ni[0] + sinP * bi[0],
          p[1] + cosP * ni[1] + sinP * bi[1],
          p[2] + cosP * ni[2] + sinP * bi[2],
        ]);
      }
      rings.push(ring);
    }

    return rings;
  }

  const FIGURES = [
    {
      label: 'FIG. 01 — TORUS KNOT',
      points: buildTubeMesh(
        (t) => [
          Math.sin(t) + 2 * Math.sin(2 * t),
          Math.cos(t) - 2 * Math.cos(2 * t),
          -Math.sin(3 * t),
        ],
        () => [0.56, 0.56]
      ),
    },
    {
      label: 'FIG. 02 — CINQUEFOIL KNOT',
      points: buildTubeMesh(
        (t) => {
          const r = 2.05 + 0.85 * Math.cos(5 * t);
          return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.9 * Math.sin(5 * t)];
        },
        () => [0.42, 0.42]
      ),
    },
    {
      label: 'FIG. 03 — LISSAJOUS LOOP',
      points: buildTubeMesh(
        (t) => [
          2.1 * Math.cos(t) + 0.65 * Math.cos(3 * t),
          2.1 * Math.sin(t) - 0.65 * Math.sin(3 * t),
          1.35 * Math.sin(2 * t),
        ],
        () => [0.46, 0.46]
      ),
    },
    {
      label: 'FIG. 04 — MÖBIUS TORUS',
      points: buildTubeMesh(
        (t) => [
          2.45 * Math.cos(t),
          2.45 * Math.sin(t),
          0.42 * Math.sin(2 * t),
        ],
        () => [0.92, 0.26],
        2
      ),
    },
    {
      label: 'FIG. 05 — HELIX COIL',
      points: buildTubeMesh(
        (t) => {
          const r = 2.25 + 0.68 * Math.cos(4 * t);
          return [r * Math.cos(t), r * Math.sin(t), 0.95 * Math.sin(4 * t)];
        },
        () => [0.48, 0.48]
      ),
    },
  ];

  let activeIndex = 0;
  let fromPoints = FIGURES[0].points;
  let toPoints = FIGURES[0].points;
  let morphProgress = 1;
  let morphStartTime = 0;
  const MORPH_DURATION_MS = 1400;
  const CYCLE_INTERVAL_MS = 10000;

  // Working interpolated mesh buffer
  const points = FIGURES[0].points.map((ring) => ring.map((pt) => [...pt]));

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  const figureButtons = Array.from(document.querySelectorAll('.figure-btn'));

  function setFigure(nextIndex) {
    if (nextIndex === activeIndex && morphProgress >= 1) return;
    fromPoints = points.map((ring) => ring.map((pt) => [...pt]));
    activeIndex = (nextIndex + FIGURES.length) % FIGURES.length;
    toPoints = FIGURES[activeIndex].points;
    morphProgress = 0;
    morphStartTime = performance.now();

    if (figureLabelEl) {
      figureLabelEl.textContent = FIGURES[activeIndex].label;
    }

    figureButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === activeIndex);
    });

    if (prefersReducedMotion) {
      for (let i = 0; i < U_STEPS; i++) {
        for (let j = 0; j < V_STEPS; j++) {
          points[i][j][0] = toPoints[i][j][0];
          points[i][j][1] = toPoints[i][j][1];
          points[i][j][2] = toPoints[i][j][2];
        }
      }
      morphProgress = 1;
      render();
    }
  }

  let cycleTimer = setInterval(() => setFigure(activeIndex + 1), CYCLE_INTERVAL_MS);

  figureButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetIdx = Number(btn.dataset.fig);
      if (Number.isNaN(targetIdx)) return;
      setFigure(targetIdx);
      clearInterval(cycleTimer);
      cycleTimer = setInterval(() => setFigure(activeIndex + 1), CYCLE_INTERVAL_MS);
    });
  });

  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  let rotX = 0.45;
  let rotY = 0.35;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (isDragging) {
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      rotY += dx * 0.008;
      rotX += dy * 0.008;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    } else {
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetTiltY = nx * 0.35;
      targetTiltX = ny * 0.35;
    }
  });

  const endDrag = () => {
    isDragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => {
    isDragging = false;
    targetTiltX = 0;
    targetTiltY = 0;
  });

  function project(v, ax, ay, scale, cx, cy) {
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);
    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);

    // Rotate Y
    const x1 = v[0] * cosY - v[2] * sinY;
    const z1 = v[0] * sinY + v[2] * cosY;

    // Rotate X
    const y2 = v[1] * cosX - z1 * sinX;
    const z2 = v[1] * sinX + z1 * cosX;

    const camDist = 8.5;
    const persp = camDist / (camDist - z2);

    return {
      x: cx + x1 * scale * persp,
      y: cy + y2 * scale * persp,
      z: z2,
    };
  }

  let currentTiltX = 0;
  let currentTiltY = 0;

  function render() {
    if (morphProgress < 1) {
      const elapsed = performance.now() - morphStartTime;
      morphProgress = Math.min(1, elapsed / MORPH_DURATION_MS);
      const t = easeInOutCubic(morphProgress);
      for (let i = 0; i < U_STEPS; i++) {
        for (let j = 0; j < V_STEPS; j++) {
          const f = fromPoints[i][j];
          const to = toPoints[i][j];
          points[i][j][0] = f[0] + (to[0] - f[0]) * t;
          points[i][j][1] = f[1] + (to[1] - f[1]) * t;
          points[i][j][2] = f[2] + (to[2] - f[2]) * t;
        }
      }
    }

    if (!prefersReducedMotion && !isDragging) {
      rotY += 0.0022;
      rotX += 0.0009;
    }

    currentTiltX += (targetTiltX - currentTiltX) * 0.06;
    currentTiltY += (targetTiltY - currentTiltY) * 0.06;

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const scale = Math.min(width, height) * 0.112;

    const ax = rotX + currentTiltX;
    const ay = rotY + currentTiltY;

    const projected = points.map((ring) =>
      ring.map((pt) => project(pt, ax, ay, scale, cx, cy))
    );

    const segments = [];

    for (let i = 0; i < U_STEPS; i++) {
      const nextI = (i + 1) % U_STEPS;
      for (let j = 0; j < V_STEPS; j++) {
        const nextJ = (j + 1) % V_STEPS;
        const a = projected[i][j];
        const b = projected[nextI][j];
        const c = projected[i][nextJ];

        segments.push({
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          z: (a.z + b.z) * 0.5,
        });

        // Draw cross-sectional ring at every 2nd u step for crisp airy wireframe
        if (i % 2 === 0) {
          segments.push({
            x1: a.x,
            y1: a.y,
            x2: c.x,
            y2: c.y,
            z: (a.z + c.z) * 0.5,
          });
        }
      }
    }

    // Painter's algorithm back-to-front sorting
    segments.sort((s1, s2) => s1.z - s2.z);

    ctx.lineWidth = 0.9;
    for (let k = 0; k < segments.length; k++) {
      const s = segments[k];
      // Normalize depth [-3.2, 3.2] -> alpha [0.11, 0.72] so wireframe stays clearly in front
      const depthNorm = Math.max(0, Math.min(1, (s.z + 3.2) / 6.4));
      const alpha = 0.11 + depthNorm * 0.61;
      ctx.strokeStyle = `rgba(242, 202, 196, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(render);
    }
  }

  render();
})();
