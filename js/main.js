/* ==========================================================================
   COOL-Series Fluids Software — Interactive Controllers, Benchmarks & UI
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Toast, Clipboard & Constant-Height Helpers
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label || 'Copied to clipboard');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(label || 'Copied to clipboard');
    }
  }

  const heightLockers = [];
  function registerHeightLock(fn) {
    heightLockers.push(fn);
    fn();
  }

  function runAllHeightLocks() {
    heightLockers.forEach((fn) => fn());
  }

  function measureMaxHeight(el, states, renderState, restoreState) {
    if (!el) return;
    el.style.minHeight = '';
    let maxH = 0;
    states.forEach((st) => {
      renderState(st);
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > maxH) maxH = h;
    });
    restoreState();
    if (maxH > 0) el.style.minHeight = `${maxH}px`;
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(runAllHeightLocks, 140);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(runAllHeightLocks);
  }

  /* ------------------------------------------------------------------------
     2. Multi-Page Legacy Hash Redirect, Navbar Dropdown, Scroll-Spy & Drawer
     ------------------------------------------------------------------------ */
  const currentPage = (document.body && document.body.dataset.page) || 'home';
  const legacyHashRedirects = {
    streamcenter: 'streamcenter.html',
    coolbox: 'coolbox.html',
    'cb-benchmarks': 'coolbox.html#cb-benchmarks',
    coolpipe: 'coolpipe.html',
    'cp-benchmarks': 'coolpipe.html#cp-benchmarks',
    coollbm: 'coollbm.html',
    latticeurbanwind: 'latticeurbanwind.html',
  };

  if (currentPage === 'home') {
    const initHash = (window.location.hash || '').replace('#', '').toLowerCase();
    if (legacyHashRedirects[initHash]) {
      window.location.replace(legacyHashRedirects[initHash]);
      return;
    }
  }

  const navbar = document.getElementById('navbar');
  const progressBar = document.getElementById('scrollProgress');
  const navDropdown = document.getElementById('softwareDropdown');
  const navDropdownTrigger = document.getElementById('softwareDropdownTrigger');
  const navDropItems = Array.from(document.querySelectorAll('.nav-drop-item[data-section]'));
  const topNavLinks = Array.from(document.querySelectorAll('.nav-links > a[data-section]'));
  const softwareIds = new Set(['streamcenter', 'coolbox', 'coolpipe', 'coollbm', 'latticeurbanwind']);
  const allTrackedIds = ['streamcenter', 'coolbox', 'coolpipe', 'coollbm', 'latticeurbanwind', 'compare', 'access'];
  const trackedSections = allTrackedIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const lightSections = Array.from(document.querySelectorAll('.chapter-light, .chapter-titanium'));

  function setSoftwareMenu(open) {
    if (!navDropdown || !navDropdownTrigger) return;
    navDropdown.classList.toggle('open', open);
    navDropdownTrigger.setAttribute('aria-expanded', String(open));
  }

  if (navDropdown && navDropdownTrigger) {
    let hoverCloseTimer = null;

    navDropdown.addEventListener('mouseenter', () => {
      clearTimeout(hoverCloseTimer);
      setSoftwareMenu(true);
    });
    navDropdown.addEventListener('mouseleave', () => {
      hoverCloseTimer = setTimeout(() => setSoftwareMenu(false), 160);
    });
    navDropdownTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setSoftwareMenu(!navDropdown.classList.contains('open'));
    });
    navDropItems.forEach((item) => {
      item.addEventListener('click', () => setSoftwareMenu(false));
    });
    document.addEventListener('click', (e) => {
      if (!navDropdown.contains(e.target)) setSoftwareMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setSoftwareMenu(false);
    });
  }

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && docHeight > 0) {
      progressBar.style.width = `${Math.min(100, (scrollTop / docHeight) * 100)}%`;
    }

    if (navbar) {
      const navTopY = scrollTop + 18;
      const navBotY = scrollTop + 62;
      const isOnLight = lightSections.some((sec) => {
        const top = sec.offsetTop;
        const bottom = top + sec.offsetHeight;
        return navTopY >= top && navBotY <= bottom;
      });
      navbar.classList.toggle('on-light', isOnLight);
    }

    if (softwareIds.has(currentPage)) {
      if (navDropdownTrigger) navDropdownTrigger.classList.add('active');
      navDropItems.forEach((a) => a.classList.toggle('active', a.dataset.section === currentPage));
      topNavLinks.forEach((a) => a.classList.remove('active'));
      return;
    }

    const probeY = scrollTop + window.innerHeight * 0.28;
    let activeId = '';
    for (const sec of trackedSections) {
      if (sec.offsetTop <= probeY) activeId = sec.id;
    }

    if (navDropdownTrigger) {
      navDropdownTrigger.classList.toggle('active', softwareIds.has(activeId));
    }
    navDropItems.forEach((a) => a.classList.toggle('active', a.dataset.section === activeId));
    topNavLinks.forEach((a) => a.classList.toggle('active', a.dataset.section === activeId));
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();

  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Scroll-Reveal Choreography & Animated Metric Counters
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  function revealVisibleNow() {
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    revealEls.forEach((el) => {
      if (el.classList.contains('revealed')) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 40 && rect.bottom > -40) {
        el.classList.add('revealed');
      }
    });
  }
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
  );
  revealEls.forEach((el) => revealObserver.observe(el));
  window.addEventListener('scroll', revealVisibleNow, { passive: true });
  window.addEventListener('resize', revealVisibleNow, { passive: true });
  revealVisibleNow();

  const counters = document.querySelectorAll('[data-count]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        counterObserver.unobserve(el);
        const target = parseFloat(el.dataset.count);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        if (reducedMotion || isNaN(target)) {
          el.textContent = `${prefix}${target.toLocaleString('en-US', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })}${suffix}`;
          return;
        }
        const duration = 1150;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          const cur = target * eased;
          el.textContent = `${prefix}${cur.toLocaleString('en-US', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })}${suffix}`;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.35 }
  );
  counters.forEach((el) => counterObserver.observe(el));

  /* ------------------------------------------------------------------------
     4. Visual Abstract Gallery Switchers + Lightbox (Image & Video)
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxVideo = document.getElementById('lightboxVideo');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  function safePlay(vid) {
    if (!vid || reducedMotion) return;
    vid.muted = true;
    const p = vid.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function openLightbox(src, title, caption, isVideo = false, poster = '') {
    if (!lightbox) return;
    if (isVideo && lightboxVideo) {
      if (lightboxImg) {
        lightboxImg.hidden = true;
        lightboxImg.removeAttribute('src');
      }
      lightboxVideo.hidden = false;
      if (poster) lightboxVideo.poster = poster;
      else lightboxVideo.removeAttribute('poster');
      lightboxVideo.src = src;
      lightboxVideo.muted = true;
      lightboxVideo.loop = true;
      lightboxVideo.playsInline = true;
      lightboxVideo.load();
      safePlay(lightboxVideo);
    } else if (lightboxImg) {
      if (lightboxVideo) {
        lightboxVideo.pause();
        lightboxVideo.hidden = true;
        lightboxVideo.removeAttribute('src');
      }
      lightboxImg.hidden = false;
      lightboxImg.src = src;
      lightboxImg.alt = title || '';
    }
    if (lightboxTitle) lightboxTitle.textContent = title || '';
    if (lightboxCaption) lightboxCaption.textContent = caption || '';
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    if (lightboxVideo) {
      lightboxVideo.pause();
      lightboxVideo.hidden = true;
      lightboxVideo.removeAttribute('src');
      lightboxVideo.load();
    }
    document.body.style.overflow = '';
  }

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('open')) closeLightbox();
  });

  const stageVisibility = new WeakMap();
  const mediaObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        if (el.classList.contains('gallery-stage')) {
          stageVisibility.set(el, entry.isIntersecting);
          const slides = el.querySelectorAll('.gallery-slide');
          slides.forEach((s) => {
            const v = s.querySelector('video');
            if (!v) return;
            if (entry.isIntersecting && s.classList.contains('active')) safePlay(v);
            else v.pause();
          });
        } else {
          const v = el.querySelector('video');
          if (!v) return;
          if (entry.isIntersecting) safePlay(v);
          else v.pause();
        }
      });
    },
    { threshold: 0.1 }
  );

  document.querySelectorAll('.gallery-stage').forEach((stage) => {
    const slides = Array.from(stage.querySelectorAll('.gallery-slide'));
    const tabs = Array.from(stage.querySelectorAll('.gallery-tab'));
    const captionBar = stage.querySelector('.gallery-caption-bar');
    const captionEl = stage.querySelector('.gallery-caption-text');
    let currentIdx = 0;
    stageVisibility.set(stage, true);

    function activate(idx) {
      currentIdx = idx;
      const isVisible = stageVisibility.get(stage) !== false;
      slides.forEach((s, i) => {
        const active = i === idx;
        s.classList.toggle('active', active);
        const v = s.querySelector('video');
        if (v) {
          if (active && isVisible) safePlay(v);
          else v.pause();
        }
      });
      tabs.forEach((t, i) => {
        t.classList.toggle('active', i === idx);
        t.setAttribute('aria-selected', String(i === idx));
      });
      if (captionEl && slides[idx]) {
        captionEl.innerHTML = slides[idx].dataset.caption || '';
      }
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activate(idx));
    });

    slides.forEach((slide) => {
      const vid = slide.querySelector('video');
      const img = slide.querySelector('img');
      const cleanCap = (slide.dataset.caption || '').replace(/<[^>]+>/g, '');
      if (vid) {
        vid.addEventListener('click', () => {
          openLightbox(
            vid.currentSrc || vid.getAttribute('src'),
            slide.dataset.title || vid.getAttribute('aria-label') || '',
            cleanCap,
            true,
            vid.getAttribute('poster') || ''
          );
        });
      } else if (img) {
        img.addEventListener('click', () => {
          openLightbox(img.src, slide.dataset.title || img.alt, cleanCap, false);
        });
      }
    });

    if (stage.querySelector('video')) {
      mediaObserver.observe(stage);
    }

    activate(0);
    if (captionBar && captionEl) {
      registerHeightLock(() => {
        const saved = currentIdx;
        measureMaxHeight(
          captionBar,
          slides,
          (s) => {
            captionEl.innerHTML = s.dataset.caption || '';
          },
          () => {
            captionEl.innerHTML = slides[saved]?.dataset.caption || '';
          }
        );
      });
    }
  });

  /* Click-to-zoom lightbox support for standalone side-by-side visual cards */
  document.querySelectorAll('[data-lightbox-card]').forEach((card) => {
    const vid = card.querySelector('video');
    const img = card.querySelector('img');
    if (!vid && !img) return;
    if (vid) mediaObserver.observe(card);
    const trigger = () => {
      if (vid) {
        openLightbox(
          vid.currentSrc || vid.getAttribute('src'),
          card.dataset.title || vid.getAttribute('aria-label') || '',
          card.dataset.caption || '',
          true,
          vid.getAttribute('poster') || ''
        );
      } else if (img) {
        openLightbox(img.src, card.dataset.title || img.alt, card.dataset.caption || '', false);
      }
    };
    card.addEventListener('click', trigger);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger();
      }
    });
  });

  /* ------------------------------------------------------------------------
     5. StreamCenter+ — Interactive 14-Solver Matrix with Seminal References
     ------------------------------------------------------------------------ */
  const SCP_SOLVERS = [
    {
      code: 'SCP-FTLE',
      name: 'Finite-Time Lyapunov Exponent',
      cat: 'lagrangian',
      catLabel: 'Lagrangian LCS',
      structured: 'CPU · GPU · MPI',
      unstructured: 'CPU (Native Cell)',
      schemes: 'Euler / RK2 / RK4 / RK6(7); Trilinear, Hermite, Tricubic, WENO5',
      summary:
        'Fixed-horizon material stretching via Cauchy–Green tensor eigenvalues with device-resident GPU advection.',
      refAuthor: 'Haller 2001',
      refJournal: 'Physica D',
      refUrl: 'https://doi.org/10.1016/S0167-2789(00)00199-8',
    },
    {
      code: 'SCP-FSLE',
      name: 'Finite-Size Lyapunov Exponent',
      cat: 'lagrangian',
      catLabel: 'Lagrangian LCS',
      structured: 'CPU · GPU · MPI',
      unstructured: 'CPU (Native Cell)',
      schemes: '6-axial & 26-neighbor stencils with active-set compaction',
      summary:
        'First-passage separation-rate analysis across prescribed physical scales with sub-step event interpolation.',
      refAuthor: 'Aurell et al. 1997',
      refJournal: 'Journal of Physics A',
      refUrl: 'https://doi.org/10.1088/0305-4470/30/1/001',
    },
    {
      code: 'SCP-TDSPOD',
      name: 'Time-Domain Spectral POD',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU · GPU',
      schemes: 'Diagonal correlation filtering bridging POD and DFT',
      summary:
        'Extracts temporally coherent mode pairs and shedding frequencies via filtered snapshot correlations.',
      refAuthor: 'Sieber et al. 2016',
      refJournal: 'Journal of Fluid Mechanics',
      refUrl: 'https://doi.org/10.1017/jfm.2016.103',
    },
    {
      code: 'SCP-FDSPOD',
      name: 'Frequency-Domain Spectral POD',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'Welch blocks, DPSS multitaper & adaptive sine estimators',
      summary:
        'Diagonalizes the cross-spectral density tensor at each frequency for space–time optimal coherent modes.',
      refAuthor: 'Towne et al. 2018',
      refJournal: 'Journal of Fluid Mechanics',
      refUrl: 'https://doi.org/10.1017/jfm.2018.283',
    },
    {
      code: 'SCP-DMD',
      name: 'Dynamic Mode Decomposition',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'Weighted POD-projected linear operator & optimal amplitudes',
      summary:
        'Extracts discrete Koopman eigenvalues, growth/decay rates, and oscillatory spatial flow modes.',
      refAuthor: 'Schmid 2010',
      refJournal: 'Journal of Fluid Mechanics',
      refUrl: 'https://doi.org/10.1017/S0022112010001217',
    },
    {
      code: 'SCP-DFT',
      name: 'Discrete Fourier Decomposition',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'Unitary FFT modes ranked by weighted spectral energy',
      summary:
        'Direct spectral decomposition for tonal harmonics, phase-locked structures, and narrowband shedding.',
      refAuthor: 'Cooley & Tukey 1965',
      refJournal: 'Mathematics of Computation',
      refUrl: 'https://doi.org/10.1090/S0025-5718-1965-0178586-1',
    },
    {
      code: 'SCP-MPOD',
      name: 'Multiscale POD',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'Band-limited correlation splitting with orthogonal QR fusion',
      summary:
        'Separates overlapping slow wake drift and fast vortex shedding into orthogonal frequency bands.',
      refAuthor: 'Mendez et al. 2019',
      refJournal: 'Journal of Fluid Mechanics',
      refUrl: 'https://doi.org/10.1017/jfm.2019.212',
    },
    {
      code: 'SCP-KPOD',
      name: 'Kernel POD (Nonlinear Manifold)',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'Weighted RBF kernel embedding with physical projection',
      summary:
        'Captures nonlinear state manifolds while projecting learned modes back to physical velocity space.',
      refAuthor: 'Schölkopf et al. 1998',
      refJournal: 'Neural Computation',
      refUrl: 'https://doi.org/10.1162/089976698300017467',
    },
    {
      code: 'SCP-WaveletPOD',
      name: 'Wavelet-Adaptive POD',
      cat: 'modal',
      catLabel: 'Modal & ROM',
      structured: 'CPU · GPU',
      unstructured: 'CPU (Graph Hierarchy)',
      schemes: 'Multilevel biorthogonal wavelet compression with L2 bounds',
      summary:
        'Spatially compressed double-precision POD with guaranteed global reconstruction accuracy.',
      refAuthor: 'Krah et al. 2022',
      refJournal: 'Advances in Computational Mathematics',
      refUrl: 'https://doi.org/10.1007/s10444-021-09922-2',
    },
    {
      code: 'SCP-TOD',
      name: 'Triadic Orthogonal Decomposition',
      cat: 'nonlinear',
      catLabel: 'Nonlinear & Budget',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'Navier–Stokes convective triadic covariance (fn = fk + fl)',
      summary:
        'Quantifies nonlinear triadic energy transfer across donor, catalyst, and recipient frequencies.',
      refAuthor: 'Yeung et al. 2026',
      refJournal: 'Journal of Fluid Mechanics',
      refUrl: 'https://doi.org/10.1017/jfm.2026.11183',
    },
    {
      code: 'SCP-MD',
      name: 'Momentum Decomposition',
      cat: 'nonlinear',
      catLabel: 'Nonlinear & Budget',
      structured: 'CPU · GPU',
      unstructured: 'CPU',
      schemes: 'RANS mean pressure-gradient budget & path integration',
      summary:
        'Separates mean pressure gradients into advection, Reynolds stress transport, and viscous diffusion.',
      refAuthor: 'Zhu et al. 2026',
      refJournal: 'Physical Review Fluids',
      refUrl: 'https://doi.org/10.1103/bbyr-wqyv',
    },
    {
      code: 'SCP-VORT',
      name: 'Eulerian Vortex Identification',
      cat: 'vortex',
      catLabel: 'Vortex & AI',
      structured: 'CPU (Vectorized)',
      unstructured: 'CPU',
      schemes: '16 criteria: Q, Δ, λ2, λci, Ω, Objective Ω, Helicity & IVD',
      summary:
        'Computes 16 velocity-gradient vortex and rotational criteria in a single shared-gradient pass.',
      refAuthor: 'Jeong & Hussain 1995',
      refJournal: 'Journal of Fluid Mechanics',
      refUrl: 'https://doi.org/10.1017/S0022112095000462',
    },
    {
      code: 'SCP-Liutex',
      name: 'Liutex Rigid-Body Rotation',
      cat: 'vortex',
      catLabel: 'Vortex & AI',
      structured: 'CPU',
      unstructured: 'CPU',
      schemes: 'Shear-free rotation vector, modified ΩR & objective criteria',
      summary:
        'Isolates local rigid-body rotation free of shear contamination, yielding vortex axis and swirl strength.',
      refAuthor: 'Liu et al. 2018',
      refJournal: 'Physics of Fluids',
      refUrl: 'https://doi.org/10.1063/1.5023001',
    },
    {
      code: 'SCP-LWHA',
      name: 'Learnable Weighted Hybrid Autoencoder',
      cat: 'vortex',
      catLabel: 'Vortex & AI',
      structured: 'GPU + cuDNN',
      unstructured: '—',
      schemes: 'POD backbone + 3D neural residual + latent Koopman forecast',
      summary:
        'Hybrid physics-neural ROM uniting interpretable POD modes with nonlinear GPU residual learning.',
      refAuthor: 'Somasekharan & Pan 2025',
      refJournal: 'Proc. R. Soc. A',
      refUrl: 'https://doi.org/10.1098/rspa.2025.0159',
    },
  ];

  const scpGridWrap = document.getElementById('scpSolverGridWrap');
  const scpGrid = document.getElementById('scpSolverGrid');
  const scpDetail = document.getElementById('scpSolverDetail');
  const scpFilters = document.querySelectorAll('#scpSolverFilters .seg-btn');
  let selectedSolverCat = 'all';
  let selectedSolverCode = 'SCP-FTLE';
  let scpWrapTimer = null;

  function renderScpDetail(solver) {
    if (!scpDetail || !solver) return;
    scpDetail.innerHTML = `
      <div>
        <div class="chapter-kicker" style="color: var(--scp-secondary); margin-bottom: 6px;">${solver.code} · ${solver.catLabel}</div>
        <h4>${solver.name}</h4>
        <p>${solver.summary}</p>
      </div>
      <div class="solver-detail-meta">
        <div class="detail-kv"><span>Structured Backend</span><strong>${solver.structured}</strong></div>
        <div class="detail-kv"><span>Unstructured Backend</span><strong>${solver.unstructured}</strong></div>
        <div class="detail-kv"><span>Numerical Method</span><strong>${solver.schemes}</strong></div>
        <div class="detail-kv"><span>Seminal Reference</span><strong><a class="ref-link" href="${solver.refUrl}" target="_blank" rel="noopener noreferrer">${solver.refAuthor}, <em>${solver.refJournal}</em> ↗</a></strong></div>
      </div>
    `;
  }

  function renderScpSolvers(cat = 'all', animate = false) {
    if (!scpGrid) return;
    const prevH = animate && scpGridWrap ? Math.round(scpGridWrap.getBoundingClientRect().height) : 0;

    selectedSolverCat = cat;
    const items = cat === 'all' ? SCP_SOLVERS : SCP_SOLVERS.filter((s) => s.cat === cat);
    if (!items.some((s) => s.code === selectedSolverCode)) {
      selectedSolverCode = items[0]?.code || 'SCP-FTLE';
    }

    if (animate && scpGridWrap && prevH > 0) {
      clearTimeout(scpWrapTimer);
      scpGridWrap.style.height = `${prevH}px`;
    }

    scpGrid.innerHTML = items
      .map(
        (s, idx) => `
        <button type="button" class="solver-tile ${s.code === selectedSolverCode ? 'selected' : ''}${animate ? ' tile-enter' : ''}"${animate ? ` style="animation-delay:${Math.min(idx * 18, 160)}ms;"` : ''} data-code="${s.code}">
          <span class="s-cat">${s.catLabel}</span>
          <span class="s-code">${s.code}</span>
          <div class="s-badges">
            ${s.structured.includes('GPU') ? '<span class="mini-badge cuda">GPU</span>' : '<span class="mini-badge">CPU</span>'}
            ${s.unstructured !== '—' ? '<span class="mini-badge">Unstruct</span>' : '<span class="mini-badge">Struct</span>'}
          </div>
        </button>`
      )
      .join('');

    scpGrid.querySelectorAll('.solver-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSolverCode = btn.dataset.code;
        scpGrid.querySelectorAll('.solver-tile').forEach((b) =>
          b.classList.toggle('selected', b.dataset.code === selectedSolverCode)
        );
        renderScpDetail(SCP_SOLVERS.find((x) => x.code === selectedSolverCode));
      });
    });
    renderScpDetail(SCP_SOLVERS.find((x) => x.code === selectedSolverCode));

    if (animate && scpGridWrap && prevH > 0) {
      const targetH = Math.ceil(scpGrid.offsetHeight);
      void scpGridWrap.offsetHeight;
      scpGridWrap.style.height = `${targetH}px`;
      scpWrapTimer = setTimeout(() => {
        scpGridWrap.style.height = 'auto';
      }, 380);
    } else if (scpGridWrap) {
      scpGridWrap.style.height = 'auto';
    }
  }

  if (scpGrid) {
    scpFilters.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.cat === selectedSolverCat) return;
        scpFilters.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderScpSolvers(btn.dataset.cat, true);
      });
    });
    renderScpSolvers('all', false);

    registerHeightLock(() => {
      if (scpGridWrap) scpGridWrap.style.height = 'auto';
      measureMaxHeight(
        scpDetail,
        SCP_SOLVERS,
        (s) => renderScpDetail(s),
        () => renderScpDetail(SCP_SOLVERS.find((x) => x.code === selectedSolverCode) || SCP_SOLVERS[0])
      );
    });
  }

  /* ------------------------------------------------------------------------
     6. Animated Bar Chart Renderer (Synchronous Reflow + Smooth Auto-Height)
     ------------------------------------------------------------------------ */
  function renderBarChart(container, rows, footnoteEl, footnoteText, immediate = false) {
    if (!container) return;
    let prevH = 0;
    if (!immediate) {
      clearTimeout(container._heightTimer);
      prevH = Math.round(container.getBoundingClientRect().height);
    }

    container.innerHTML = rows
      .map(
        (r) => `
      <div class="bar-row">
        <div class="bar-label" title="${r.plainLabel || r.label}">${r.label}</div>
        <div class="bar-track">
          <div class="bar-fill ${r.muted ? 'muted' : ''}"
               style="${r.gradient ? `background:${r.gradient};` : ''}${immediate ? `width:${Math.max(4, Math.min(100, r.pct))}%;` : ''}"
               data-target-w="${Math.max(4, Math.min(100, r.pct))}%">
            ${r.inside || ''}
          </div>
        </div>
        <div class="bar-value" style="${r.valColor ? `color:${r.valColor};` : ''}">${r.valueText}</div>
      </div>`
      )
      .join('');

    if (footnoteEl) footnoteEl.textContent = footnoteText || '';

    if (!immediate) {
      const prevTransition = container.style.transition;
      container.style.transition = 'none';
      container.style.height = 'auto';
      const targetH = Math.ceil(container.getBoundingClientRect().height);
      if (prevH > 0 && targetH > 0 && prevH !== targetH) {
        container.style.height = `${prevH}px`;
        void container.offsetWidth;
        container.style.transition = prevTransition;
        container.style.height = `${targetH}px`;
        container._heightTimer = setTimeout(() => {
          container.style.height = 'auto';
        }, 360);
      } else {
        container.style.transition = prevTransition;
        container.style.height = 'auto';
        void container.offsetWidth;
      }
      container.querySelectorAll('.bar-fill').forEach((bar) => {
        bar.style.width = bar.dataset.targetW;
      });
    } else {
      container.style.height = 'auto';
    }
  }

  function wireBenchChart(tabsSelector, chartEl, footnoteEl, configMap, defaultKey) {
    if (!chartEl) return;
    let activeKey = defaultKey;
    const tabs = document.querySelectorAll(tabsSelector);
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mode === activeKey) return;
        tabs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeKey = btn.dataset.mode;
        const cfg = configMap[activeKey];
        renderBarChart(chartEl, cfg.rows, footnoteEl, cfg.footnote, false);
      });
    });

    renderBarChart(chartEl, configMap[activeKey].rows, footnoteEl, configMap[activeKey].footnote, true);
  }

  /* ------------------------------------------------------------------------
     7. StreamCenter+ Benchmarks
     ------------------------------------------------------------------------ */
  const SCP_BENCH = {
    gpu3d: {
      footnote:
        '3D 256³ seed grid (FP64) on 4× NVIDIA GH200 96 GB GPUs. Displayed by relative throughput (higher is faster).',
      rows: [
        {
          label: 'StreamCenter+ (Euler)',
          pct: 100,
          valueText: '2.60 ms',
          inside: '44.5×',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #2dd4bf)',
          valColor: '#5eead4',
        },
        {
          label: 'StreamCenter+ (RK4)',
          pct: 64,
          valueText: '7.23 ms',
          inside: '16.0×',
          gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: 'StreamCenter+ FSLE (RK4)',
          pct: 36,
          valueText: '25.81 ms',
          gradient: 'linear-gradient(90deg, #0d9488, #2dd4bf)',
          valColor: '#99f6e4',
        },
        {
          label: 'Aquila-LCS (GPU)',
          pct: 18,
          valueText: '116.00 ms',
          muted: true,
        },
        {
          label: 'UVaFlow + UVaFTLE',
          pct: 4,
          valueText: '605.5 s',
          muted: true,
        },
      ],
    },
    cpu3d: {
      footnote:
        '3D 256³ seed grid on 16 AMD EPYC 9755 CPU cores (FP64). StreamCenter+ RK4 is 16× faster than NumbaCS and 30.5× faster than TBarrier.',
      rows: [
        {
          label: 'StreamCenter+ (Euler)',
          pct: 100,
          valueText: '0.89 s',
          inside: '67× VisIt',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #2dd4bf)',
          valColor: '#5eead4',
        },
        {
          label: 'StreamCenter+ (RK4)',
          pct: 68,
          valueText: '2.87 s',
          inside: '30.5×',
          gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: 'Aquila-LCS (CPU)',
          pct: 20,
          valueText: '30.86 s',
          muted: true,
        },
        {
          label: 'NumbaCS (DOP853)',
          pct: 15,
          valueText: '46.05 s',
          muted: true,
        },
        {
          label: 'VisIt (Euler)',
          pct: 12,
          valueText: '59.55 s',
          muted: true,
        },
        {
          label: 'TBarrier (RK4)',
          pct: 9,
          valueText: '87.50 s',
          muted: true,
        },
      ],
    },
    scaling: {
      footnote:
        'Billion-seed HPC strong scaling (NVIDIA GH200 96 GB cluster): 32-GPU efficiency reaches 86.3% for FTLE and 95.2% for FSLE.',
      rows: [
        {
          label: '1 GPU (FTLE)',
          pct: 12,
          valueText: '0.824 s',
          inside: '1.0×',
          gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
        },
        {
          label: '4 GPUs (FTLE)',
          pct: 28,
          valueText: '0.213 s',
          inside: '3.86×',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
        },
        {
          label: '8 GPUs (FTLE)',
          pct: 48,
          valueText: '0.105 s',
          inside: '7.83×',
          gradient: 'linear-gradient(90deg, #0284c7, #2dd4bf)',
        },
        {
          label: '16 GPUs (FTLE)',
          pct: 74,
          valueText: '0.053 s',
          inside: '15.5×',
          gradient: 'linear-gradient(90deg, #0d9488, #2dd4bf)',
        },
        {
          label: '32 GPUs (FTLE)',
          pct: 92,
          valueText: '0.030 s',
          inside: '86.3% eff',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #2dd4bf)',
          valColor: '#5eead4',
        },
        {
          label: '32 GPUs (FSLE)',
          pct: 100,
          valueText: '0.090 s',
          inside: '95.2% eff',
          gradient: 'linear-gradient(90deg, #059669, #2dd4bf)',
          valColor: '#5eead4',
        },
      ],
    },
  };

  wireBenchChart(
    '#scpBenchTabs .seg-btn',
    document.getElementById('scpBenchChart'),
    document.getElementById('scpBenchFootnote'),
    SCP_BENCH,
    'gpu3d'
  );

  /* ------------------------------------------------------------------------
     8. CoolBox — Interactive 8-Spectral-Family 3D Domain Explorer
     ------------------------------------------------------------------------ */
  const CB_FAMILIES = {
    FCF: {
      badge: '2 Periodic (F) · 1 Wall-Bounded (C)',
      title: 'Fourier-Chebyshev-Fourier Channel-Family Flows',
      axes: { x: 'F', y: 'C', z: 'F' },
      method: 'Orr–Sommerfeld / Squire velocity–vorticity formulation — pressure-free advancement',
      accel: 'GPU-resident multi-GPU wavenumber partitioning with high-Wi log-conformation stability',
      integrators: 'CNAB2, ARK3, SBDF2, SBDF3, IFRK4, ETDRK4 + dynamic CFL timestepping',
      rheology: 'Newtonian, Carreau, Herschel–Bulkley, Oldroyd-B, LPTT, EPTT & FENE-P',
      desc: 'Unified channel, Couette, and oscillatory Stokes-layer engine with arbitrary wall orientation, frame rotation, and adaptive grids.',
    },
    FFF: {
      badge: '3 Periodic (F) · Triply Periodic Box',
      title: 'Homogeneous & Periodic Viscoelastic Turbulence (FFF)',
      axes: { x: 'F', y: 'F', z: 'F' },
      method: '3D Fourier velocity–vorticity with rotational Lamb-vector convection & 3/2 dealiasing',
      accel: 'Distributed multi-GPU cuFFTMp + NVSHMEM (3.50× 4-GPU speedup on 400³ grid)',
      integrators: 'CNAB2, ARK3 + dynamic CFL stepping & adaptive spectral grids',
      rheology: 'Newtonian, Carreau, Herschel–Bulkley, Oldroyd-B, LPTT & EPTT',
      desc: 'Auto-selects local cuFFT or distributed multi-GPU transforms while preserving machine-precision incompressibility.',
    },
    FCC: {
      badge: '1 Periodic (F) · 2 Wall-Bounded (C)',
      title: 'Rectangular Ducts & Periodic Cavities (FCC / CFC / CCF)',
      axes: { x: 'F', y: 'C', z: 'C' },
      method: 'Velocity–vorticity Chebyshev–Lobatto collocation or strong velocity–pressure solver',
      accel: 'Optional NVIDIA cuDSS direct sparse solver (1.48× faster single-GPU duct solves)',
      integrators: 'CNAB2, SBDF3, ARK3 + fixed and dynamic CFL timestepping',
      rheology: 'Newtonian, Carreau, Herschel–Bulkley, Oldroyd-B, LPTT & EPTT',
      desc: 'Resolves secondary corner vortices in rectangular ducts and 3D spanwise transition in non-Newtonian cavities.',
    },
    CCC: {
      badge: '0 Periodic · 3 Wall-Bounded (C)',
      title: 'Fully Confined 3D Rectangular Enclosures (CCC)',
      axes: { x: 'C', y: 'C', z: 'C' },
      method: '3D Chebyshev–Lobatto strong collocation with moving-wall & free-slip boundaries',
      accel: 'CPU & multi-GPU ordered tensor contractions with mid-run adaptive grids',
      integrators: 'CNAB2, ARK3 + continuous and binary dynamic CFL stepping',
      rheology: 'Newtonian, Carreau, Herschel–Bulkley, Oldroyd-B, LPTT & EPTT',
      desc: 'High-order spectral accuracy inside fully enclosed 3D boxes with analytical wall motion and body-force fields.',
    },
  };

  function buildDomainSvg(axes) {
    const cF = '#38bdf8';
    const cC = '#fb7185';
    const fillF = 'rgba(56, 189, 248, 0.16)';
    const fillC = 'rgba(244, 63, 94, 0.24)';

    const topColor = axes.y === 'C' ? cC : cF;
    const topFill = axes.y === 'C' ? fillC : fillF;
    const leftColor = axes.x === 'C' ? cC : cF;
    const leftFill = axes.x === 'C' ? fillC : fillF;
    const rightColor = axes.z === 'C' ? cC : cF;
    const rightFill = axes.z === 'C' ? fillC : fillF;

    return `
      <svg viewBox="0 0 320 235" width="300" height="220" aria-label="3D spectral domain boundary diagram">
        <polygon points="160,34 256,78 160,122 64,78" fill="${topFill}" stroke="${topColor}" stroke-width="2.2" ${axes.y === 'F' ? 'stroke-dasharray="6 4"' : ''}/>
        <polygon points="64,78 160,122 160,206 64,162" fill="${leftFill}" stroke="${leftColor}" stroke-width="2.2" ${axes.x === 'F' ? 'stroke-dasharray="6 4"' : ''}/>
        <polygon points="256,78 160,122 160,206 256,162" fill="${rightFill}" stroke="${rightColor}" stroke-width="2.2" ${axes.z === 'F' ? 'stroke-dasharray="6 4"' : ''}/>
        ${
          axes.y === 'C'
            ? `<line x1="76" y1="89" x2="152" y2="124" stroke="#fda4af" stroke-opacity="0.55" stroke-width="1"/>
               <line x1="76" y1="158" x2="152" y2="193" stroke="#fda4af" stroke-opacity="0.55" stroke-width="1"/>`
            : ''
        }
        <text x="160" y="82" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">Y: ${axes.y === 'C' ? 'Chebyshev Wall' : 'Fourier Periodic'}</text>
        <text x="112" y="147" text-anchor="middle" fill="#e2e8f0" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">X: ${axes.x}</text>
        <text x="208" y="147" text-anchor="middle" fill="#e2e8f0" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">Z: ${axes.z}</text>
        <g transform="translate(22, 186)" font-family="JetBrains Mono, monospace" font-size="11" fill="#94a3b8">
          <line x1="0" y1="22" x2="0" y2="0" stroke="${topColor}" stroke-width="1.8"/>
          <text x="-4" y="-5" fill="${topColor}">y</text>
          <line x1="0" y1="22" x2="-16" y2="31" stroke="${leftColor}" stroke-width="1.8"/>
          <text x="-22" y="38" fill="${leftColor}">x</text>
          <line x1="0" y1="22" x2="18" y2="31" stroke="${rightColor}" stroke-width="1.8"/>
          <text x="21" y="38" fill="${rightColor}">z</text>
        </g>
      </svg>
    `;
  }

  const cbFamilyTabs = document.querySelectorAll('#cbFamilyTabs .seg-btn');
  const cbDomainSvg = document.getElementById('cbDomainSvg');
  const cbFamilyInfo = document.getElementById('cbFamilyInfo');
  let activeCbFamily = 'FCF';

  function selectCbFamily(key) {
    const f = CB_FAMILIES[key];
    if (!f) return;
    activeCbFamily = key;
    if (cbDomainSvg) cbDomainSvg.innerHTML = buildDomainSvg(f.axes);
    if (cbFamilyInfo) {
      cbFamilyInfo.innerHTML = `
        <div class="bento-eyebrow" style="color: var(--cb-secondary);">${f.badge}</div>
        <h3 style="margin:0 0 10px; font-family:var(--font-display); font-size:1.36rem; letter-spacing:-0.02em;">${f.title}</h3>
        <p style="margin:0 0 14px; color:var(--text-dark-muted); font-size:0.91rem;">${f.desc}</p>
        <ul class="feature-checklist" style="margin-top:0;">
          <li><span class="check-dot" style="background:rgba(225,29,72,0.12);color:#e11d48;">1</span><span><strong>Discretization:</strong> ${f.method}</span></li>
          <li><span class="check-dot" style="background:rgba(37,99,235,0.12);color:#2563eb;">2</span><span><strong>GPU Acceleration:</strong> ${f.accel}</span></li>
          <li><span class="check-dot" style="background:rgba(225,29,72,0.12);color:#e11d48;">3</span><span><strong>Time Integration:</strong> ${f.integrators}</span></li>
          <li><span class="check-dot" style="background:rgba(37,99,235,0.12);color:#2563eb;">4</span><span><strong>Constitutive Laws:</strong> ${f.rheology}</span></li>
        </ul>
      `;
    }
  }

  if (cbDomainSvg || cbFamilyInfo) {
    cbFamilyTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        cbFamilyTabs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectCbFamily(btn.dataset.family);
      });
    });
    selectCbFamily('FCF');

    registerHeightLock(() => {
      const saved = activeCbFamily;
      measureMaxHeight(
        cbFamilyInfo,
        Object.keys(CB_FAMILIES),
        (k) => selectCbFamily(k),
        () => selectCbFamily(saved)
      );
    });
  }

  /* ------------------------------------------------------------------------
     9. CoolBox Benchmarks (NVIDIA GH200 96 GB)
     ------------------------------------------------------------------------ */
  const CB_BENCH = {
    sota: {
      footnote:
        'Steady step rate on a 256³ FP64 grid (Arrhenius HPC, NVIDIA GH200 96 GB). CoolBox leads peer spectral solvers by 12.3×–347×.',
      rows: [
        {
          label: 'CoolBox (4× GH200)',
          pct: 100,
          valueText: '350.78 step/s',
          inside: '14.8×',
          gradient: 'linear-gradient(90deg, #be123c, #e11d48, #f43f5e)',
          valColor: '#be123c',
        },
        {
          label: 'CoolBox (2× GH200)',
          pct: 91,
          valueText: '319.34 step/s',
          inside: '17.2×',
          gradient: 'linear-gradient(90deg, #e11d48, #fb7185)',
          valColor: '#e11d48',
        },
        {
          label: 'CoolBox (1× GH200)',
          pct: 76,
          valueText: '267.52 step/s',
          inside: '12.3×',
          gradient: 'linear-gradient(90deg, #2563eb, #3b82f6)',
          valColor: '#1d4ed8',
        },
        {
          label: 'PyTurbulence (4 GPUs)',
          pct: 9,
          valueText: '26.69 step/s',
          muted: true,
        },
        {
          label: 'FLOW36 (4 GPUs)',
          pct: 8,
          valueText: '23.66 step/s',
          muted: true,
        },
        {
          label: 'GHOST (4 GPUs)',
          pct: 4,
          valueText: '2.34 step/s',
          muted: true,
        },
      ],
    },
    grid: {
      footnote:
        'CoolBox grid-scaling throughput on NVIDIA GH200 96 GB from 128³ to 512³. At 192×134×416, DNS exceeds 1,000,000 steps per GPU-hour.',
      rows: [
        {
          label: '128³ · FP32 (1 GPU)',
          pct: 100,
          valueText: '2,412.7 step/s',
          inside: 'FP32 Peak',
          gradient: 'linear-gradient(90deg, #be123c, #e11d48)',
          valColor: '#be123c',
        },
        {
          label: '128³ · FP64 (1 GPU)',
          pct: 75,
          valueText: '1,804.0 step/s',
          gradient: 'linear-gradient(90deg, #1d4ed8, #2563eb)',
          valColor: '#1d4ed8',
        },
        {
          label: '256³ · FP32 (4 GPUs)',
          pct: 46,
          valueText: '533.8 step/s',
          gradient: 'linear-gradient(90deg, #e11d48, #fb7185)',
        },
        {
          label: '256³ · FP64 (4 GPUs)',
          pct: 36,
          valueText: '350.8 step/s',
          gradient: 'linear-gradient(90deg, #2563eb, #60a5fa)',
        },
        {
          label: '512³ · FP32 (4 GPUs)',
          pct: 20,
          valueText: '75.0 step/s',
          gradient: 'linear-gradient(90deg, #9f1239, #e11d48)',
        },
        {
          label: '512³ · FP64 (4 GPUs)',
          pct: 14,
          valueText: '42.0 step/s',
          gradient: 'linear-gradient(90deg, #1e40af, #3b82f6)',
        },
      ],
    },
    solvers: {
      footnote:
        'Multi-GPU cuFFTMp + NVSHMEM (Arrhenius GH200 96 GB, FP64) scales up to 3.50× on 4 GPUs; cuDSS accelerates direct duct solves by 1.48×.',
      rows: [
        {
          label: 'FFF 257³ cuFFTMp (4 GPU)',
          pct: 100,
          valueText: '5.82 ms/step',
          inside: '3.50×',
          gradient: 'linear-gradient(90deg, #be123c, #e11d48)',
          valColor: '#be123c',
        },
        {
          label: 'Couette 192×288×512 (2G)',
          pct: 96,
          valueText: '49.71 ms/step',
          inside: '3.42×',
          gradient: 'linear-gradient(90deg, #059669, #10b981)',
          valColor: '#047857',
        },
        {
          label: 'FFF 127³ Herschel–Bulkley',
          pct: 77,
          valueText: '1.17 ms/step',
          inside: '2.71×',
          gradient: 'linear-gradient(90deg, #2563eb, #3b82f6)',
          valColor: '#1d4ed8',
        },
        {
          label: 'FFF 127³ Carreau (4 GPU)',
          pct: 76,
          valueText: '1.18 ms/step',
          inside: '2.67×',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
        },
        {
          label: 'Duct FCC cuDSS (1 GPU)',
          pct: 48,
          valueText: '9.77 ms/step',
          inside: '1.48×',
          gradient: 'linear-gradient(90deg, #7c3aed, #6366f1)',
        },
      ],
    },
  };

  wireBenchChart(
    '#cbBenchTabs .seg-btn',
    document.getElementById('cbBenchChart'),
    document.getElementById('cbBenchFootnote'),
    CB_BENCH,
    'sota'
  );

  /* ------------------------------------------------------------------------
     9B. CoolPipe — Cylindrical Regime Explorer & GH200 Benchmarks
     ------------------------------------------------------------------------ */
  const CP_REGIMES = {
    poiseuille: {
      badge: 'Constant Mass Flux · Constant Pressure Gradient',
      title: 'Turbulent Hagen–Poiseuille Pipe DNS',
      mode: 'poiseuille',
      basis: 'Fourier–Galerkin (z, θ) with 3/2 dealiasing + pole-regular Gauss–Radau Chebyshev in s = (r/R)²',
      physics: 'Real helical constrained Stokes eigenbasis — exact 10⁻¹⁴ divergence-free flow & zero 1/r singularity',
      integrators: 'CNAB2, ARK3, SBDF2, SBDF3, IFRK4, ETDRK4 + dynamic CFL stepping & adaptive grids',
      rheology: 'Newtonian, Carreau, Herschel–Bulkley, Power-Law, Oldroyd-B, LPTT, EPTT & FENE-P',
      desc: 'Resolves transitional puffs, slugs, and fully turbulent circular pipe flow with <1.0% full-profile L₂ match to published DNS benchmarks.',
    },
    mdr: {
      badge: 'High-Wi Viscoelastic · Zero-Diffusion TVD',
      title: 'Viscoelastic Drag Reduction & Virk MDR',
      mode: 'mdr',
      basis: 'Spin-weighted tensor harmonics + exact SO(2) azimuthal parallel transport across r = 0',
      physics: 'Exact M-matrix SPD cylindrical diffusion & zero-artificial-diffusion TVD conformation transport',
      integrators: 'Solenoidal-projected elastic wave CFL bounds (8.6× larger stable adaptive timesteps)',
      rheology: 'Oldroyd-B, LPTT, EPTT & FENE-P spanning IDR, HDR, active–hibernating cycles, and Virk MDR',
      desc: 'Directly attains Virk’s Maximum Drag Reduction asymptote (69.7% DR) with razor-sharp inclined near-wall polymer stretching sheets.',
    },
    rotating: {
      badge: 'Axial Frame Rotation · Coriolis Swirl',
      title: 'Axially Rotating Circular Pipe Turbulence',
      mode: 'rotating',
      basis: 'Pole-regular cylindrical spectral operators with exact radial-azimuthal Coriolis coupling',
      physics: 'Captures solid-body rotation drag suppression, helical swirl modes & destabilized shear layers',
      integrators: 'All 6 IMEX/ETD integrators with full FP64 CPU and multi-GPU execution',
      rheology: 'Newtonian, generalized-Newtonian, and viscoelastic rotating pipe turbulence',
      desc: 'Investigates swirling flow relaminarization, secondary centrifugal instabilities, and turbulent momentum transfer in rotating pipes.',
    },
    pulsatile: {
      badge: 'Oscillatory Driving · Unsteady Stokes Layers',
      title: 'Pulsatile Womersley & Cylindrical Stokes Flows',
      mode: 'pulsatile',
      basis: 'Right Gauss–Radau radial quadrature clustering smoothly at r = R to resolve thin Stokes boundary layers',
      physics: 'Exact time-varying axial pressure forcing, moving wall Couette, and cylindrical oscillatory layers',
      integrators: 'High-order ARK3 / SBDF3 / ETDRK4 preserving phase accuracy across long pulsatile cycles',
      rheology: 'Newtonian & shear-thinning hemodynamics / industrial pulsatile pipe transport',
      desc: 'Matches analytical laminar Womersley & Hagen–Poiseuille solutions to machine precision (~10⁻¹⁴) while capturing pulsatile transition.',
    },
  };

  function buildPipeSvg(mode) {
    const isMdr = mode === 'mdr';
    const isRot = mode === 'rotating';
    const isPul = mode === 'pulsatile';
    const accent = isMdr ? '#f43f5e' : isRot ? '#818cf8' : isPul ? '#2dd4bf' : '#fb923c';
    const flowArrow = isPul
      ? `<path d="M 108 118 L 206 118 M 196 111 L 208 118 L 196 125 M 118 111 L 106 118 L 118 125" stroke="${accent}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
         <text x="157" y="106" text-anchor="middle" fill="${accent}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">cos(ωt) Womersley</text>`
      : isRot
      ? `<path d="M 122 86 C 148 70, 184 74, 198 96" stroke="#818cf8" stroke-width="2.3" fill="none" stroke-linecap="round"/>
         <polygon points="200,99 191,94 199,88" fill="#818cf8"/>
         <path d="M 110 118 L 204 118" stroke="#38bdf8" stroke-width="2.1" stroke-dasharray="5 3"/>
         <polygon points="209,118 199,113 199,123" fill="#38bdf8"/>
         <text x="158" y="64" text-anchor="middle" fill="#a5b4fc" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">Ω_z Rotation</text>`
      : isMdr
      ? `<path d="M 96 146 C 132 132, 168 96, 212 86" stroke="#f43f5e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
         <path d="M 102 154 C 140 142, 176 110, 216 98" stroke="#fb923c" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.88"/>
         <path d="M 112 118 L 204 118" stroke="#38bdf8" stroke-width="2.1"/>
         <polygon points="209,118 199,113 199,123" fill="#38bdf8"/>
         <text x="160" y="69" text-anchor="middle" fill="#fda4af" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">Inclined Polymer Sheets</text>`
      : `<path d="M 110 118 L 208 118" stroke="${accent}" stroke-width="2.5" stroke-linecap="round"/>
         <polygon points="214,118 203,112 203,124" fill="${accent}"/>
         <path d="M 118 96 L 182 96 M 118 140 L 182 140" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.85"/>
         <text x="160" y="69" text-anchor="middle" fill="#fdba74" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">u_z(r) Poiseuille Core</text>`;

    return `
      <svg viewBox="0 0 320 235" width="300" height="220" aria-label="3D cylindrical pipe spectral discretization diagram">
        <defs>
          <linearGradient id="pipeWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fb923c" stop-opacity="0.22"/>
            <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.06"/>
            <stop offset="100%" stop-color="#fb923c" stop-opacity="0.24"/>
          </linearGradient>
        </defs>
        <!-- Back ellipse (z = L_z) -->
        <ellipse cx="238" cy="118" rx="30" ry="62" fill="rgba(56,189,248,0.08)" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="5 4"/>
        <!-- Cylinder body -->
        <path d="M 82 56 L 238 56 A 30 62 0 0 1 238 180 L 82 180 A 30 62 0 0 1 82 56 Z" fill="url(#pipeWallGrad)"/>
        <line x1="82" y1="56" x2="238" y2="56" stroke="#fb923c" stroke-width="2.2"/>
        <line x1="82" y1="180" x2="238" y2="180" stroke="#fb923c" stroke-width="2.2"/>
        <!-- Centerline axis r = 0 (singularity-free!) -->
        <line x1="82" y1="118" x2="238" y2="118" stroke="#94a3b8" stroke-width="1.1" stroke-dasharray="3 4" opacity="0.7"/>
        <!-- Front circular cross-section showing wall-clustered Gauss-Radau radial rings -->
        <ellipse cx="82" cy="118" rx="30" ry="62" fill="rgba(15,23,42,0.52)" stroke="#fb923c" stroke-width="2.3"/>
        <ellipse cx="82" cy="118" rx="25" ry="52" fill="none" stroke="#fdba74" stroke-width="1" stroke-opacity="0.58"/>
        <ellipse cx="82" cy="118" rx="17" ry="35" fill="none" stroke="#38bdf8" stroke-width="1" stroke-opacity="0.45" stroke-dasharray="3 3"/>
        <circle cx="82" cy="118" r="2.8" fill="#38bdf8"/>
        <!-- Flow regime cue -->
        ${flowArrow}
        <!-- Labels -->
        <text x="82" y="200" text-anchor="middle" fill="#fdba74" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">r ∈ [0, R] · θ Periodic</text>
        <text x="238" y="200" text-anchor="middle" fill="#7dd3fc" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">z ∈ [0, L_z)</text>
        <text x="82" y="44" text-anchor="middle" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="9.5">s = (r/R)² Gauss–Radau</text>
      </svg>
    `;
  }

  const cpRegimeTabs = document.querySelectorAll('#cpRegimeTabs .seg-btn');
  const cpDomainSvg = document.getElementById('cpDomainSvg');
  const cpRegimeInfo = document.getElementById('cpRegimeInfo');
  let activeCpRegime = 'poiseuille';

  function selectCpRegime(key) {
    const r = CP_REGIMES[key];
    if (!r) return;
    activeCpRegime = key;
    if (cpDomainSvg) cpDomainSvg.innerHTML = buildPipeSvg(r.mode);
    if (cpRegimeInfo) {
      cpRegimeInfo.innerHTML = `
        <div class="bento-eyebrow" style="color: var(--cp-primary);">${r.badge}</div>
        <h3 style="margin:0 0 10px; font-family:var(--font-display); font-size:1.36rem; letter-spacing:-0.02em;">${r.title}</h3>
        <p style="margin:0 0 14px; color:var(--text-dark-muted); font-size:0.91rem;">${r.desc}</p>
        <ul class="feature-checklist" style="margin-top:0;">
          <li><span class="check-dot" style="background:rgba(234,88,12,0.12);color:#ea580c;">1</span><span><strong>Spectral Basis:</strong> ${r.basis}</span></li>
          <li><span class="check-dot" style="background:rgba(2,132,199,0.12);color:#0284c7;">2</span><span><strong>Exact Physics:</strong> ${r.physics}</span></li>
          <li><span class="check-dot" style="background:rgba(234,88,12,0.12);color:#ea580c;">3</span><span><strong>Time Integration:</strong> ${r.integrators}</span></li>
          <li><span class="check-dot" style="background:rgba(2,132,199,0.12);color:#0284c7;">4</span><span><strong>Constitutive Laws:</strong> ${r.rheology}</span></li>
        </ul>
      `;
    }
  }

  if (cpDomainSvg || cpRegimeInfo) {
    cpRegimeTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        cpRegimeTabs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectCpRegime(btn.dataset.regime);
      });
    });
    selectCpRegime('poiseuille');

    registerHeightLock(() => {
      const saved = activeCpRegime;
      measureMaxHeight(
        cpRegimeInfo,
        Object.keys(CP_REGIMES),
        (k) => selectCpRegime(k),
        () => selectCpRegime(saved)
      );
    });
  }

  const CP_BENCH = {
    grid: {
      footnote:
        'Full double-precision (FP64) circular pipe DNS on 1× NVIDIA GH200 96 GB (Arrhenius HPC, SBDF2, Newtonian). Exceeds 2.0M steps/GPU-hr at 128×96×32 (log-scaled bars).',
      rows: [
        {
          label: '128 × 96 × 32 (1× GH200)',
          pct: 100,
          valueText: '565.0 step/s',
          inside: '1.77 ms',
          gradient: 'linear-gradient(90deg, #c2410c, #ea580c, #fb923c)',
          valColor: '#c2410c',
        },
        {
          label: '192 × 128 × 40 (1× GH200)',
          pct: 80,
          valueText: '250.2 step/s',
          inside: '4.00 ms',
          gradient: 'linear-gradient(90deg, #ea580c, #fb923c)',
          valColor: '#ea580c',
        },
        {
          label: '256 × 192 × 48 (1× GH200)',
          pct: 58,
          valueText: '94.7 step/s',
          inside: '10.6 ms',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#0369a1',
        },
        {
          label: '320 × 256 × 64 (1× GH200)',
          pct: 39,
          valueText: '37.6 step/s',
          inside: '26.6 ms',
          gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
        },
        {
          label: '384 × 256 × 72 (1× GH200)',
          pct: 30,
          valueText: '26.0 step/s',
          inside: '38.5 ms',
          gradient: 'linear-gradient(90deg, #0ea5e9, #38bdf8)',
        },
        {
          label: '512 × 256 × 80 (1× GH200)',
          pct: 22,
          valueText: '17.3 step/s',
          inside: '57.9 ms',
          gradient: 'linear-gradient(90deg, #4f46e5, #6366f1)',
        },
      ],
    },
    rheology: {
      footnote:
        'Full FP64 constitutive law throughput on a 192 × 128 × 40 pipe grid (1× NVIDIA GH200 96 GB, Arrhenius HPC). Generalized-Newtonian laws add <8% overhead; on 256 × 192 × 48, FENE-P log-conformation sustains 24.3 step/s.',
      rows: [
        {
          label: 'Newtonian (1× GH200)',
          pct: 100,
          valueText: '250.2 step/s',
          inside: '4.00 ms',
          gradient: 'linear-gradient(90deg, #c2410c, #ea580c, #fb923c)',
          valColor: '#c2410c',
        },
        {
          label: 'Herschel–Bulkley Yield',
          pct: 93,
          valueText: '232.2 step/s',
          inside: '4.31 ms',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#0369a1',
        },
        {
          label: 'Carreau Shear-Thinning',
          pct: 93,
          valueText: '232.0 step/s',
          inside: '4.31 ms',
          gradient: 'linear-gradient(90deg, #0ea5e9, #38bdf8)',
          valColor: '#0284c7',
        },
        {
          label: 'FENE-P Log-Conformation',
          pct: 36,
          valueText: '66.4 step/s',
          inside: '15.1 ms',
          gradient: 'linear-gradient(90deg, #be123c, #f43f5e)',
          valColor: '#be123c',
        },
        {
          label: 'FENE-P Zero-Diff TVD',
          pct: 20,
          valueText: '27.2 step/s',
          inside: '36.8 ms',
          gradient: 'linear-gradient(90deg, #7c3aed, #a855f7)',
          valColor: '#6d28d9',
        },
      ],
    },
    validation: {
      footnote:
        'Quantitative verification against Pirozzoli et al. (2021, JFM), Li et al. (2006 HDR54/MDR74), Virk (1975 MDR), and Oliveira (2002 analytical FENE-P).',
      rows: [
        {
          label: 'Laminar FENE-P Analytical',
          pct: 100,
          valueText: '6.5×10⁻¹⁵ err',
          inside: 'Exact',
          gradient: 'linear-gradient(90deg, #059669, #10b981)',
          valColor: '#047857',
        },
        {
          label: 'Virk MDR Centerline U<sub>c</sub>⁺',
          plainLabel: 'Virk MDR Centerline Uc+',
          pct: 99.8,
          valueText: '40.85 vs 40.78',
          inside: '0.17% Δ',
          gradient: 'linear-gradient(90deg, #c2410c, #ea580c, #fb923c)',
          valColor: '#c2410c',
        },
        {
          label: 'Newtonian Re<sub>D</sub> = 5,300 Mean',
          plainLabel: 'Newtonian Re_D = 5,300 Mean',
          pct: 99.4,
          valueText: '<0.6% L₂',
          inside: 'JFM Match',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#0369a1',
        },
        {
          label: 'Newtonian RMS & Stress',
          pct: 99.0,
          valueText: '<1.0% L₂',
          inside: 'Isotropic',
          gradient: 'linear-gradient(90deg, #0ea5e9, #38bdf8)',
        },
        {
          label: 'Viscoelastic HDR54 Profile',
          pct: 97.5,
          valueText: '2.45% L₂',
          inside: 'Li et al.',
          gradient: 'linear-gradient(90deg, #be123c, #f43f5e)',
          valColor: '#be123c',
        },
      ],
    },
  };

  wireBenchChart(
    '#cpBenchTabs .seg-btn',
    document.getElementById('cpBenchChart'),
    document.getElementById('cpBenchFootnote'),
    CP_BENCH,
    'grid'
  );

  /* ------------------------------------------------------------------------
     10. LatticeUrbanWind — 3-Mode Switcher & GH200 Peer LES Benchmark
     ------------------------------------------------------------------------ */
  const LUW_MODES = {
    nwp: {
      badge: 'Operational Forecasting',
      title: 'NWP / Reanalysis / LiDAR → LBM-LES Downscaling',
      desc: 'Couples regional weather forecasts (WRF, CMA NWP), ERA5 reanalysis, or scanning Doppler LiDAR directly into meter-scale building-resolving 3D CFD.',
      chain: ['Weather / LiDAR', 'GIS Terrain & Buildings', 'Flux-Corrected BCs', 'GPU LBM-LES', '3D Wind Fields'],
      highlights: [
        'High-order boundary upsampling with global divergence-free mass flux correction',
        'Ellipsoidal UTM projection with global 3D building footprints and terrain data',
        '30-minute operational cycling supporting meteorological agencies and major events',
      ],
    },
    datagen: {
      badge: 'AI & UAM Datasets',
      title: 'Automated Multi-Direction Urban Wind Dataset Generator',
      desc: 'Batch-generates physically resolved 3D urban wind fields across headings and city districts while reusing cached GPU geometry.',
      chain: ['Multi-City Setup', 'Cached GPU Geometry', 'Multi-Angle Batch LES', 'Wind-Rose Aggregation', '3D Wind Datasets'],
      highlights: [
        'Powers U3DWind (Aerospace Science and Technology, 2026) — multi-city UAM wind benchmark',
        'Produces wind-rose shear maps, vertiport siting metrics, and 3D ML training cubes',
        'Native multi-GPU execution on Windows workstations and Linux HPC clusters',
      ],
    },
    profile: {
      badge: 'Microscale Research',
      title: 'Controlled Inflow Profile & Wind-Tunnel Benchmark Mode',
      desc: 'Drives urban, airport, or dispersion studies with prescribed boundary-layer profiles, synthetic inflow turbulence, SurfaceIBM, and vertical grid nesting.',
      chain: ['ABL Inflow Profile', 'Synthetic Turbulence', 'Urban / Terrain Mesh', 'GPU LBM-LES', 'Probes & Dispersion'],
      highlights: [
        'Verified against high-density urban wind-tunnel benchmarks (AIJ Case E) at meter resolution',
        'Maps airport runway headwind, crosswind, and turbulence shear across 100 km domains',
        'Integrated passive Lagrangian particle transport for urban pollutant dispersion',
      ],
    },
  };

  const luwModeTabs = document.querySelectorAll('#luwModeTabs .seg-btn');
  const luwModePanel = document.getElementById('luwModePanel');
  let activeLuwMode = 'nwp';

  function selectLuwMode(mode) {
    const m = LUW_MODES[mode];
    if (!m || !luwModePanel) return;
    activeLuwMode = mode;
    luwModePanel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;flex-wrap:wrap;">
        <h4 class="mode-title">${m.title}</h4>
        <span class="mode-badge">${m.badge}</span>
      </div>
      <p class="mode-desc">${m.desc}</p>
      <div class="mode-chain">
        ${m.chain.map((step, i) => `<span class="mode-chip">${step}</span>${i < m.chain.length - 1 ? '<span class="mode-arrow">→</span>' : ''}`).join('')}
      </div>
      <ul class="feature-checklist" style="margin-top:10px;">
        ${m.highlights.map((h) => `<li><span class="check-dot" style="background:rgba(5,150,105,0.12);color:#059669;">✓</span><span>${h}</span></li>`).join('')}
      </ul>
    `;
  }

  if (luwModePanel) {
    luwModeTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        luwModeTabs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectLuwMode(btn.dataset.mode);
      });
    });
    selectLuwMode('nwp');

    registerHeightLock(() => {
      const saved = activeLuwMode;
      measureMaxHeight(
        luwModePanel,
        Object.keys(LUW_MODES),
        (k) => selectLuwMode(k),
        () => selectLuwMode(saved)
      );
    });
  }

  // LatticeUrbanWind Peer Urban LES Benchmark (Moved from CoolLBM)
  const LUW_PEER_LES = {
    footnote:
      'Building-resolving urban LES (AIJ Case E, 2.5 m, 1,000 s physical time) on 1× NVIDIA GH200 96 GB (OpenFOAM on 64 AMD EPYC cores). Displayed by relative speed (higher is faster).',
    rows: [
      {
        label: 'LatticeUrbanWind (1× GH200)',
        pct: 100,
        valueText: '0.69 h',
        inside: '14.3× STAR',
        gradient: 'linear-gradient(90deg, #059669, #10b981, #0ea5e9)',
        valColor: '#047857',
      },
      {
        label: 'STAR-CCM+ LES (1× GH200)',
        pct: 22,
        valueText: '9.90 h',
        muted: true,
      },
      {
        label: 'FastEddy LES (1× GH200)',
        pct: 14,
        valueText: '18.13 h',
        muted: true,
      },
      {
        label: 'OpenFOAM LES (64 EPYC)',
        pct: 6,
        valueText: '266.7 h',
        muted: true,
      },
      {
        label: 'Neko SEM LES (1× GH200)',
        pct: 4,
        valueText: '372.3 h',
        muted: true,
      },
    ],
  };

  renderBarChart(
    document.getElementById('luwBenchChart'),
    LUW_PEER_LES.rows,
    document.getElementById('luwBenchFootnote'),
    LUW_PEER_LES.footnote,
    true
  );

  /* ------------------------------------------------------------------------
     11. CoolLBM Benchmarks (GH200 96 GB Throughput, Grid Step/s & Accuracy)
     ------------------------------------------------------------------------ */
  const LBM_BENCH = {
    throughput: {
      footnote:
        'Single NVIDIA GH200 96 GB GPU. Compact FP16C delivers 2.25× throughput and 32% VRAM savings with 0.02% drag deviation vs FP32.',
      rows: [
        {
          label: 'FP16C D3Q19 · 129M Cells',
          pct: 100,
          valueText: '37,800 MLUPS',
          inside: '34.8G sust.',
          gradient: 'linear-gradient(90deg, #4f46e5, #6366f1, #f59e0b)',
          valColor: '#c7d2fe',
        },
        {
          label: 'FP16C D3Q19 · 66M Cells',
          pct: 90,
          valueText: '33,900 MLUPS',
          inside: '2.25× FP32',
          gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
          valColor: '#a5b4fc',
        },
        {
          label: 'FP16C D3Q27 · 66M Cells',
          pct: 59,
          valueText: '22,350 MLUPS',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: 'Sphere LES Re=3000 · 27M',
          pct: 47,
          valueText: '17,910 MLUPS',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
        },
        {
          label: 'FP32 D3Q19 · 66M Cells',
          pct: 40,
          valueText: '15,080 MLUPS',
          muted: true,
        },
        {
          label: '3-Level Nested IBM · 85.5M',
          pct: 34,
          valueText: '12,800 MLUPS',
          inside: '1.88× RT',
          gradient: 'linear-gradient(90deg, #d97706, #fbbf24)',
          valColor: '#fcd34d',
        },
      ],
    },
    steprate: {
      footnote:
        'Single NVIDIA GH200 96 GB advancement rate (steps per second, FP16C D3Q19) across 128³–640³ grids plus 3-level nested SurfaceIBM (log-scaled bars).',
      rows: [
        {
          label: '128³ Grid (2.1M Cells)',
          pct: 100,
          valueText: '12,000 step/s',
          inside: '0.08 ms',
          gradient: 'linear-gradient(90deg, #4f46e5, #6366f1, #f59e0b)',
          valColor: '#c7d2fe',
        },
        {
          label: '256³ Grid (16.8M Cells)',
          pct: 79,
          valueText: '1,900 step/s',
          inside: '0.53 ms',
          gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
          valColor: '#a5b4fc',
        },
        {
          label: '400³ Grid (64.0M Cells)',
          pct: 61,
          valueText: '530 step/s',
          inside: '1.89 ms',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: '512³ Grid (134M Cells)',
          pct: 51,
          valueText: '282 step/s',
          inside: '3.55 ms',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
        },
        {
          label: '640³ Grid (262M Cells)',
          pct: 40,
          valueText: '133 step/s',
          inside: '7.53 ms',
          gradient: 'linear-gradient(90deg, #6366f1, #a5b4fc)',
        },
        {
          label: '3-Lvl Nested IBM (85.5M)',
          pct: 28,
          valueText: '58.8 step/s',
          inside: '17.0 ms',
          gradient: 'linear-gradient(90deg, #d97706, #fbbf24)',
          valColor: '#fcd34d',
        },
      ],
    },
    rotor: {
      footnote:
        'NS62 2-blade hovering rotor (dx = 2.0 mm, 470.5M cells across 4-level Sliding-LRF, D3Q27 CM-MRT + WALE + FP16C) strong scaling on NVIDIA GH200 96 GB nodes with 64-bucket sparse routing; single-GPU H100 80 GB completes 6 revolutions in 52.1 min (43.4 GiB lattice VRAM).',
      rows: [
        {
          label: '8× GH200 (2 Nodes · 470.5M)',
          pct: 100,
          valueText: '42,137 MLUPS',
          inside: '4.31× · 53.8%',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
          valColor: '#7dd3fc',
        },
        {
          label: '4× GH200 (1 Node · 470.5M)',
          pct: 76,
          valueText: '31,924 MLUPS',
          inside: '3.26× · 81.6%',
          gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
          valColor: '#bae6fd',
        },
        {
          label: '2× GH200 (P2P · 470.5M)',
          pct: 42,
          valueText: '17,773 MLUPS',
          inside: '90.8% eff.',
          gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
          valColor: '#c7d2fe',
        },
        {
          label: '1× H100 80 GB (3 mm · 157.7M)',
          pct: 25,
          valueText: '10,530 MLUPS',
          inside: '15.2m / 8 rev',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: '1× H100 80 GB (2 mm · 470.5M)',
          pct: 24,
          valueText: '10,063 MLUPS',
          inside: '52.1m / 6 rev',
          gradient: 'linear-gradient(90deg, #0d9488, #2dd4bf)',
          valColor: '#99f6e4',
        },
        {
          label: '1× GH200 96 GB (2 mm · 470.5M)',
          pct: 23,
          valueText: '9,786 MLUPS',
          inside: '1.00× base',
          gradient: 'linear-gradient(90deg, #6366f1, #a5b4fc)',
          valColor: '#c7d2fe',
        },
      ],
    },
    validation: {
      footnote:
        '34-run 3D sphere benchmark suite against NekRS spectral-element solver (Hegazy et al., 2027), Johnson & Patel (1999), and Clift–Gauvin.',
      rows: [
        {
          label: 'Re = 300 Drag (D3Q27)',
          pct: 99.9,
          valueText: 'Cd = 0.6643',
          inside: '0.10% Δ',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: 'Re = 300 Drag (223M Grid)',
          pct: 99.9,
          valueText: 'Cd = 0.6703',
          inside: '0.11% Δ',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: 'Re = 1000 Drag (Unbounded)',
          pct: 99.7,
          valueText: 'Cd = 0.4650',
          inside: '0.24% Δ',
          gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
          valColor: '#a5b4fc',
        },
        {
          label: 'Re = 50 Drag (Unbounded)',
          pct: 99.5,
          valueText: 'Cd = 1.5761',
          inside: '0.44% Δ',
          gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
          valColor: '#a5b4fc',
        },
        {
          label: 'Re = 3000 LES Pressure',
          pct: 99.3,
          valueText: 'dP/dz = 0.0131',
          inside: '+0.69% Δ',
          gradient: 'linear-gradient(90deg, #d97706, #fbbf24)',
          valColor: '#fcd34d',
        },
      ],
    },
  };

  wireBenchChart(
    '#lbmBenchTabs .seg-btn',
    document.getElementById('lbmBenchChart'),
    document.getElementById('lbmBenchFootnote'),
    LBM_BENCH,
    'throughput'
  );

  /* ------------------------------------------------------------------------
     11A-2. CoolLBM Rotating Machinery — Native Interactive Rotor Validation
     ------------------------------------------------------------------------ */
  const rotorValChart = document.getElementById('rotorValChart');
  const rotorValFootnote = document.getElementById('rotorValFootnote');
  const rotorValTabs = document.querySelectorAll('#rotorValTabs .seg-btn');
  const rotorRpmWrap = document.getElementById('rotorRpmWrap');
  const rotorRpmTabs = document.querySelectorAll('#rotorRpmTabs .seg-btn');
  const rotorMetricTabs = document.querySelectorAll('#rotorMetricTabs .seg-btn');

  if (rotorValChart) {
    const ROTOR_SWEEP = {
      thrust: {
        footnote:
          'Six-speed NS62 hover thrust (Rev 4–8 steady mean, zero case tuning) vs STAR-CCM+ FVM-LES: 0.82% mean |ΔT| across 1000–2200 RPM. *On the 2 mm grid (470.5M cells), T = 399.8 N matches Aerocae LBM (398.1 N) within +0.41%.',
        rows: [
          {
            label: '1000 RPM · 3 mm',
            pct: 20.8,
            valueText: '171.7 N',
            inside: '+1.49%',
            gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
            valColor: '#bae6fd',
          },
          {
            label: '1250 RPM · 3 mm',
            pct: 32.4,
            valueText: '267.8 N',
            inside: '+0.31%',
            gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
            valColor: '#bae6fd',
          },
          {
            label: '1500 RPM · 3 mm',
            pct: 46.6,
            valueText: '385.1 N',
            inside: '+0.15%',
            gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
            valColor: '#7dd3fc',
          },
          {
            label: '1500 RPM · 2 mm',
            pct: 48.4,
            valueText: '399.8 N',
            inside: '+0.41%*',
            gradient: 'linear-gradient(90deg, #059669, #34d399)',
            valColor: '#6ee7b7',
          },
          {
            label: '1750 RPM · 3 mm',
            pct: 63.3,
            valueText: '523.4 N',
            inside: '−0.23%',
            gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
            valColor: '#c7d2fe',
          },
          {
            label: '2000 RPM · 3 mm',
            pct: 82.7,
            valueText: '683.4 N',
            inside: '−0.87%',
            gradient: 'linear-gradient(90deg, #4f46e5, #6366f1, #38bdf8)',
            valColor: '#c7d2fe',
          },
          {
            label: '2200 RPM · 3 mm',
            pct: 100,
            valueText: '826.7 N',
            inside: '−1.88%',
            gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
            valColor: '#7dd3fc',
          },
        ],
      },
      torque: {
        footnote:
          'Six-speed NS62 hover torque (Rev 4–8 steady mean) vs STAR-CCM+ FVM-LES. Hover Figure of Merit stays uniform at FM = 0.696–0.709 (3 mm) and reaches 0.740 on the 2 mm grid.',
        rows: [
          {
            label: '1000 RPM · 3 mm',
            pct: 21.2,
            valueText: '14.38 N·m',
            inside: '+4.5%',
            gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
            valColor: '#bae6fd',
          },
          {
            label: '1250 RPM · 3 mm',
            pct: 32.8,
            valueText: '22.22 N·m',
            inside: '+3.0%',
            gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
            valColor: '#bae6fd',
          },
          {
            label: '1500 RPM · 3 mm',
            pct: 47.0,
            valueText: '31.80 N·m',
            inside: '+1.3%',
            gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
            valColor: '#7dd3fc',
          },
          {
            label: '1500 RPM · 2 mm',
            pct: 47.2,
            valueText: '32.00 N·m',
            inside: '+2.0%',
            gradient: 'linear-gradient(90deg, #059669, #34d399)',
            valColor: '#6ee7b7',
          },
          {
            label: '1750 RPM · 3 mm',
            pct: 63.6,
            valueText: '43.08 N·m',
            inside: '−3.5%',
            gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
            valColor: '#c7d2fe',
          },
          {
            label: '2000 RPM · 3 mm',
            pct: 82.8,
            valueText: '56.08 N·m',
            inside: '−5.4%',
            gradient: 'linear-gradient(90deg, #4f46e5, #6366f1, #38bdf8)',
            valColor: '#c7d2fe',
          },
          {
            label: '2200 RPM · 3 mm',
            pct: 100,
            valueText: '67.73 N·m',
            inside: '−6.6%',
            gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
            valColor: '#7dd3fc',
          },
        ],
      },
    };

    const ROTOR_BY_RPM = {
      1000: {
        T: { cb3: 171.7, fvm: 169.17, aero: 182.67, exp: 169.71, dFvm: '+1.49%' },
        Q: { cb3: 14.38, fvm: 13.76, aero: 12.33, exp: 12.94, dFvm: '+4.52%' },
        fm: '0.696',
        note: '1000 RPM hover (3 mm, Rev 4–8, FM = 0.696): CoolLBM matches STAR-CCM+ FVM-LES within +1.49% and PoF experiment within +1.17%.',
      },
      1250: {
        T: { cb3: 267.81, fvm: 266.98, aero: 282.78, exp: 266.52, dFvm: '+0.31%' },
        Q: { cb3: 22.22, fvm: 21.58, aero: 20.37, exp: 20.33, dFvm: '+3.00%' },
        fm: '0.702',
        note: '1250 RPM hover (3 mm, Rev 4–8, FM = 0.702): CoolLBM agrees with both STAR-CCM+ (+0.31%) and PoF experiment (+0.48%).',
      },
      1500: {
        T: { cb3: 385.12, cb2: 399.77, fvm: 384.54, aero: 398.14, exp: 388.92, dFvm: '+0.15%', dAero2: '+0.41%' },
        Q: { cb3: 31.8, cb2: 32.0, fvm: 31.38, aero: 29.92, exp: 29.71, dFvm: '+1.31%', dFvm2: '+1.98%' },
        fm: '0.705 (3 mm) · 0.740 (2 mm)',
        note: '1500 RPM nominal hover (FM = 0.705 at 3 mm; 0.740 at 2 mm): 3 mm matches STAR-CCM+ within +0.15% (+0.02% over 10 rev); 2 mm matches Aerocae LBM within +0.41%.',
      },
      1750: {
        T: { cb3: 523.36, fvm: 524.57, aero: 545.47, exp: 544.87, dFvm: '−0.23%' },
        Q: { cb3: 43.08, fvm: 44.66, aero: 43.14, exp: 41.84, dFvm: '−3.54%' },
        fm: '0.706',
        note: '1750 RPM hover (3 mm, Rev 4–8, FM = 0.706): CoolLBM tracks STAR-CCM+ rigid-blade FVM-LES within −0.23% in thrust and Aerocae within −0.16% in torque.',
      },
      2000: {
        T: { cb3: 683.4, fvm: 689.41, aero: 707.96, exp: 742.3, dFvm: '−0.87%' },
        Q: { cb3: 56.08, fvm: 59.28, aero: 56.94, exp: 57.45, dFvm: '−5.39%' },
        fm: '0.708',
        elastic: true,
        note: '2000 RPM hover (3 mm, Rev 4–8, FM = 0.708): CoolLBM matches STAR-CCM+ within −0.87% while experiment rises above all rigid-blade CFD solvers due to blade aeroelastic pitch-up.',
      },
      2200: {
        T: { cb3: 826.73, fvm: 842.6, aero: 862.67, exp: 935.47, dFvm: '−1.88%' },
        Q: { cb3: 67.73, fvm: 72.54, aero: 69.83, exp: 72.95, dFvm: '−6.63%' },
        fm: '0.709',
        elastic: true,
        note: '2200 RPM peak speed (3 mm, Rev 4–8, FM = 0.709): CoolLBM stays within −1.88% of STAR-CCM+; experimental thrust reflects physical blade elastic deflection at high tip speed.',
      },
    };

    let activeRotorMode = 'thrust';
    let activeRotorRpm = '1500';
    let activeRotorMetric = 'T';
    let rpmWrapTimer = null;

    function buildRpmCompareRows(rpmKey, metricKey) {
      const entry = ROTOR_BY_RPM[rpmKey];
      const d = entry[metricKey];
      const isT = metricKey === 'T';
      const fmt = (v) => (isT ? `${v.toFixed(1)} N` : `${v.toFixed(2)} N·m`);
      const vals = [d.cb3, d.fvm, d.aero, d.exp];
      if (d.cb2 !== undefined) vals.push(d.cb2);
      const maxVal = Math.max(...vals);

      const rows = [
        {
          label: 'CoolLBM (3 mm)',
          pct: (d.cb3 / maxVal) * 100,
          valueText: fmt(d.cb3),
          inside: `${d.dFvm} vs STAR`,
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #818cf8)',
          valColor: '#7dd3fc',
        },
      ];

      if (d.cb2 !== undefined) {
        rows.push({
          label: 'CoolLBM (2 mm)',
          pct: (d.cb2 / maxVal) * 100,
          valueText: fmt(d.cb2),
          inside: isT ? `${d.dAero2} vs Aero` : `${d.dFvm2} vs STAR`,
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        });
      }

      rows.push(
        {
          label: 'STAR-CCM+ (FVM-LES)',
          pct: (d.fvm / maxVal) * 100,
          valueText: fmt(d.fvm),
          inside: 'FVM-LES ref',
          muted: true,
        },
        {
          label: 'Aerocae (LBM)',
          pct: (d.aero / maxVal) * 100,
          valueText: fmt(d.aero),
          inside: 'LBM ref',
          muted: true,
        },
        {
          label: 'PoF Experiment',
          pct: (d.exp / maxVal) * 100,
          valueText: fmt(d.exp),
          inside: entry.elastic && isT ? 'Aeroelastic' : 'Exp bench',
          muted: true,
        }
      );

      return { rows, footnote: entry.note };
    }

    function setRpmToolbarOpen(open, animate = true) {
      if (!rotorRpmWrap) return;
      clearTimeout(rpmWrapTimer);
      rotorRpmWrap.setAttribute('aria-hidden', String(!open));

      if (!animate) {
        rotorRpmWrap.classList.toggle('is-collapsed', !open);
        rotorRpmWrap.style.height = open ? 'auto' : '0px';
        return;
      }

      if (open) {
        rotorRpmWrap.classList.remove('is-collapsed');
        rotorRpmWrap.style.height = '0px';
        const targetH = rotorRpmWrap.scrollHeight;
        void rotorRpmWrap.offsetHeight;
        rotorRpmWrap.style.height = `${targetH}px`;
        rpmWrapTimer = setTimeout(() => {
          rotorRpmWrap.style.height = 'auto';
        }, 340);
      } else {
        const curH = rotorRpmWrap.getBoundingClientRect().height;
        rotorRpmWrap.style.height = `${curH}px`;
        void rotorRpmWrap.offsetHeight;
        rotorRpmWrap.classList.add('is-collapsed');
        rotorRpmWrap.style.height = '0px';
      }
    }

    function renderRotorValidation(immediate = false) {
      if (activeRotorMode === 'compare') {
        const cfg = buildRpmCompareRows(activeRotorRpm, activeRotorMetric);
        renderBarChart(rotorValChart, cfg.rows, rotorValFootnote, cfg.footnote, immediate);
      } else {
        const cfg = ROTOR_SWEEP[activeRotorMode];
        renderBarChart(rotorValChart, cfg.rows, rotorValFootnote, cfg.footnote, immediate);
      }
    }

    rotorValTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === activeRotorMode) return;
        const wasCompare = activeRotorMode === 'compare';
        const isCompare = nextMode === 'compare';
        activeRotorMode = nextMode;
        rotorValTabs.forEach((b) => {
          const active = b.dataset.mode === activeRotorMode;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        if (wasCompare !== isCompare) setRpmToolbarOpen(isCompare, true);
        renderRotorValidation(false);
      });
    });

    rotorRpmTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextRpm = btn.dataset.rpm;
        if (nextRpm === activeRotorRpm) return;
        activeRotorRpm = nextRpm;
        rotorRpmTabs.forEach((b) => {
          const active = b.dataset.rpm === activeRotorRpm;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        if (activeRotorMode === 'compare') renderRotorValidation(false);
      });
    });

    rotorMetricTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMetric = btn.dataset.metric;
        if (nextMetric === activeRotorMetric) return;
        activeRotorMetric = nextMetric;
        rotorMetricTabs.forEach((b) => {
          const active = b.dataset.metric === activeRotorMetric;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        if (activeRotorMode === 'compare') renderRotorValidation(false);
      });
    });

    setRpmToolbarOpen(false, false);
    renderRotorValidation(true);
  }

  /* ------------------------------------------------------------------------
     11B. CoolLBM Desktop Interactive Light-Theme Workbench Showcase (12 Views)
     ------------------------------------------------------------------------ */
  const LBM_UI_VIEWS = [
    {
      id: '01',
      cat: 'setup',
      catLabel: 'Setup & Physics',
      title: 'Desktop Workbench Panorama',
      shortTitle: 'Workbench Panorama',
      src: 'assets/images/coollbm-ui-01-workbench.webp?v=20261209d',
      desc: 'Four-zone workspace uniting Simulation Tree, property inspector, live 3D Ahmed body wake streamlines, engineering reports, and CPU/RAM/GPU/VRAM/Disk telemetry.',
    },
    {
      id: '02',
      cat: 'setup',
      catLabel: 'Setup & Physics',
      title: 'Physics Model Selector',
      shortTitle: 'Physics Models',
      src: 'assets/images/coollbm-ui-02-physics-models.webp?v=20261209d',
      desc: 'Unified continuum configuration for D3Q19/D3Q27 lattices, MRT/TRT/SRT collision, compact FP16C storage, Smagorinsky–Lilly LES, wall models, SurfaceIBM, and 2:1 vertical nesting.',
    },
    {
      id: '03',
      cat: 'setup',
      catLabel: 'Setup & Physics',
      title: 'Geometry, Nesting & Pre-Solve Diagnostics',
      shortTitle: 'Geometry & Nesting',
      src: 'assets/images/coollbm-ui-03-geometry-nesting.webp?v=20261209d',
      desc: '3D domain boundaries, 2-level nesting interface, CAD surface, and probe array paired with real-time grid, timestep, Reynolds, lattice Mach, and per-GPU VRAM estimates.',
    },
    {
      id: '04',
      cat: 'viz',
      catLabel: '3D Fields & Reports',
      title: 'On-the-Fly Pressure Coefficient (Cp)',
      shortTitle: 'Derived Pressure Cp',
      src: 'assets/images/coollbm-ui-04-pressure-cp.webp?v=20261209d',
      desc: 'Built-in aerodynamic field derivation rendering symmetry-plane Pressure Coefficient contours with diverging colormaps directly from saved flow states — no re-run required.',
    },
    {
      id: '05',
      cat: 'viz',
      catLabel: '3D Fields & Reports',
      title: 'Camera-Linked Split Compare View',
      shortTitle: 'Split Compare View',
      src: 'assets/images/coollbm-ui-05-split-compare.webp?v=20261209d',
      desc: 'Synchronized dual 3D viewports contrasting instantaneous wake streamlines (Step 4000) side by side with time-averaged turbulent kinetic energy (TKE).',
    },
    {
      id: '06',
      cat: 'viz',
      catLabel: '3D Fields & Reports',
      title: 'Reports & Custom Field Functions',
      shortTitle: 'Reports & Field Functions',
      src: 'assets/images/coollbm-ui-06-reports-field-fn.webp?v=20261209d',
      desc: 'Live mass-flux, surface-average, and volume-average engineering reports paired with a syntax-checked no-code custom field expression editor.',
    },
    {
      id: '07',
      cat: 'plots',
      catLabel: 'Plots & Spectral',
      title: 'Unsteady Multi-Probe Monitors',
      shortTitle: 'Probe Monitors',
      src: 'assets/images/coollbm-ui-07-probe-monitors.webp?v=20261209d',
      desc: 'Native 2D scientific plotting engine tracking time-resolved velocity histories across slant and wake monitoring probes.',
    },
    {
      id: '08',
      cat: 'plots',
      catLabel: 'Plots & Spectral',
      title: 'Real-Time FFT & Strouhal Spectral Analysis',
      shortTitle: 'FFT & Strouhal PSD',
      src: 'assets/images/coollbm-ui-08-spectral-fft.webp?v=20261209d',
      desc: 'Instant power spectral density (PSD) analysis directly on probe time series, reporting peak shedding frequency, Strouhal number, RMS, and Hann window controls.',
    },
    {
      id: '09',
      cat: 'plots',
      catLabel: 'Plots & Spectral',
      title: '3D Spatial XY Line Profile Sampling',
      shortTitle: 'Spatial XY Profile',
      src: 'assets/images/coollbm-ui-09-xy-line-profile.webp?v=20261209d',
      desc: 'Extract 1D centerline wake-recovery profiles along arbitrary 3D start and end coordinates directly from a 15.5M-cell solution.',
    },
    {
      id: '10',
      cat: 'automation',
      catLabel: 'Export & HPC',
      title: 'Interactive 3D Bounding-Box ROI Export',
      shortTitle: '3D ROI Export',
      src: 'assets/images/coollbm-ui-10-roi-export.webp?v=20261209d',
      desc: 'Live 3D region-of-interest box preview with VTK/CSV export, stride downsampling, field selection, derived vorticity/Q-criterion, and real-time file size estimation.',
    },
    {
      id: '11',
      cat: 'automation',
      catLabel: 'Export & HPC',
      title: 'Parametric Design Manager',
      shortTitle: 'Design Manager',
      src: 'assets/images/coollbm-ui-11-design-manager.webp?v=20261209d',
      desc: 'Multi-point yaw sweep table summarizing residuals, peak speed, Cd/Cl, and kinetic energy alongside live parametric sensitivity curves.',
    },
    {
      id: '12',
      cat: 'automation',
      catLabel: 'Export & HPC',
      title: 'Synced Case Input & HPC Cluster Bundle',
      shortTitle: 'Case Input & HPC',
      src: 'assets/images/coollbm-ui-12-case-hpc-export.webp?v=20261209d',
      desc: 'Bi-directionally synchronized simulation configuration editor paired with one-click Slurm/PBS/MPI cluster job bundling and asset packaging.',
    },
  ];

  const lbmUiGrid = document.getElementById('lbmUiGrid');
  const lbmUiGridWrap = document.getElementById('lbmUiGridWrap');
  const lbmUiHeroImg = document.getElementById('lbmUiHeroImg');
  const lbmUiHeroMeta = document.getElementById('lbmUiHeroMeta');
  const lbmUiHeroTitle = document.getElementById('lbmUiHeroTitle');
  const lbmUiHeroDesc = document.getElementById('lbmUiHeroDesc');
  const lbmUiViewport = document.getElementById('lbmUiViewport');
  const lbmUiPrevBtn = document.getElementById('lbmUiPrevBtn');
  const lbmUiNextBtn = document.getElementById('lbmUiNextBtn');
  const lbmUiToggleBtn = document.getElementById('lbmUiToggleBtn');
  const lbmUiToggleLabel = document.getElementById('lbmUiToggleLabel');
  const lbmUiFilters = document.querySelectorAll('#lbmUiFilters .seg-btn');
  const lbmUiStageBar = document.querySelector('#coollbm-desktop .ui-stage-bar');

  if (lbmUiGrid && lbmUiHeroImg) {
    let activeUiCat = 'all';
    let activeUiId = '01';
    let isUiDrawerOpen = false;
    let uiWrapTimer = null;

    function getFilteredUiItems(cat = activeUiCat) {
      return cat === 'all' ? LBM_UI_VIEWS : LBM_UI_VIEWS.filter((v) => v.cat === cat);
    }

    function updateUiToggleLabel() {
      if (!lbmUiToggleBtn) return;
      const count = getFilteredUiItems().length;
      lbmUiToggleBtn.setAttribute('aria-expanded', String(isUiDrawerOpen));
      if (lbmUiToggleLabel) {
        lbmUiToggleLabel.textContent = isUiDrawerOpen
          ? 'Hide Thumbnails'
          : activeUiCat === 'all'
            ? `Browse All ${count} Views`
            : `Browse ${count} Views`;
      }
    }

    function setUiDrawerOpen(open) {
      if (!lbmUiGridWrap) return;
      if (open === isUiDrawerOpen) return;
      isUiDrawerOpen = open;
      clearTimeout(uiWrapTimer);

      if (open) {
        lbmUiGridWrap.classList.remove('is-collapsed');
        lbmUiGridWrap.setAttribute('aria-hidden', 'false');
        lbmUiGridWrap.style.height = '0px';
        void lbmUiGridWrap.offsetHeight;
        const targetH = Math.ceil(lbmUiGrid.offsetHeight);
        lbmUiGridWrap.style.height = `${targetH}px`;
        uiWrapTimer = setTimeout(() => {
          lbmUiGridWrap.style.height = 'auto';
        }, 380);
      } else {
        const curH = Math.ceil(lbmUiGridWrap.getBoundingClientRect().height);
        lbmUiGridWrap.style.height = `${curH}px`;
        void lbmUiGridWrap.offsetHeight;
        lbmUiGridWrap.classList.add('is-collapsed');
        lbmUiGridWrap.setAttribute('aria-hidden', 'true');
        lbmUiGridWrap.style.height = '0px';
      }
      updateUiToggleLabel();
    }

    function selectLbmUiView(viewId, smoothSwap = true) {
      const items = getFilteredUiItems();
      const view = items.find((v) => v.id === viewId) || LBM_UI_VIEWS.find((v) => v.id === viewId) || items[0];
      if (!view) return;
      activeUiId = view.id;
      const posInList = Math.max(0, items.findIndex((v) => v.id === view.id)) + 1;

      if (smoothSwap && lbmUiHeroImg.getAttribute('src') !== view.src) {
        lbmUiHeroImg.classList.add('is-swapping');
        setTimeout(() => {
          lbmUiHeroImg.src = view.src;
          lbmUiHeroImg.alt = `CoolLBM Desktop — ${view.title}`;
          lbmUiHeroImg.classList.remove('is-swapping');
        }, 90);
      } else {
        lbmUiHeroImg.src = view.src;
        lbmUiHeroImg.alt = `CoolLBM Desktop — ${view.title}`;
      }

      if (lbmUiHeroMeta) {
        lbmUiHeroMeta.textContent = `${String(posInList).padStart(2, '0')} / ${String(items.length).padStart(2, '0')} · ${view.catLabel}`;
      }
      if (lbmUiHeroTitle) lbmUiHeroTitle.textContent = view.title;
      if (lbmUiHeroDesc) lbmUiHeroDesc.textContent = view.desc;

      lbmUiGrid.querySelectorAll('.ui-thumb-card').forEach((card) => {
        const isAct = card.dataset.viewId === view.id;
        card.classList.toggle('active', isAct);
        card.setAttribute('aria-pressed', String(isAct));
      });
    }

    function renderLbmUiGrid(cat = 'all', animate = false) {
      const prevH = animate && isUiDrawerOpen && lbmUiGridWrap ? Math.round(lbmUiGridWrap.getBoundingClientRect().height) : 0;
      activeUiCat = cat;
      const items = getFilteredUiItems(cat);
      if (!items.some((v) => v.id === activeUiId)) {
        activeUiId = items[0]?.id || '01';
      }

      if (animate && isUiDrawerOpen && lbmUiGridWrap && prevH > 0) {
        clearTimeout(uiWrapTimer);
        lbmUiGridWrap.style.height = `${prevH}px`;
      }

      lbmUiGrid.innerHTML = items
        .map(
          (v, idx) => `
          <button type="button" class="ui-thumb-card ${v.id === activeUiId ? 'active' : ''}${animate && isUiDrawerOpen ? ' tile-enter' : ''}"${animate && isUiDrawerOpen ? ` style="animation-delay:${Math.min(idx * 18, 160)}ms;"` : ''} data-view-id="${v.id}" aria-pressed="${v.id === activeUiId}">
            <div class="ui-thumb-img-wrap">
              <img src="${v.src}" alt="CoolLBM Desktop ${v.title}" loading="lazy" />
            </div>
            <div class="ui-thumb-meta">
              <span class="ui-thumb-idx">${v.id} · ${v.catLabel}</span>
              <span class="ui-thumb-name">${v.shortTitle}</span>
            </div>
          </button>`
        )
        .join('');

      lbmUiGrid.querySelectorAll('.ui-thumb-card').forEach((card) => {
        card.addEventListener('click', () => {
          selectLbmUiView(card.dataset.viewId, true);
        });
      });

      selectLbmUiView(activeUiId, animate);
      updateUiToggleLabel();

      if (!lbmUiGridWrap) return;
      if (!isUiDrawerOpen) {
        lbmUiGridWrap.classList.add('is-collapsed');
        lbmUiGridWrap.setAttribute('aria-hidden', 'true');
        lbmUiGridWrap.style.height = '0px';
      } else if (animate && prevH > 0) {
        const targetH = Math.ceil(lbmUiGrid.offsetHeight);
        void lbmUiGridWrap.offsetHeight;
        lbmUiGridWrap.style.height = `${targetH}px`;
        uiWrapTimer = setTimeout(() => {
          lbmUiGridWrap.style.height = 'auto';
        }, 380);
      } else {
        lbmUiGridWrap.style.height = 'auto';
      }
    }

    lbmUiFilters.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.cat === activeUiCat) return;
        lbmUiFilters.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderLbmUiGrid(btn.dataset.cat, true);
      });
    });

    if (lbmUiToggleBtn) {
      lbmUiToggleBtn.addEventListener('click', () => setUiDrawerOpen(!isUiDrawerOpen));
    }

    function stepLbmUi(delta) {
      const items = getFilteredUiItems();
      if (!items.length) return;
      const curIdx = Math.max(0, items.findIndex((v) => v.id === activeUiId));
      const nextIdx = (curIdx + delta + items.length) % items.length;
      selectLbmUiView(items[nextIdx].id, true);
    }

    if (lbmUiPrevBtn) lbmUiPrevBtn.addEventListener('click', () => stepLbmUi(-1));
    if (lbmUiNextBtn) lbmUiNextBtn.addEventListener('click', () => stepLbmUi(1));

    if (lbmUiViewport) {
      const openActiveUiLightbox = () => {
        const view = LBM_UI_VIEWS.find((v) => v.id === activeUiId) || LBM_UI_VIEWS[0];
        openLightbox(view.src, `CoolLBM Desktop — ${view.title}`, view.desc);
      };
      lbmUiViewport.addEventListener('click', openActiveUiLightbox);
      lbmUiViewport.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openActiveUiLightbox();
        }
      });
    }

    renderLbmUiGrid('all', false);

    if (lbmUiStageBar) {
      registerHeightLock(() => {
        const savedId = activeUiId;
        measureMaxHeight(
          lbmUiStageBar,
          LBM_UI_VIEWS,
          (v) => {
            if (lbmUiHeroMeta) lbmUiHeroMeta.textContent = `${v.id} / 12 · ${v.catLabel}`;
            if (lbmUiHeroTitle) lbmUiHeroTitle.textContent = v.title;
            if (lbmUiHeroDesc) lbmUiHeroDesc.textContent = v.desc;
          },
          () => selectLbmUiView(savedId, false)
        );
      });
    }
  }

  /* ------------------------------------------------------------------------
     12. Comparison Table Column Spotlight
     ------------------------------------------------------------------------ */
  const compareFilter = document.querySelectorAll('#compareFilter .seg-btn');
  const compareTable = document.getElementById('compareTable');
  if (compareTable && compareFilter.length) {
    compareFilter.forEach((btn) => {
      btn.addEventListener('click', () => {
        compareFilter.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const col = btn.dataset.col;
        compareTable.querySelectorAll('[data-col-id]').forEach((cell) => {
          cell.classList.remove('col-dim', 'col-focus');
          if (col !== 'all') {
            if (cell.dataset.colId === col) cell.classList.add('col-focus');
            else cell.classList.add('col-dim');
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     13. Modern Custom Dropdown (Inquiry Type) & Trial / Code Request Builder
     ------------------------------------------------------------------------ */
  const intentSelectWrap = document.getElementById('accessIntentSelect');
  const intentTrigger = document.getElementById('accessIntentTrigger');
  const intentValueText = document.getElementById('accessIntentValue');
  const intentHidden = document.getElementById('accessIntent');
  const intentOptions = Array.from(document.querySelectorAll('#accessIntentMenu .custom-select-option'));

  function setIntentOpen(open) {
    if (!intentSelectWrap || !intentTrigger) return;
    intentSelectWrap.classList.toggle('open', open);
    intentTrigger.setAttribute('aria-expanded', String(open));
  }

  if (intentSelectWrap && intentTrigger) {
    intentTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setIntentOpen(!intentSelectWrap.classList.contains('open'));
    });

    intentOptions.forEach((opt) => {
      opt.addEventListener('click', () => {
        const val = opt.dataset.value;
        if (intentHidden) intentHidden.value = val;
        if (intentValueText) intentValueText.textContent = val;
        intentOptions.forEach((o) => {
          const isSel = o === opt;
          o.classList.toggle('selected', isSel);
          o.setAttribute('aria-selected', String(isSel));
        });
        setIntentOpen(false);
      });
    });

    document.addEventListener('click', (e) => {
      if (!intentSelectWrap.contains(e.target)) setIntentOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setIntentOpen(false);
    });
  }

  const copyEmailBtn = document.getElementById('copyEmailBtn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      copyText('huanxia.wei@manchester.ac.uk', 'Copied huanxia.wei@manchester.ac.uk');
    });
  }

  function buildRequestDraft() {
    const checked = Array.from(document.querySelectorAll('.access-check input:checked')).map((i) => i.value);
    const products = checked.length ? checked.join(', ') : 'COOL-Series Fluids Software';
    const intent = document.getElementById('accessIntent')?.value || 'Software Trial Evaluation';
    const affiliation = (document.getElementById('accessAffiliation')?.value || '').trim();
    const note = (document.getElementById('accessNote')?.value || '').trim();

    const subject = `[COOL-Series Fluids Software Inquiry] ${intent} — ${products}`;
    const bodyLines = [
      'Dear Huanxia Wei,',
      '',
      `I am writing to inquire about ${intent.toLowerCase()} for: ${products}.`,
      affiliation ? `Affiliation / Role: ${affiliation}` : 'Affiliation / Role: [Your Institution / Group]',
      note ? `\nPlanned Application / Notes:\n${note}` : '\nPlanned Application / Notes:\n[Briefly describe your flow problem, hardware, or collaboration interest]',
      '',
      'Best regards,',
      '[Your Name]',
    ];
    return { subject, body: bodyLines.join('\n') };
  }

  const mailtoBtn = document.getElementById('accessMailtoBtn');
  const copyDraftBtn = document.getElementById('accessCopyBtn');
  if (mailtoBtn) {
    mailtoBtn.addEventListener('click', () => {
      const { subject, body } = buildRequestDraft();
      const href = `mailto:huanxia.wei@manchester.ac.uk?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = href;
      showToast('Opening email client for huanxia.wei@manchester.ac.uk');
    });
  }
  if (copyDraftBtn) {
    copyDraftBtn.addEventListener('click', () => {
      const { subject, body } = buildRequestDraft();
      copyText(`To: huanxia.wei@manchester.ac.uk\nSubject: ${subject}\n\n${body}`, 'Copied full inquiry email draft');
    });
  }

  const requestedProductParam = new URLSearchParams(window.location.search).get('product');
  if (requestedProductParam) {
    const checkboxes = Array.from(document.querySelectorAll('.access-check input'));
    if (checkboxes.some((chk) => chk.value === requestedProductParam)) {
      checkboxes.forEach((chk) => {
        chk.checked = chk.value === requestedProductParam;
      });
    }
  }

  document.querySelectorAll('[data-request-product]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetProd = btn.dataset.requestProduct;
      document.querySelectorAll('.access-check input').forEach((chk) => {
        chk.checked = chk.value === targetProd;
      });
    });
  });
})();
