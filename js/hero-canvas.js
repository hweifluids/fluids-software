/* ==========================================================================
   Interactive 2D Incompressible Curl-Noise / Vortex-Streamline Hero Canvas
   Renders smooth divergence-free streamlines perturbed by pointer vortices.
   ========================================================================== */
(() => {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  const toggleBtn = document.getElementById('toggleFlowBtn');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let running = !reducedMotion;
  let inView = true;
  let rafId = null;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
  };

  const PALETTE = [
    'rgba(56, 189, 248, 0.58)',  // StreamCenter+ Cyan
    'rgba(45, 212, 191, 0.50)',  // Teal
    'rgba(99, 102, 241, 0.52)',  // CoolLBM Indigo
    'rgba(16, 185, 129, 0.45)',  // LUW Emerald
    'rgba(244, 63, 94, 0.38)',   // CoolBox Crimson highlight
  ];

  let particles = [];
  let time = 0;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(320, Math.floor(rect.width));
    height = Math.max(480, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(260, Math.max(110, Math.floor((width * height) / 6800)));
    particles = Array.from({ length: count }, (_, idx) => createParticle(idx, true));
    ctx.fillStyle = '#05070e';
    ctx.fillRect(0, 0, width, height);
  }

  function createParticle(idx, randomLife = false) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const maxLife = 120 + Math.random() * 190;
    return {
      x,
      y,
      px: x,
      py: y,
      life: randomLife ? Math.random() * maxLife : 0,
      maxLife,
      speed: 0.85 + Math.random() * 1.15,
      size: 0.9 + Math.random() * 1.25,
      color: PALETTE[idx % PALETTE.length],
    };
  }

  // Smooth analytical divergence-free streamfunction psi(x, y, t) -> u = dpsi/dy, v = -dpsi/dx
  function velocityAt(x, y, t) {
    const nx = x / Math.max(width, 1);
    const ny = y / Math.max(height, 1);
    const k1 = 6.28318 * 1.45;
    const k2 = 6.28318 * 2.15;

    // Coupled Taylor-Green + shear wave streamfunction
    const uBase =
      1.15 +
      0.82 * Math.cos(k1 * ny + 0.35 * t) * Math.sin(k1 * nx - 0.22 * t) +
      0.42 * Math.cos(k2 * ny - 0.45 * t + Math.sin(k1 * nx));
    const vBase =
      -0.78 * Math.sin(k1 * ny + 0.35 * t) * Math.cos(k1 * nx - 0.22 * t) +
      0.38 * Math.sin(k2 * nx + 0.30 * t);

    let u = uBase;
    let v = vBase;

    // Interactive Lamb-Oseen pointer vortex perturbation
    if (pointer.active) {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const r2 = dx * dx + dy * dy;
      const core = 24000;
      if (r2 < 260000 && r2 > 1) {
        const weight = Math.exp(-r2 / core);
        const swirl = 3.2 * weight;
        u += (-dy / Math.sqrt(r2)) * swirl + pointer.vx * 0.16 * weight;
        v += (dx / Math.sqrt(r2)) * swirl + pointer.vy * 0.16 * weight;
      }
    }

    return [u, v];
  }

  function step() {
    if (!running || !inView) {
      rafId = null;
      return;
    }

    time += 0.0065;
    // Translucent trail fade creates luminous streamline filaments
    ctx.fillStyle = 'rgba(5, 7, 14, 0.068)';
    ctx.fillRect(0, 0, width, height);

    ctx.lineCap = 'round';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.px = p.x;
      p.py = p.y;

      const [u, v] = velocityAt(p.x, p.y, time);
      p.x += u * p.speed * 1.42;
      p.y += v * p.speed * 1.42;
      p.life += 1;

      const wrapped =
        p.x < -12 || p.x > width + 12 || p.y < -12 || p.y > height + 12 || p.life > p.maxLife;

      if (!wrapped) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else {
        const fresh = createParticle(i, false);
        // Re-seed slightly upstream on left or randomly across domain
        if (Math.random() < 0.35) {
          fresh.x = Math.random() * width * 0.18;
          fresh.px = fresh.x;
        }
        particles[i] = fresh;
      }
    }

    pointer.vx *= 0.88;
    pointer.vy *= 0.88;
    rafId = requestAnimationFrame(step);
  }

  function renderStaticFrame() {
    ctx.fillStyle = '#05070e';
    ctx.fillRect(0, 0, width, height);
    for (let k = 0; k < 28; k++) {
      time += 0.0065;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.px = p.x;
        p.py = p.y;
        const [u, v] = velocityAt(p.x, p.y, time);
        p.x += u * p.speed * 1.42;
        p.y += v * p.speed * 1.42;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
  }

  function updateToggleLabel() {
    if (!toggleBtn) return;
    toggleBtn.textContent = running ? 'Pause Flow Field' : 'Resume Flow Field';
    toggleBtn.setAttribute('aria-pressed', String(!running));
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      running = !running;
      updateToggleLabel();
      if (running && !rafId) {
        rafId = requestAnimationFrame(step);
      }
    });
  }

  const heroSection = canvas.parentElement;
  heroSection.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = e.clientX - rect.left;
    const ny = e.clientY - rect.top;
    pointer.vx = Math.max(-24, Math.min(24, nx - pointer.x));
    pointer.vy = Math.max(-24, Math.min(24, ny - pointer.y));
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
  }, { passive: true });

  heroSection.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries[0].isIntersecting;
      if (inView && running && !rafId) {
        rafId = requestAnimationFrame(step);
      }
    },
    { threshold: 0.05 }
  );
  observer.observe(heroSection);

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      if (!running) renderStaticFrame();
    }, 150);
  });

  resize();
  updateToggleLabel();
  if (running) {
    rafId = requestAnimationFrame(step);
  } else {
    renderStaticFrame();
  }
})();
