(async () => {
  const canvas = document.getElementById('bg-grid-canvas');
  if (!canvas) return;

  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  } catch (err) {
    console.warn('Three.js 3D grid could not be loaded:', err);
    return;
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    200
  );
  // Oblique camera angle so +Z elevation and XY distortion read clearly in 3D
  camera.position.set(0, -10, 21.5);
  camera.lookAt(0, 0.5, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Finer architectural 3D grid (1px hairlines, smaller cells)
  const PLANE_WIDTH = 64;
  const PLANE_HEIGHT = 48;
  const SEG_X = 64;
  const SEG_Y = 48;

  const cols = SEG_X + 1;
  const rows = SEG_Y + 1;
  const vertexCount = cols * rows;

  const positions = new Float32Array(vertexCount * 3);
  const alphas = new Float32Array(vertexCount);
  const baseX = new Float32Array(vertexCount);
  const baseY = new Float32Array(vertexCount);
  const currentX = new Float32Array(vertexCount);
  const currentY = new Float32Array(vertexCount);
  const currentZ = new Float32Array(vertexCount);

  let ptr = 0;
  for (let iy = 0; iy < rows; iy++) {
    const v = iy / SEG_Y - 0.5;
    const y = v * PLANE_HEIGHT;
    for (let ix = 0; ix < cols; ix++) {
      const u = ix / SEG_X - 0.5;
      const x = u * PLANE_WIDTH;

      const idx3 = ptr * 3;
      baseX[ptr] = x;
      baseY[ptr] = y;
      currentX[ptr] = x;
      currentY[ptr] = y;

      positions[idx3] = x;
      positions[idx3 + 1] = y;
      positions[idx3 + 2] = 0;
      alphas[ptr] = 0;

      ptr++;
    }
  }

  // Quad-only segment indices (pure 1px square grid, no diagonal slashes)
  const indices = [];
  for (let iy = 0; iy < rows; iy++) {
    for (let ix = 0; ix < cols; ix++) {
      const a = iy * cols + ix;
      if (ix < SEG_X) {
        indices.push(a, a + 1);
      }
      if (iy < SEG_Y) {
        indices.push(a, a + cols);
      }
    }
  }

  const gridGeometry = new THREE.BufferGeometry();
  const positionAttr = new THREE.BufferAttribute(positions, 3);
  const alphaAttr = new THREE.BufferAttribute(alphas, 1);
  gridGeometry.setAttribute('position', positionAttr);
  gridGeometry.setAttribute('aAlpha', alphaAttr);
  gridGeometry.setIndex(indices);

  // Custom shader for true per-vertex alpha: subtle background layer behind foreground wireframe
  const gridMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#d8a49e') },
    },
    vertexShader: `
      attribute float aAlpha;
      varying float vAlpha;

      void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;

      void main() {
        if (vAlpha <= 0.004) discard;
        gl_FragColor = vec4(uColor, vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const gridMesh = new THREE.LineSegments(gridGeometry, gridMaterial);
  scene.add(gridMesh);

  // Invisible stable reference plane at z=0 for jitter-free raycasting
  const raycastPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  scene.add(raycastPlane);

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(99, 99);
  const targetHit = new THREE.Vector3(0, 0, 0);
  const smoothHit = new THREE.Vector3(0, 0, 0);

  let isHovering = false;
  let hoverStrength = 0;

  const ELEVATION_MAX = 2.9;
  const PROXIMITY_RADIUS = 3.8;
  const TWO_SIGMA_SQ = 2 * PROXIMITY_RADIUS * PROXIMITY_RADIUS;
  const XY_WARP_STRENGTH = 0.42;
  const RIPPLE_AMP = 0.22;
  const MAX_LINE_ALPHA = 0.28;

  function updateRaycastTarget(clientX, clientY) {
    pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(raycastPlane);
    if (hits.length > 0) {
      targetHit.copy(hits[0].point);
      if (!isHovering) {
        smoothHit.copy(targetHit);
      }
      isHovering = true;
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      updateRaycastTarget(e.clientX, e.clientY);
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    isHovering = false;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();
    const targetStrength = isHovering ? 1 : 0;
    hoverStrength += (targetStrength - hoverStrength) * 0.09;
    smoothHit.lerp(targetHit, 0.16);

    const maxElev = prefersReducedMotion ? ELEVATION_MAX * 0.35 : ELEVATION_MAX;
    const warpAmp = prefersReducedMotion ? 0 : XY_WARP_STRENGTH;
    const rippleAmp = prefersReducedMotion ? 0 : RIPPLE_AMP;
    const damp = prefersReducedMotion ? 0.25 : 0.17;

    for (let i = 0; i < vertexCount; i++) {
      const dx = baseX[i] - smoothHit.x;
      const dy = baseY[i] - smoothHit.y;
      const distSq = dx * dx + dy * dy;
      const dist = Math.sqrt(distSq);

      const proximity = Math.exp(-distSq / TWO_SIGMA_SQ);
      const wave = Math.sin(dist * 1.6 - elapsed * 2.2) * rippleAmp * proximity;
      const targetZ = (maxElev * proximity + wave) * hoverStrength;

      // Radial lens warp on X/Y so grid squares stretch and curve around the cursor
      const radialFactor = dist > 0.001
        ? (warpAmp * proximity * (1 - proximity * 0.45) * hoverStrength) / dist
        : 0;
      const targetX = baseX[i] + dx * radialFactor;
      const targetY = baseY[i] + dy * radialFactor;

      currentX[i] += (targetX - currentX[i]) * damp;
      currentY[i] += (targetY - currentY[i]) * damp;
      currentZ[i] += (targetZ - currentZ[i]) * damp;

      positionAttr.setXYZ(i, currentX[i], currentY[i], currentZ[i]);

      // Smooth fade to zero outside the cursor proximity radius
      const alpha = proximity > 0.02
        ? Math.pow(proximity, 1.2) * MAX_LINE_ALPHA * hoverStrength
        : 0;
      alphaAttr.setX(i, alpha);
    }

    positionAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;

    renderer.render(scene, camera);
  }

  animate();
})();
