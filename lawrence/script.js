(() => {
  /* ============================================================
     1. OS SCREEN NAVIGATION
  ============================================================ */
  const screens = Array.from(document.querySelectorAll('.os-screen'));
  const dirItems = Array.from(document.querySelectorAll('.dir-item'));
  const navTriggers = Array.from(document.querySelectorAll('[data-nav]'));
  const topbarPath = document.getElementById('topbar-path');
  const screenIndicator = document.getElementById('screen-indicator');
  const statusMessage = document.getElementById('status-message');
  const heroHeadingText = document.getElementById('hero-heading-text');
  const typingReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let statusTimer = null;
  let typingTimer = null;
  let typingSession = 0;

  function startHeroTyping() {
    if (!heroHeadingText) return;

    clearTimeout(typingTimer);
    const currentSession = ++typingSession;
    const name = 'Lawrence Andy Dr. Andaliza';

    if (typingReducedMotion) {
      heroHeadingText.textContent = name;
      return;
    }

    heroHeadingText.textContent = '';
    let characterIndex = 0;

    const typeNextCharacter = () => {
      if (typingSession !== currentSession) return;

      characterIndex += 1;
      heroHeadingText.textContent = name.slice(0, characterIndex);

      if (characterIndex < name.length) {
        typingTimer = setTimeout(typeNextCharacter, 58 + Math.random() * 48);
      }
    };

    typingTimer = setTimeout(typeNextCharacter, 280);
  }

  function switchScreen(targetId, pushHash = true) {
    const targetScreen = screens.find((s) => s.id === targetId) || screens[0];
    if (!targetScreen) return;

    screens.forEach((sec) => {
      const active = sec.id === targetScreen.id;
      sec.classList.toggle('is-active', active);
      sec.hidden = !active;
    });

    dirItems.forEach((item) => {
      item.classList.toggle('is-active', item.dataset.nav === targetScreen.id);
    });

    if (topbarPath) {
      topbarPath.textContent = targetScreen.dataset.route || `~/${targetScreen.id}`;
    }
    if (screenIndicator) {
      screenIndicator.textContent = targetScreen.dataset.screen || 'SCREEN 01/03';
    }
    if (statusMessage) {
      statusMessage.textContent = `MOUNTED ${(targetScreen.dataset.route || '').toUpperCase()}`;
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => {
        statusMessage.textContent = 'SYSTEM READY';
      }, 1200);
    }

    if (targetScreen.id === 'index') {
      startHeroTyping();
    }

    if (pushHash && window.location.hash !== `#${targetScreen.id}`) {
      history.replaceState(null, '', `#${targetScreen.id}`);
    }
  }

  navTriggers.forEach((el) => {
    el.addEventListener('click', (e) => {
      const target = el.dataset.nav;
      if (!target) return;
      e.preventDefault();
      switchScreen(target);
    });
  });

  if (window.location.hash) {
    const initialId = window.location.hash.slice(1);
    switchScreen(initialId, false);
  }

  /* ============================================================
     2. ANIMATED CLI COMMAND-TYPING BACKGROUND (NO GRID)
  ============================================================ */
  const cliCanvas = document.getElementById('cli-bg-canvas');
  if (cliCanvas) {
    const cliCtx = cliCanvas.getContext('2d');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cw = 0;
    let ch = 0;

    function resizeCliBg() {
      const rect = cliCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = rect.width;
      ch = rect.height;
      cliCanvas.width = Math.round(cw * dpr);
      cliCanvas.height = Math.round(ch * dpr);
      cliCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCliBg();
    window.addEventListener('resize', resizeCliBg);

    const SCRIPT_SEQ = [
      { type: 'cmd', text: 'ssh -i ~/.ssh/id_ed25519 lawrence@crt-84.local' },
      { type: 'out', text: '[ok] authenticated session established (TLS 1.3)' },
      { type: 'cmd', text: 'uname -a && uptime' },
      { type: 'out', text: 'LawrenceOS 2026.01 crt-84 x86_64 :: load avg 0.14, 0.11, 0.08' },
      { type: 'cmd', text: 'git status --short --branch' },
      { type: 'out', text: '## main...origin/main [ahead 1]' },
      { type: 'out', text: ' M hardware/crt84_wireframe.js' },
      { type: 'out', text: ' M about/personnel_file.txt' },
      { type: 'cmd', text: 'npm run build -- --target=crt84 --wireframe' },
      { type: 'out', text: '> compiling isometric chassis mesh... done (118ms)' },
      { type: 'out', text: '> linking mechanical keycap matrix... done (46ms)' },
      { type: 'cmd', text: 'cat ~/about/profile.txt' },
      { type: 'out', text: 'NAME: Lawrence Andy DR. Andaliza  |  STRAND: TVL-CSS' },
      { type: 'out', text: 'BASE: CSJDM, Bulacan  |  EXP: Part-Time Researcher' },
      { type: 'cmd', text: 'ls -la ~/archive/' },
      { type: 'out', text: 'drwxr-xr-x  01_index   02_about   03_cv' },
      { type: 'cmd', text: './boot --display=crt84 --interactive' },
      { type: 'out', text: '[sys] viewport synced. awaiting user input_' },
    ];

    const historyLines = [];
    const MAX_HISTORY = 48;
    let seqIdx = 14;
    let charIdx = 0;
    let nextTickAt = performance.now() + 120;

    // Seed full-height CLI history so the background reads immediately across the workspace
    for (let i = 0; i < seqIdx; i++) {
      historyLines.push({ type: SCRIPT_SEQ[i].type, text: SCRIPT_SEQ[i].text });
    }

    if (prefersReduced) {
      for (let i = seqIdx; i < SCRIPT_SEQ.length; i++) {
        historyLines.push(SCRIPT_SEQ[i]);
      }
    }

    function stepCli(now) {
      if (prefersReduced || now < nextTickAt) return;

      const current = SCRIPT_SEQ[seqIdx];
      if (current.type === 'out') {
        historyLines.push({ type: 'out', text: current.text });
        if (historyLines.length > MAX_HISTORY) historyLines.shift();
        seqIdx = (seqIdx + 1) % SCRIPT_SEQ.length;
        charIdx = 0;
        nextTickAt = now + 240 + Math.random() * 180;
      } else {
        if (charIdx < current.text.length) {
          charIdx++;
          nextTickAt = now + 36 + Math.random() * 58;
        } else {
          historyLines.push({ type: 'cmd', text: current.text });
          if (historyLines.length > MAX_HISTORY) historyLines.shift();
          seqIdx = (seqIdx + 1) % SCRIPT_SEQ.length;
          charIdx = 0;
          nextTickAt = now + 420 + Math.random() * 260;
        }
      }
    }

    function drawCli(now) {
      stepCli(now);
      cliCtx.clearRect(0, 0, cw, ch);

      const lineH = 24;
      const startX = Math.max(24, cw - 560);
      const maxVisible = Math.max(10, Math.floor((ch - 32) / lineH));

      const activeEntry = !prefersReduced && SCRIPT_SEQ[seqIdx].type === 'cmd'
        ? { type: 'active', text: SCRIPT_SEQ[seqIdx].text.slice(0, charIdx) }
        : null;

      const display = historyLines.slice(-(maxVisible - (activeEntry ? 1 : 0)));
      if (activeEntry) display.push(activeEntry);

      cliCtx.font = '400 11.5px "JetBrains Mono", monospace';
      cliCtx.textBaseline = 'top';

      const prompt = 'lawrence@os:~$ ';
      const promptW = cliCtx.measureText(prompt).width;

      for (let i = 0; i < display.length; i++) {
        const line = display[i];
        const y = 20 + i * lineH;
        const ageFactor = 0.38 + 0.62 * ((i + 1) / Math.max(1, display.length));

        if (line.type === 'out') {
          cliCtx.fillStyle = `rgba(103, 232, 232, ${(0.065 * ageFactor).toFixed(3)})`;
          cliCtx.fillText(`  ${line.text}`, startX, y);
        } else {
          cliCtx.fillStyle = `rgba(103, 232, 232, ${(0.125 * ageFactor).toFixed(3)})`;
          cliCtx.fillText(prompt, startX, y);

          cliCtx.fillStyle = `rgba(226, 241, 255, ${(0.13 * ageFactor).toFixed(3)})`;
          cliCtx.fillText(line.text, startX + promptW, y);

          if (line.type === 'active' && Math.floor(now / 480) % 2 === 0) {
            const textW = cliCtx.measureText(line.text).width;
            cliCtx.fillStyle = 'rgba(103, 232, 232, 0.24)';
            cliCtx.fillRect(startX + promptW + textW + 2, y + 2, 7, 13);
          }
        }
      }

      if (!prefersReduced) {
        requestAnimationFrame(drawCli);
      }
    }

    requestAnimationFrame(drawCli);
  }

  /* ============================================================
     3. INTERACTIVE 3D WIREFRAME RETRO CRT-84 COMPUTER
  ============================================================ */
  const pcCanvas = document.getElementById('retro-pc-canvas');
  if (!pcCanvas) return;

  const ctx = pcCanvas.getContext('2d');
  const viewLabel = document.getElementById('view-label');
  const crtStatus = document.getElementById('crt-status');
  const btnRunCmd = document.getElementById('btn-run-cmd');
  const btnResetView = document.getElementById('btn-reset-view');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pw = 0;
  let ph = 0;

  function resizePc() {
    const rect = pcCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    pw = rect.width;
    ph = rect.height;
    pcCanvas.width = Math.round(pw * dpr);
    pcCanvas.height = Math.round(ph * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizePc();
  window.addEventListener('resize', resizePc);

  // Helper to construct wireframe boxes [x0, x1, y0, y1, z0, z1]
  // Coordinate system: +X right, +Y down, +Z toward viewer (front)
  const edges = [];

  function addEdge(a, b, tone = 'cyan', width = 1.15) {
    edges.push({ a, b, tone, width });
  }

  function addBox(x0, x1, y0, y1, z0, z1, tone = 'cyan', width = 1.15) {
    const c = [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ];
    const pairs = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    pairs.forEach(([i, j]) => addEdge(c[i], c[j], tone, width));
  }

  function addQuad(pts, tone = 'cyan', width = 1.15) {
    for (let i = 0; i < pts.length; i++) {
      addEdge(pts[i], pts[(i + 1) % pts.length], tone, width);
    }
  }

  // 1) Main CRT-84 Chassis (upper body slightly taller than base plinth)
  addBox(-1.45, 1.45, -1.55, 0.72, -1.25, 0.95, 'cyan', 1.35);
  // Subtle lower base plinth
  addBox(-1.38, 1.38, 0.72, 1.04, -1.16, 0.88, 'cyan', 1.25);

  // Blueprint wireframe panel lines across top & sides
  addEdge([-1.45, -1.55, -0.5], [1.45, -1.55, -0.5], 'blue', 0.85);
  addEdge([-1.45, -1.55, 0.25], [1.45, -1.55, 0.25], 'blue', 0.85);
  addEdge([-0.48, -1.55, -1.25], [-0.48, -1.55, 0.95], 'blue', 0.85);
  addEdge([0.48, -1.55, -1.25], [0.48, -1.55, 0.95], 'blue', 0.85);

  // Top carrying handle recess
  addBox(-0.42, 0.42, -1.55, -1.43, -0.95, -0.62, 'blue', 1.0);

  // Right-side vertical cooling louvers (6 slots)
  for (let i = 0; i < 6; i++) {
    const zPos = -0.78 + i * 0.23;
    addEdge([1.45, -0.42, zPos], [1.45, 0.28, zPos], 'blue', 1.0);
  }
  // Left-side subtle construction ribs
  addEdge([-1.45, -0.7, -1.25], [-1.45, -0.7, 0.95], 'blue', 0.75);
  addEdge([-1.45, 0.05, -1.25], [-1.45, 0.05, 0.95], 'blue', 0.75);

  // Front face bezel division line
  addEdge([-1.45, 0.16, 0.95], [1.45, 0.16, 0.95], 'blue', 0.95);

  // Recessed CRT screen outer frame & inner curved-feel bezel
  addQuad(
    [[-1.12, -1.26, 0.95], [1.12, -1.26, 0.95], [1.12, 0.02, 0.95], [-1.12, 0.02, 0.95]],
    'cyan',
    1.3
  );
  addQuad(
    [[-0.98, -1.14, 0.88], [0.98, -1.14, 0.88], [0.98, -0.1, 0.88], [-0.98, -0.1, 0.88]],
    'cyan',
    1.15
  );
  // Bezel corner depth struts
  addEdge([-1.12, -1.26, 0.95], [-0.98, -1.14, 0.88], 'blue', 0.9);
  addEdge([1.12, -1.26, 0.95], [0.98, -1.14, 0.88], 'blue', 0.9);
  addEdge([1.12, 0.02, 0.95], [0.98, -0.1, 0.88], 'blue', 0.9);
  addEdge([-1.12, 0.02, 0.95], [-0.98, -0.1, 0.88], 'blue', 0.9);

  // 3.5" Floppy drive bay (lower right front)
  addBox(0.16, 1.15, 0.3, 0.44, 0.9, 0.96, 'cyan', 1.1);
  addEdge([0.34, 0.37, 0.96], [1.02, 0.37, 0.96], 'cyan', 1.2);
  // Small front badge / power LED (lower left front)
  addBox(-1.14, -0.92, 0.31, 0.49, 0.93, 0.96, 'cyan', 1.0);

  // 2) Detached Angled Mechanical Keyboard (front of chassis)
  // Keyboard tray slightly sloped toward viewer
  const kbSlope = (z) => 1.02 + (z - 1.45) * 0.14;
  const kbTop = [
    [-1.72, kbSlope(1.38) - 0.14, 1.38],
    [1.72, kbSlope(1.38) - 0.14, 1.38],
    [1.72, kbSlope(2.38) - 0.14, 2.38],
    [-1.72, kbSlope(2.38) - 0.14, 2.38],
  ];
  const kbBot = [
    [-1.72, kbSlope(1.38), 1.38],
    [1.72, kbSlope(1.38), 1.38],
    [1.72, kbSlope(2.38), 2.38],
    [-1.72, kbSlope(2.38), 2.38],
  ];
  addQuad(kbTop, 'cyan', 1.3);
  addQuad(kbBot, 'cyan', 1.2);
  for (let i = 0; i < 4; i++) addEdge(kbTop[i], kbBot[i], 'cyan', 1.15);

  // Interactive 3D Keycaps array (4 rows)
  const keycaps = [];
  const rowDefs = [
    { z0: 1.47, z1: 1.64, cols: 12 },
    { z0: 1.68, z1: 1.85, cols: 12 },
    { z0: 1.89, z1: 2.06, cols: 11 },
    { z0: 2.1, z1: 2.27, cols: 7, hasSpace: true },
  ];

  rowDefs.forEach((row, rIdx) => {
    if (row.hasSpace) {
      const specs = [
        [-1.56, -1.18], [-1.14, -0.82], [-0.78, 0.78], [0.82, 1.14], [1.18, 1.56],
      ];
      specs.forEach(([x0, x1]) => {
        keycaps.push({
          x0, x1, z0: row.z0, z1: row.z1,
          yTop: kbSlope((row.z0 + row.z1) * 0.5) - 0.14,
          press: 0,
          targetPress: 0,
          isSpace: x1 - x0 > 1.0,
          row: rIdx,
        });
      });
    } else {
      const span = 3.12;
      const gap = 0.045;
      const keyW = (span - gap * (row.cols - 1)) / row.cols;
      for (let c = 0; c < row.cols; c++) {
        const x0 = -1.56 + c * (keyW + gap);
        keycaps.push({
          x0,
          x1: x0 + keyW,
          z0: row.z0,
          z1: row.z1,
          yTop: kbSlope((row.z0 + row.z1) * 0.5) - 0.14,
          press: 0,
          targetPress: 0,
        });
      }
    }
  });

  // CRT Interactive Terminal State rendered inside the 3D CRT monitor!
  const CRT_DEMOS = [
    { cmd: 'whoami', out: 'lawrence // tvl-css' },
    { cmd: 'open ~/about', out: 'personnel_file ready' },
    { cmd: 'ls skills/', out: 'css  comms  problem-solve' },
    { cmd: 'status --os', out: 'crt-84 :: online' },
    { cmd: 'cat ~/cv', out: 'part-time researcher' },
  ];
  let crtDemoIdx = 0;
  let crtCmdText = 'whoami';
  let crtOutText = 'lawrence // tvl-css';
  let crtTyping = false;
  let crtTypedLen = crtCmdText.length;
  let crtUserBuffer = '';
  let crtFlash = 0;

  function triggerRandomKeypress(count = 2) {
    for (let k = 0; k < count; k++) {
      const kp = keycaps[Math.floor(Math.random() * keycaps.length)];
      kp.targetPress = 1;
    }
  }

  function runCrtDemo(customCmd) {
    if (customCmd) {
      crtCmdText = customCmd;
      crtOutText = customCmd === 'help' ? 'cmds: about, cv, clear' : `exec: ${customCmd}`;
    } else {
      crtDemoIdx = (crtDemoIdx + 1) % CRT_DEMOS.length;
      crtCmdText = CRT_DEMOS[crtDemoIdx].cmd;
      crtOutText = CRT_DEMOS[crtDemoIdx].out;
    }
    crtTypedLen = 0;
    crtTyping = true;
    crtFlash = 1;
    triggerRandomKeypress(3);
  }

  // Typewriter loop for 3D CRT screen
  setInterval(() => {
    if (!crtTyping) return;
    if (crtTypedLen < crtCmdText.length) {
      crtTypedLen++;
      triggerRandomKeypress(1);
    } else {
      crtTyping = false;
    }
  }, 65);

  // Auto-pulse gentle command typing on CRT every 7s if idle
  setInterval(() => {
    if (!crtUserBuffer && !crtTyping) {
      runCrtDemo();
    }
  }, 7000);

  // 3D Orbit & Interaction State
  const DEFAULT_ROT_X = -0.34;
  const DEFAULT_ROT_Y = -0.54;
  let rotX = DEFAULT_ROT_X;
  let rotY = DEFAULT_ROT_Y;
  let targetRotX = DEFAULT_ROT_X;
  let targetRotY = DEFAULT_ROT_Y;
  let tiltX = 0;
  let tiltY = 0;
  let curTiltX = 0;
  let curTiltY = 0;

  let isDragging = false;
  let dragDistance = 0;
  let lastX = 0;
  let lastY = 0;

  pcCanvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragDistance = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    pcCanvas.focus({ preventScroll: true });
    pcCanvas.setPointerCapture(e.pointerId);
  });

  pcCanvas.addEventListener('pointermove', (e) => {
    const rect = pcCanvas.getBoundingClientRect();
    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDistance += Math.hypot(dx, dy);
      targetRotY += dx * 0.009;
      targetRotX = Math.max(-1.05, Math.min(0.45, targetRotX + dy * 0.008));
      lastX = e.clientX;
      lastY = e.clientY;
      if (viewLabel) viewLabel.textContent = 'VIEW: INTERACTIVE ORBIT';
    } else {
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      tiltY = nx * 0.16;
      tiltX = -ny * 0.12;
    }
  });

  function finishPointer() {
    if (isDragging && dragDistance < 6) {
      // Quick click on the retro computer runs a command & depresses keys
      runCrtDemo();
    }
    isDragging = false;
  }

  pcCanvas.addEventListener('pointerup', finishPointer);
  pcCanvas.addEventListener('pointercancel', finishPointer);
  pcCanvas.addEventListener('pointerleave', () => {
    isDragging = false;
    tiltX = 0;
    tiltY = 0;
  });

  // Physical keyboard typing directly onto the 3D CRT screen!
  pcCanvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const cmd = crtUserBuffer.trim().toLowerCase();
      if (cmd === 'about' || cmd === 'cd /about') {
        switchScreen('about');
      } else if (cmd === 'cv' || cmd === 'cd /cv') {
        switchScreen('cv');
      } else if (cmd === 'clear') {
        crtCmdText = '';
        crtOutText = '';
        crtTypedLen = 0;
      } else if (cmd) {
        runCrtDemo(cmd);
      } else {
        runCrtDemo();
      }
      crtUserBuffer = '';
      e.preventDefault();
    } else if (e.key === 'Backspace') {
      crtUserBuffer = crtUserBuffer.slice(0, -1);
      crtCmdText = crtUserBuffer;
      crtTypedLen = crtCmdText.length;
      triggerRandomKeypress(1);
      e.preventDefault();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      if (crtUserBuffer.length < 16) {
        crtUserBuffer += e.key;
        crtCmdText = crtUserBuffer;
        crtTypedLen = crtCmdText.length;
        crtOutText = 'type enter to run';
        crtTyping = false;
        crtFlash = 0.6;
        triggerRandomKeypress(1);
      }
    }
  });

  if (btnRunCmd) {
    btnRunCmd.addEventListener('click', () => runCrtDemo());
  }

  if (btnResetView) {
    btnResetView.addEventListener('click', () => {
      targetRotX = DEFAULT_ROT_X;
      targetRotY = DEFAULT_ROT_Y;
      if (viewLabel) viewLabel.textContent = 'VIEW: ISOMETRIC · DRAG OR CLICK CRT';
    });
  }

  function projectPt(v, ax, ay, scale, cx, cy) {
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);
    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);

    const x1 = v[0] * cosY - v[2] * sinY;
    const z1 = v[0] * sinY + v[2] * cosY;

    const y2 = v[1] * cosX - z1 * sinX;
    const z2 = v[1] * sinX + z1 * cosX;

    const camDist = 9.5;
    const persp = camDist / (camDist - z2);

    return {
      x: cx + x1 * scale * persp,
      y: cy + y2 * scale * persp,
      z: z2,
      persp,
    };
  }

  function renderPc(now) {
    rotX += (targetRotX - rotX) * 0.12;
    rotY += (targetRotY - rotY) * 0.12;
    curTiltX += (tiltX - curTiltX) * 0.08;
    curTiltY += (tiltY - curTiltY) * 0.08;
    crtFlash *= 0.92;

    const ax = rotX + curTiltX;
    const ay = rotY + curTiltY;

    // Gentle idle floating breath when not dragging
    const floatY = prefersReducedMotion ? 0 : Math.sin(now * 0.0014) * 3.5;

    ctx.clearRect(0, 0, pw, ph);

    const cx = pw * 0.5;
    const cy = ph * 0.41 + floatY;
    const scale = Math.min(pw * 0.138, ph * 0.205);

    const drawList = [];

    // 1. Static chassis & keyboard frame edges
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const pA = projectPt(e.a, ax, ay, scale, cx, cy);
      const pB = projectPt(e.b, ax, ay, scale, cx, cy);
      drawList.push({
        x1: pA.x, y1: pA.y,
        x2: pB.x, y2: pB.y,
        z: (pA.z + pB.z) * 0.5,
        tone: e.tone,
        width: e.width,
      });
    }

    // 2. Dynamic 3D Keycaps (animate depression when pressed)
    for (let k = 0; k < keycaps.length; k++) {
      const kp = keycaps[k];
      kp.press += (kp.targetPress - kp.press) * 0.35;
      if (kp.targetPress > 0 && kp.press > 0.78) {
        kp.targetPress = 0;
      }

      const drop = kp.press * 0.065;
      const yB = kp.yTop;
      const yT = kp.yTop - 0.08 + drop;

      const corners = [
        [kp.x0, yT, kp.z0], [kp.x1, yT, kp.z0],
        [kp.x1, yT, kp.z1], [kp.x0, yT, kp.z1],
        [kp.x0, yB, kp.z0], [kp.x1, yB, kp.z0],
        [kp.x1, yB, kp.z1], [kp.x0, yB, kp.z1],
      ];
      const proj = corners.map((c) => projectPt(c, ax, ay, scale, cx, cy));
      const keyTone = kp.press > 0.15 ? 'bright' : 'cyan';
      const keyPairs = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      keyPairs.forEach(([i, j]) => {
        drawList.push({
          x1: proj[i].x, y1: proj[i].y,
          x2: proj[j].x, y2: proj[j].y,
          z: (proj[i].z + proj[j].z) * 0.5,
          tone: keyTone,
          width: kp.press > 0.15 ? 1.35 : 0.9,
        });
      });
    }

    // Painter's depth sort
    drawList.sort((a, b) => a.z - b.z);

    for (let i = 0; i < drawList.length; i++) {
      const seg = drawList[i];
      const depthNorm = Math.max(0, Math.min(1, (seg.z + 2.5) / 5.0));
      if (seg.tone === 'bright') {
        ctx.strokeStyle = 'rgba(195, 255, 255, 0.98)';
      } else if (seg.tone === 'cyan') {
        const a = 0.38 + depthNorm * 0.56;
        ctx.strokeStyle = `rgba(103, 232, 232, ${a.toFixed(3)})`;
      } else {
        const a = 0.22 + depthNorm * 0.44;
        ctx.strokeStyle = `rgba(66, 134, 212, ${a.toFixed(3)})`;
      }
      ctx.lineWidth = seg.width;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
    }

    // 3. Project live 3D CRT terminal content onto the front CRT screen plane
    // Only draw if front face faces viewer (dot product check via projected normal)
    const sTL = projectPt([-0.84, -1.0, 0.88], ax, ay, scale, cx, cy);
    const sTR = projectPt([0.84, -1.0, 0.88], ax, ay, scale, cx, cy);
    const sBL = projectPt([-0.84, -0.22, 0.88], ax, ay, scale, cx, cy);

    const ux = sTR.x - sTL.x;
    const uy = sTR.y - sTL.y;
    const vx = sBL.x - sTL.x;
    const vy = sBL.y - sTL.y;
    // Cross product of screen axes (> 0 when front-facing in screen coords)
    const frontFacing = ux * vy - uy * vx > 0;

    if (frontFacing) {
      const screenW = Math.hypot(ux, uy);
      const screenH = Math.hypot(vx, vy);
      ctx.save();
      // Affine transform mapping normalized [0..1, 0..1] CRT coords into 3D perspective quad
      ctx.transform(ux / 160, uy / 160, vx / 76, vy / 76, sTL.x, sTL.y);

      // Subtle CRT phosphor glow on pulse
      if (crtFlash > 0.04) {
        ctx.fillStyle = `rgba(103, 232, 232, ${(crtFlash * 0.09).toFixed(3)})`;
        ctx.fillRect(0, 0, 160, 76);
      }

      if (screenW > 40 && screenH > 20) {
        const shownCmd = crtCmdText.slice(0, crtTypedLen);
        const blink = Math.floor(now / 500) % 2 === 0;

        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.fillStyle = '#67e8e8';
        ctx.textBaseline = 'top';
        ctx.fillText(`> ${shownCmd}`, 10, 14);

        if (blink) {
          const wCmd = ctx.measureText(`> ${shownCmd}`).width;
          ctx.fillRect(10 + wCmd + 3, 29, 10, 2.5);
        }

        if (!crtTyping && crtOutText) {
          ctx.font = '500 10.5px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(165, 228, 240, 0.85)';
          ctx.fillText(crtOutText, 12, 46);
        }
      }
      ctx.restore();
    }

    if (crtStatus) {
      crtStatus.textContent = crtTyping ? 'CRT-84 · EXECUTING' : 'CRT-84 · INTERACTIVE';
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(renderPc);
    }
  }

  requestAnimationFrame(renderPc);
})();
