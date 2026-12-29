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
    coolatmos: 'coolatmos.html',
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
  const softwareIds = new Set(['streamcenter', 'coolbox', 'coolpipe', 'coollbm', 'latticeurbanwind', 'coolatmos']);
  const allTrackedIds = ['streamcenter', 'coolbox', 'coolpipe', 'coollbm', 'latticeurbanwind', 'coolatmos', 'compare', 'access'];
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

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ARROW_PREV_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  const ARROW_NEXT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

  document.querySelectorAll('.gallery-stage').forEach((stage) => {
    const viewport = stage.querySelector('.gallery-viewport');
    const slides = Array.from(stage.querySelectorAll('.gallery-slide'));
    const tabs = Array.from(stage.querySelectorAll('.gallery-tab'));
    const captionBar = stage.querySelector('.gallery-caption-bar');
    const captionEl = stage.querySelector('.gallery-caption-text');
    const autoplayMs = Number(stage.dataset.autoplay || 0);
    let currentIdx = 0;
    let isHovered = false;
    let autoplayTimer = null;
    stageVisibility.set(stage, true);

    function getEligibleIndices() {
      const idxs = [];
      slides.forEach((s, i) => {
        const tabHidden = tabs[i] && (tabs[i].hidden || tabs[i].classList.contains('is-filtered-out'));
        if (!s.hidden && !s.classList.contains('is-filtered-out') && !tabHidden) idxs.push(i);
      });
      return idxs.length ? idxs : slides.map((_, i) => i);
    }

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

    function stepSlide(delta) {
      const eligible = getEligibleIndices();
      if (eligible.length <= 1) return;
      const pos = Math.max(0, eligible.indexOf(currentIdx));
      const nextPos = (pos + delta + eligible.length) % eligible.length;
      activate(eligible[nextPos]);
    }

    function resetAutoplay() {
      if (!(autoplayMs >= 1000) || slides.length <= 1 || prefersReducedMotion) return;
      clearInterval(autoplayTimer);
      autoplayTimer = setInterval(() => {
        if (isHovered || document.hidden) return;
        if (lightbox && lightbox.classList.contains('open')) return;
        if (stageVisibility.get(stage) === false) return;
        stepSlide(1);
      }, autoplayMs);
    }

    if (viewport && slides.length > 1) {
      const isLightViewport = viewport.classList.contains('light-canvas');
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = `gallery-arrow gallery-arrow-prev${isLightViewport ? ' light-overlay' : ''}`;
      prevBtn.setAttribute('aria-label', 'Previous slide');
      prevBtn.innerHTML = ARROW_PREV_SVG;
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        stepSlide(-1);
        resetAutoplay();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = `gallery-arrow gallery-arrow-next${isLightViewport ? ' light-overlay' : ''}`;
      nextBtn.setAttribute('aria-label', 'Next slide');
      nextBtn.innerHTML = ARROW_NEXT_SVG;
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        stepSlide(1);
        resetAutoplay();
      });

      viewport.appendChild(prevBtn);
      viewport.appendChild(nextBtn);
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        activate(idx);
        resetAutoplay();
      });
    });

    if (autoplayMs >= 1000 && slides.length > 1) {
      stage.addEventListener('mouseenter', () => { isHovered = true; });
      stage.addEventListener('mouseleave', () => { isHovered = false; });
      stage.addEventListener('focusin', () => { isHovered = true; });
      stage.addEventListener('focusout', () => { isHovered = false; });
      mediaObserver.observe(stage);
      resetAutoplay();
    } else if (stage.querySelector('video')) {
      mediaObserver.observe(stage);
    }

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

  /* Observe hero dock-card cover videos so they play in view and pause offscreen */
  document.querySelectorAll('.dock-thumb').forEach((thumb) => {
    const vid = thumb.querySelector('video');
    if (vid) {
      safePlay(vid);
      mediaObserver.observe(thumb);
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

  // LatticeUrbanWind Peer Urban LES Benchmark (AIJ Case E 12-Solver Speed & Common-77 Accuracy)
  const LUW_BENCH = {
    speed: {
      footnote:
        'AIJ Case E (1,000 s physical time, 12-solver benchmark) on 1× NVIDIA GH200 96 GB (OpenFOAM on 64 AMD EPYC cores). CoolLBM 3-level volumetric nesting completes a full 1,800 s run in 16.0 min (0.15 h per 1,000 s; 0.35 h on 2× RTX 2080 Ti) — 67× faster than STAR-CCM+ LES and 254× faster than Neko SEM.',
      rows: [
        {
          label: 'LUW / CoolLBM Vol-WM (85.5M · 1× GH200)',
          pct: 100,
          valueText: '0.15 h',
          inside: '67× STAR · 16m/1800s',
          gradient: 'linear-gradient(90deg, #059669, #10b981, #0ea5e9)',
          valColor: '#047857',
        },
        {
          label: 'LUW / CoolLBM Vol-WM (2× RTX 2080 Ti)',
          pct: 74,
          valueText: '0.35 h',
          inside: '28× STAR',
          gradient: 'linear-gradient(90deg, #0d9488, #14b8a6)',
          valColor: '#0f766e',
        },
        {
          label: 'Uniform 2.5 m LBM (37.5M · 1× GH200)',
          pct: 52,
          valueText: '0.70 h',
          muted: true,
        },
        {
          label: 'STAR-CCM+ WALE LES (1× GH200)',
          pct: 22,
          valueText: '9.90 h',
          muted: true,
        },
        {
          label: 'FastEddy Smag. LES (1× GH200)',
          pct: 15,
          valueText: '18.13 h',
          muted: true,
        },
        {
          label: 'OpenFOAM WALE LES (64 EPYC)',
          pct: 11,
          valueText: '23.60 h',
          muted: true,
        },
        {
          label: 'Neko p=7 SEM LES (1× GH200)',
          pct: 7,
          valueText: '37.60 h',
          muted: true,
        },
      ],
    },
    accuracy: {
      footnote:
        'COST 732 Common-77 pedestrian-level (z = 2 m) vector wind-speed RMSE across the 12-configuration AIJ Case E benchmark (higher bar = lower error). Raising the primary 2:1 volumetric ceiling above mid-rise roofs (z_I = 20 m, 55.3M, 18.2 min on 1× GH200) ranks #1 overall (RMSE = 0.1914, AIJ-79 FAC2 = 71/79).',
      rows: [
        {
          label: '#1 CoolLBM Vol-WM 2-Lvl zI=20 m (55.3M)',
          pct: 100,
          valueText: 'RMSE 0.1914',
          inside: 'FAC2 71/79 · 18.2m',
          gradient: 'linear-gradient(90deg, #059669, #10b981, #0ea5e9)',
          valColor: '#047857',
        },
        {
          label: '#2 CoolLBM Vol-WM 3-Lvl zI=10 m (85.5M)',
          pct: 94,
          valueText: 'RMSE 0.2005',
          inside: 'r = 0.759 · 16.0m',
          gradient: 'linear-gradient(90deg, #0d9488, #14b8a6)',
          valColor: '#0f766e',
        },
        {
          label: 'OpenFOAM v2506 WALE LES (64 EPYC)',
          pct: 92,
          valueText: 'RMSE 0.2028',
          muted: true,
        },
        {
          label: 'STAR-CCM+ 2606 RANS (Real. k-ε)',
          pct: 84,
          valueText: 'RMSE 0.2114',
          muted: true,
        },
        {
          label: 'STAR-CCM+ 2606 WALE LES (1× GH200)',
          pct: 72,
          valueText: 'RMSE 0.2257',
          muted: true,
        },
        {
          label: 'FastEddy Smag. LES (1× GH200)',
          pct: 52,
          valueText: 'RMSE 0.2524',
          muted: true,
        },
        {
          label: 'Neko p=7 SEM WALE LES (1× GH200)',
          pct: 34,
          valueText: 'RMSE 0.2767',
          muted: true,
        },
      ],
    },
  };

  if (document.querySelector('#luwBenchTabs .seg-btn')) {
    wireBenchChart(
      '#luwBenchTabs .seg-btn',
      document.getElementById('luwBenchChart'),
      document.getElementById('luwBenchFootnote'),
      LUW_BENCH,
      'speed'
    );
  } else {
    renderBarChart(
      document.getElementById('luwBenchChart'),
      LUW_BENCH.speed.rows,
      document.getElementById('luwBenchFootnote'),
      LUW_BENCH.speed.footnote,
      true
    );
  }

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
    multinode: {
      footnote:
        'Measured multi-node MPI scaling up to 64× NVIDIA GH200 96 GB GPUs (16 InfiniBand nodes) reaching 1.023 TLUPS (1,023.14 GLUPS, 78.8 TB/s effective bandwidth) on 2.15B cells and 998.54 GLUPS FP16C on 2.79B cells (1408³), vs published 64-GPU OpenLB (H100) and waLBerla (A100) scaling.',
      rows: [
        {
          label: '64× GH200 (2.15B · FP16S)',
          pct: 100,
          valueText: '1,023.1 GLUPS',
          inside: '1.023 TLUPS',
          gradient: 'linear-gradient(90deg, #d97706, #f59e0b, #fde047)',
          valColor: '#fde047',
        },
        {
          label: '64× GH200 (2.79B · FP16C)',
          pct: 98,
          valueText: '998.5 GLUPS',
          inside: '59.2% eff.',
          gradient: 'linear-gradient(90deg, #4f46e5, #6366f1, #38bdf8)',
          valColor: '#c7d2fe',
        },
        {
          label: '32× GH200 (2.15B · FP16S)',
          pct: 58,
          valueText: '592.7 GLUPS',
          inside: '8 Nodes MPI',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: '64× GH200 (2.15B · FP32)',
          pct: 44,
          valueText: '445.1 GLUPS',
          inside: '68.1 TB/s',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: 'OpenLB 64× H100 (3.04B)',
          pct: 34,
          valueText: '347.0 GLUPS',
          muted: true,
        },
        {
          label: 'waLBerla 64× A100 (1.07B)',
          pct: 18,
          valueText: '181.3 GLUPS',
          muted: true,
        },
        {
          label: '4× GH200 NVLink (91% eff.)',
          pct: 11,
          valueText: '108.9 GLUPS',
          gradient: 'linear-gradient(90deg, #6366f1, #a5b4fc)',
          valColor: '#c7d2fe',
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
    multiphysics: {
      footnote:
        'Measured single-/dual-GPU throughput & overhead on NVIDIA RTX 2080 Ti (VOF, Viscoplastic, Porous, ALM, NSCBC, MHD; in-situ Aeroacoustics + FW-H 5,775 MLUPS 1-GPU FP16C [+15.6%] & 5,043 MLUPS 2-GPU [+2.1%]) and NVIDIA A100-SXM4 40 GB (144M-cell 6-species Sandia Flame D reacting jet).',
      rows: [
        {
          label: 'Free-Surface VOF (128³ · 30% fill)',
          pct: 100,
          valueText: '4,243 MLUPS',
          inside: '1.66× sparse',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)',
          valColor: '#7dd3fc',
        },
        {
          label: 'Viscoplastic Implicit Bn=500 (160³)',
          pct: 60,
          valueText: '2,536 MLUPS',
          inside: '98.7% base',
          gradient: 'linear-gradient(90deg, #4f46e5, #818cf8)',
          valColor: '#c7d2fe',
        },
        {
          label: 'Anisotropic Porous Forch. (128³)',
          pct: 51,
          valueText: '2,156 MLUPS',
          inside: '76.3% base',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: 'Wind-Turbine ALM BrickGather (4.2M)',
          pct: 32,
          valueText: '1,352 MLUPS',
          inside: '+2.5% ovhd',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#bae6fd',
        },
        {
          label: '3D MHD Hybrid Yee-CT Fused (192³)',
          pct: 25,
          valueText: '1,068 MLUPS',
          inside: '∇·B ~ 10⁻¹⁴',
          gradient: 'linear-gradient(90deg, #7c3aed, #a78bfa)',
          valColor: '#ddd6fe',
        },
        {
          label: 'In-Situ Aeroacoustics + FW-H (2× GPU)',
          pct: 24,
          valueText: '1.02× step',
          inside: '+2.1% ovhd',
          gradient: 'linear-gradient(90deg, #0ea5e9, #fbbf24)',
          valColor: '#fde68a',
        },
        {
          label: '3D Corner-Coupled NSCBC (128³)',
          pct: 22,
          valueText: '1.02× step',
          inside: '+2.1% ovhd',
          gradient: 'linear-gradient(90deg, #6366f1, #818cf8)',
          valColor: '#c7d2fe',
        },
        {
          label: 'Sandia Flame D 6-Spec (144M · A100)',
          pct: 14,
          valueText: '220 MLUPS',
          inside: 'dx = 75 μm',
          gradient: 'linear-gradient(90deg, #d97706, #fbbf24)',
          valColor: '#fcd34d',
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
     11A-2. CoolLBM Rotating Machinery — Synchronized SVG Validation Curves
     ------------------------------------------------------------------------ */
  const rotorValStage = document.getElementById('rotorValStage');
  const rotorValLegend = document.getElementById('rotorValLegend');
  const rotorValFootnote = document.getElementById('rotorValFootnote');
  const rotorValTabs = document.querySelectorAll('#rotorValTabs .seg-btn');

  if (rotorValStage) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const SURFACE = '#0b1224';

    const ROTOR_SERIES = [
      {
        id: 'cb3',
        label: 'CoolLBM (3 mm)',
        short: 'CoolLBM 3 mm',
        color: '#3987e5',
        shape: 'circle',
        dash: '',
        strokeWidth: 2.4,
        pointOnly: false,
      },
      {
        id: 'cb2',
        label: 'CoolLBM (2 mm)',
        short: 'CoolLBM 2 mm',
        color: '#3987e5',
        shape: 'diamond',
        dash: '',
        strokeWidth: 2,
        pointOnly: true,
      },
      {
        id: 'fvm',
        label: 'STAR-CCM+ (FVM-LES)',
        short: 'STAR-CCM+',
        color: '#d95926',
        shape: 'square',
        dash: '6 4',
        strokeWidth: 2,
        pointOnly: false,
      },
      {
        id: 'aero',
        label: 'Aerocae (LBM)',
        short: 'Aerocae LBM',
        color: '#199e70',
        shape: 'triangle',
        dash: '2.5 3.5',
        strokeWidth: 2,
        pointOnly: false,
      },
      {
        id: 'exp',
        label: 'PoF Experiment',
        short: 'PoF Exp',
        color: '#e2e8f0',
        shape: 'hollow',
        dash: '',
        strokeWidth: 1.5,
        lineOpacity: 0.5,
        pointOnly: false,
      },
    ];

    const ROTOR_RAW = [
      { rpm: 1000, cb3T: 171.7, cb3Q: 14.38, cb3FM: 0.6957, fvmT: 169.17, fvmQ: 13.756, aeroT: 182.67, aeroQ: 12.328, expT: 169.71, expQ: 12.942 },
      { rpm: 1250, cb3T: 267.81, cb3Q: 22.22, cb3FM: 0.7015, fvmT: 266.98, fvmQ: 21.575, aeroT: 282.78, aeroQ: 20.374, expT: 266.52, expQ: 20.328 },
      { rpm: 1500, cb3T: 385.12, cb3Q: 31.8, cb3FM: 0.7046, cb2T: 399.77, cb2Q: 32.0, cb2FM: 0.7403, fvmT: 384.54, fvmQ: 31.384, aeroT: 398.14, aeroQ: 29.922, expT: 388.92, expQ: 29.713 },
      { rpm: 1750, cb3T: 523.36, cb3Q: 43.08, cb3FM: 0.7062, fvmT: 524.57, fvmQ: 44.655, aeroT: 545.47, aeroQ: 43.143, expT: 544.87, expQ: 41.841 },
      { rpm: 2000, cb3T: 683.4, cb3Q: 56.08, cb3FM: 0.7082, fvmT: 689.41, fvmQ: 59.278, aeroT: 707.96, aeroQ: 56.937, expT: 742.3, expQ: 57.453, elastic: true },
      { rpm: 2200, cb3T: 826.73, cb3Q: 67.73, cb3FM: 0.7093, fvmT: 842.6, fvmQ: 72.543, aeroT: 862.67, aeroQ: 69.827, expT: 935.47, expQ: 72.95, elastic: true },
    ];

    const ROTOR_DATA = ROTOR_RAW.map((r) => {
      const calcFM = (T, Q) => r.cb3FM * Math.pow(T / r.cb3T, 1.5) * (r.cb3Q / Q);
      const pct = (v, ref) => ((v - ref) / ref) * 100;
      return {
        rpm: r.rpm,
        elastic: Boolean(r.elastic),
        T: { cb3: r.cb3T, cb2: r.cb2T, fvm: r.fvmT, aero: r.aeroT, exp: r.expT },
        Q: { cb3: r.cb3Q, cb2: r.cb2Q, fvm: r.fvmQ, aero: r.aeroQ, exp: r.expQ },
        dT: {
          cb3: pct(r.cb3T, r.fvmT),
          cb2: r.cb2T !== undefined ? pct(r.cb2T, r.fvmT) : undefined,
          fvm: 0,
          aero: pct(r.aeroT, r.fvmT),
          exp: pct(r.expT, r.fvmT),
        },
        dQ: {
          cb3: pct(r.cb3Q, r.fvmQ),
          cb2: r.cb2Q !== undefined ? pct(r.cb2Q, r.fvmQ) : undefined,
        },
        FM: {
          cb3: r.cb3FM,
          cb2: r.cb2FM,
          fvm: calcFM(r.fvmT, r.fvmQ),
          aero: calcFM(r.aeroT, r.aeroQ),
          exp: calcFM(r.expT, r.expQ),
        },
      };
    });

    const visibleSeries = new Set(ROTOR_SERIES.map((s) => s.id));
    let activeRotorMode = 'curves';
    let activePlots = [];
    let activeHoverIdx = null;

    function svgEl(tag, attrs = {}) {
      const el = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) el.setAttribute(k, String(v));
      });
      return el;
    }

    function createMarkerNode(series, cx, cy, scale = 1) {
      const g = svgEl('g');
      const ringW = 2;
      if (series.shape === 'circle') {
        g.appendChild(
          svgEl('circle', {
            cx,
            cy,
            r: (4.5 * scale).toFixed(2),
            fill: series.color,
            stroke: SURFACE,
            'stroke-width': ringW,
          })
        );
      } else if (series.shape === 'diamond') {
        const d = 6.2 * scale;
        const pts = `${cx},${(cy - d).toFixed(2)} ${(cx + d).toFixed(2)},${cy} ${cx},${(cy + d).toFixed(2)} ${(cx - d).toFixed(2)},${cy}`;
        g.appendChild(
          svgEl('polygon', {
            points: pts,
            fill: series.color,
            stroke: SURFACE,
            'stroke-width': ringW,
            'stroke-linejoin': 'round',
          })
        );
        g.appendChild(
          svgEl('circle', {
            cx,
            cy,
            r: (1.9 * scale).toFixed(2),
            fill: '#f8fafc',
          })
        );
      } else if (series.shape === 'square') {
        const half = 3.9 * scale;
        g.appendChild(
          svgEl('rect', {
            x: (cx - half).toFixed(2),
            y: (cy - half).toFixed(2),
            width: (half * 2).toFixed(2),
            height: (half * 2).toFixed(2),
            rx: 1.2,
            fill: series.color,
            stroke: SURFACE,
            'stroke-width': ringW,
          })
        );
      } else if (series.shape === 'triangle') {
        const r = 5.2 * scale;
        const pts = `${cx},${(cy - r).toFixed(2)} ${(cx + r * 0.92).toFixed(2)},${(cy + r * 0.72).toFixed(2)} ${(cx - r * 0.92).toFixed(2)},${(cy + r * 0.72).toFixed(2)}`;
        g.appendChild(
          svgEl('polygon', {
            points: pts,
            fill: series.color,
            stroke: SURFACE,
            'stroke-width': ringW,
            'stroke-linejoin': 'round',
          })
        );
      } else {
        g.appendChild(
          svgEl('circle', {
            cx,
            cy,
            r: (4.4 * scale).toFixed(2),
            fill: SURFACE,
            stroke: series.color,
            'stroke-width': 2.1,
          })
        );
      }
      return g;
    }

    function createSwatchSvg(series, compact = false) {
      const w = compact ? 16 : 24;
      const h = compact ? 10 : 12;
      const svg = svgEl('svg', {
        viewBox: `0 0 ${w} ${h}`,
        class: compact ? 'rotor-tt-key' : 'rotor-legend-swatch',
        'aria-hidden': 'true',
      });
      const cy = h / 2;
      if (!series.pointOnly) {
        svg.appendChild(
          svgEl('line', {
            x1: 1,
            y1: cy,
            x2: w - 1,
            y2: cy,
            stroke: series.color,
            'stroke-width': compact ? 2 : series.strokeWidth,
            'stroke-linecap': 'round',
            'stroke-dasharray': series.dash || null,
            'stroke-opacity': series.lineOpacity || 1,
          })
        );
      }
      svg.appendChild(createMarkerNode(series, w / 2, cy, compact ? 0.62 : 0.72));
      return svg;
    }

    function renderLegend() {
      if (!rotorValLegend) return;
      rotorValLegend.hidden = activeRotorMode === 'table' || activeRotorMode === 'ige_ff';
      rotorValLegend.textContent = '';

      ROTOR_SERIES.forEach((s) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rotor-legend-btn';
        btn.dataset.series = s.id;
        btn.setAttribute('aria-pressed', String(visibleSeries.has(s.id)));
        btn.appendChild(createSwatchSvg(s, false));
        const txt = document.createElement('span');
        txt.textContent = s.label;
        btn.appendChild(txt);

        btn.addEventListener('click', () => {
          if (visibleSeries.has(s.id)) {
            if (visibleSeries.size === 1) {
              ROTOR_SERIES.forEach((item) => visibleSeries.add(item.id));
            } else {
              visibleSeries.delete(s.id);
            }
          } else {
            visibleSeries.add(s.id);
          }
          renderLegend();
          renderRotorStage(false);
        });

        rotorValLegend.appendChild(btn);
      });
    }

    function fmtSigned(v, digits = 2) {
      const sign = v > 0 ? '+' : v < 0 ? '−' : '';
      return `${sign}${Math.abs(v).toFixed(digits)}%`;
    }

    function buildInteractivePlot(cfg) {
      const W = 540;
      const H = 310;
      const padL = 56;
      const padR = 20;
      const padT = 16;
      const padB = 42;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const xMin = 940;
      const xMax = 2260;

      const xScale = (rpm) => padL + ((rpm - xMin) / (xMax - xMin)) * plotW;
      const yScale = (val) => padT + (1 - (val - cfg.yMin) / (cfg.yMax - cfg.yMin)) * plotH;

      const card = document.createElement('div');
      card.className = 'rotor-plot-card';

      const head = document.createElement('div');
      head.className = 'rotor-plot-head';
      const titleEl = document.createElement('h4');
      titleEl.className = 'rotor-plot-title';
      titleEl.textContent = cfg.title;
      const metricEl = document.createElement('span');
      metricEl.className = 'rotor-plot-metric';
      metricEl.textContent = cfg.metric;
      head.appendChild(titleEl);
      head.appendChild(metricEl);
      card.appendChild(head);

      const wrap = document.createElement('div');
      wrap.className = 'rotor-svg-wrap';

      const svg = svgEl('svg', {
        class: 'rotor-svg',
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': `${cfg.title} across 1000 to 2200 RPM`,
      });

      const gradId = `rotorWash_${cfg.key}`;
      const defs = svgEl('defs');
      const grad = svgEl('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
      grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#3987e5', 'stop-opacity': '0.13' }));
      grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#3987e5', 'stop-opacity': '0.0' }));
      defs.appendChild(grad);
      svg.appendChild(defs);

      // Optional +/-2% validation envelope band (for Deviation plot)
      if (cfg.band) {
        const yTop = yScale(cfg.band[1]);
        const yBot = yScale(cfg.band[0]);
        svg.appendChild(
          svgEl('rect', {
            x: padL,
            y: yTop.toFixed(2),
            width: plotW,
            height: (yBot - yTop).toFixed(2),
            fill: 'rgba(57, 135, 229, 0.11)',
          })
        );
        const bandTxt = svgEl('text', {
          x: padL + plotW - 6,
          y: (yTop + 12).toFixed(2),
          'text-anchor': 'end',
          class: 'rotor-band-label',
        });
        bandTxt.textContent = cfg.bandLabel || '±2% band';
        svg.appendChild(bandTxt);
      }

      // Horizontal solid hairline gridlines + Y ticks
      cfg.yTicks.forEach((tick) => {
        const y = yScale(tick);
        const isZero = cfg.zeroLine && tick === 0;
        svg.appendChild(
          svgEl('line', {
            x1: padL,
            y1: y.toFixed(2),
            x2: padL + plotW,
            y2: y.toFixed(2),
            stroke: isZero ? 'rgba(148, 163, 184, 0.36)' : 'rgba(148, 163, 184, 0.14)',
            'stroke-width': 1,
          })
        );
        const t = svgEl('text', {
          x: padL - 9,
          y: (y + 3.5).toFixed(2),
          'text-anchor': 'end',
          class: 'rotor-tick',
        });
        t.textContent = cfg.formatTick(tick);
        svg.appendChild(t);
      });

      // X-axis baseline + ticks
      svg.appendChild(
        svgEl('line', {
          x1: padL,
          y1: padT + plotH,
          x2: padL + plotW,
          y2: padT + plotH,
          stroke: 'rgba(148, 163, 184, 0.28)',
          'stroke-width': 1,
        })
      );

      ROTOR_DATA.forEach((pt) => {
        const x = xScale(pt.rpm);
        svg.appendChild(
          svgEl('line', {
            x1: x.toFixed(2),
            y1: padT + plotH,
            x2: x.toFixed(2),
            y2: padT + plotH + 4,
            stroke: 'rgba(148, 163, 184, 0.28)',
            'stroke-width': 1,
          })
        );
        const lbl = svgEl('text', {
          x: x.toFixed(2),
          y: padT + plotH + 17,
          'text-anchor': 'middle',
          class: 'rotor-tick',
        });
        lbl.textContent = String(pt.rpm);
        svg.appendChild(lbl);
      });

      const xAxisTitle = svgEl('text', {
        x: padL + plotW / 2,
        y: H - 6,
        'text-anchor': 'middle',
        class: 'rotor-axis-title',
      });
      xAxisTitle.textContent = 'Rotor speed (RPM)';
      svg.appendChild(xAxisTitle);

      // Subtle translucent area wash under CoolLBM 3 mm on Thrust & Torque plots
      if (cfg.areaWash && visibleSeries.has('cb3')) {
        const pts = ROTOR_DATA.map((pt) => `${xScale(pt.rpm).toFixed(2)},${yScale(pt[cfg.field].cb3).toFixed(2)}`);
        const baseY = (padT + plotH).toFixed(2);
        const areaD = `M ${xScale(ROTOR_DATA[0].rpm).toFixed(2)},${baseY} L ${pts.join(' L ')} L ${xScale(ROTOR_DATA[ROTOR_DATA.length - 1].rpm).toFixed(2)},${baseY} Z`;
        svg.appendChild(svgEl('path', { d: areaD, fill: `url(#${gradId})` }));
      }

      // Synchronized hover crosshair hairline
      const crosshair = svgEl('line', {
        x1: 0,
        y1: padT,
        x2: 0,
        y2: padT + plotH,
        stroke: 'rgba(148, 163, 184, 0.45)',
        'stroke-width': 1,
        visibility: 'hidden',
      });
      svg.appendChild(crosshair);

      // Painter's order: Exp -> Aerocae -> STAR-CCM+ -> CoolLBM 3 mm -> CoolLBM 2 mm
      const drawOrder = ['exp', 'aero', 'fvm', 'cb3', 'cb2'];
      drawOrder.forEach((sid) => {
        if (!visibleSeries.has(sid)) return;
        const series = ROTOR_SERIES.find((s) => s.id === sid);
        const coords = [];
        ROTOR_DATA.forEach((pt) => {
          const val = pt[cfg.field][sid];
          if (val !== undefined) coords.push({ x: xScale(pt.rpm), y: yScale(val), rpm: pt.rpm, val });
        });
        if (!coords.length) return;

        if (!series.pointOnly && coords.length > 1) {
          const d = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(' ');
          svg.appendChild(
            svgEl('path', {
              d,
              fill: 'none',
              stroke: series.color,
              'stroke-width': series.strokeWidth,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'stroke-dasharray': series.dash || null,
              'stroke-opacity': series.lineOpacity || 1,
            })
          );
        }

        const markerGroup = svgEl('g');
        coords.forEach((c) => {
          markerGroup.appendChild(createMarkerNode(series, c.x, c.y, 1));
        });
        svg.appendChild(markerGroup);
      });

      // Active highlight layer (populated dynamically on hover/focus)
      const activeGroup = svgEl('g');
      svg.appendChild(activeGroup);

      // Invisible full-height interactive hit columns (accessible keyboard + mouse + touch)
      const xs = ROTOR_DATA.map((pt) => xScale(pt.rpm));
      ROTOR_DATA.forEach((pt, idx) => {
        const left = idx === 0 ? padL : (xs[idx - 1] + xs[idx]) / 2;
        const right = idx === xs.length - 1 ? padL + plotW : (xs[idx] + xs[idx + 1]) / 2;
        const hit = svgEl('rect', {
          x: left.toFixed(2),
          y: padT,
          width: (right - left).toFixed(2),
          height: plotH,
          class: 'rotor-hit-col',
          tabindex: '0',
          role: 'button',
          'aria-label': `${pt.rpm} RPM — ${cfg.title}: CoolLBM ${cfg.formatVal(pt[cfg.field].cb3)}`,
        });

        hit.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'mouse') setSyncedHover(idx);
        });
        hit.addEventListener('focus', () => setSyncedHover(idx));
        hit.addEventListener('click', (e) => {
          e.stopPropagation();
          if (e.pointerType === 'mouse') {
            setSyncedHover(idx);
          } else {
            setSyncedHover(activeHoverIdx === idx ? null : idx);
          }
        });
        hit.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' && idx < ROTOR_DATA.length - 1) {
            e.preventDefault();
            const nextCol = svg.querySelectorAll('.rotor-hit-col')[idx + 1];
            if (nextCol) nextCol.focus();
          } else if (e.key === 'ArrowLeft' && idx > 0) {
            e.preventDefault();
            const prevCol = svg.querySelectorAll('.rotor-hit-col')[idx - 1];
            if (prevCol) prevCol.focus();
          } else if (e.key === 'Escape') {
            setSyncedHover(null);
            hit.blur();
          }
        });
        svg.appendChild(hit);
      });

      wrap.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') setSyncedHover(null);
      });
      wrap.appendChild(svg);

      const tooltip = document.createElement('div');
      tooltip.className = 'rotor-tooltip';
      tooltip.hidden = true;
      wrap.appendChild(tooltip);
      card.appendChild(wrap);

      function updateHighlight(idx) {
        activeGroup.textContent = '';
        if (idx === null || idx === undefined) {
          crosshair.setAttribute('visibility', 'hidden');
          tooltip.hidden = true;
          return;
        }

        const pt = ROTOR_DATA[idx];
        const cx = xScale(pt.rpm);
        crosshair.setAttribute('x1', cx.toFixed(2));
        crosshair.setAttribute('x2', cx.toFixed(2));
        crosshair.setAttribute('visibility', 'visible');

        drawOrder.forEach((sid) => {
          if (!visibleSeries.has(sid)) return;
          const series = ROTOR_SERIES.find((s) => s.id === sid);
          const val = pt[cfg.field][sid];
          if (val === undefined) return;
          const cy = yScale(val);
          activeGroup.appendChild(
            svgEl('circle', {
              cx: cx.toFixed(2),
              cy: cy.toFixed(2),
              r: 9,
              fill: series.color,
              'fill-opacity': 0.22,
              'pointer-events': 'none',
            })
          );
          activeGroup.appendChild(createMarkerNode(series, cx, cy, 1.24));
        });

        const activeRows = [];
        ROTOR_SERIES.forEach((series) => {
          if (!visibleSeries.has(series.id)) return;
          const val = pt[cfg.field][series.id];
          if (val === undefined) return;
          activeRows.push({ series, val });
        });

        tooltip.textContent = '';
        const ttHead = document.createElement('div');
        ttHead.className = 'rotor-tt-head';
        const rpmSpan = document.createElement('span');
        rpmSpan.textContent = `${pt.rpm} RPM`;
        ttHead.appendChild(rpmSpan);
        if (pt.elastic && (cfg.field === 'T' || cfg.field === 'dT')) {
          const tag = document.createElement('span');
          tag.className = 'rotor-tt-tag';
          tag.textContent = 'Exp aeroelastic';
          ttHead.appendChild(tag);
        }
        tooltip.appendChild(ttHead);

        const rowsWrap = document.createElement('div');
        rowsWrap.className = 'rotor-tt-rows';
        activeRows.forEach(({ series, val }) => {
          const row = document.createElement('div');
          row.className = 'rotor-tt-row';
          row.appendChild(createSwatchSvg(series, true));

          const valEl = document.createElement('span');
          valEl.className = 'rotor-tt-val';
          valEl.textContent = cfg.formatVal(val);
          row.appendChild(valEl);

          const nameEl = document.createElement('span');
          nameEl.className = 'rotor-tt-name';
          nameEl.textContent = series.short;
          row.appendChild(nameEl);

          rowsWrap.appendChild(row);
        });
        tooltip.appendChild(rowsWrap);

        tooltip.hidden = false;
        const wrapW = wrap.clientWidth;
        if (wrapW > 0 && window.innerWidth > 600) {
          const tipW = tooltip.offsetWidth || 200;
          const xPx = (cx / W) * wrapW;
          const gap = 12;
          let leftPx = idx <= 2 ? xPx + gap : xPx - tipW - gap;
          leftPx = Math.max(4, Math.min(leftPx, Math.max(4, wrapW - tipW - 4)));
          tooltip.style.left = `${Math.round(leftPx)}px`;
          tooltip.style.right = 'auto';
        } else {
          tooltip.style.left = '';
          tooltip.style.right = '';
        }
      }

      return { card, updateHighlight };
    }

    function setSyncedHover(idx) {
      activeHoverIdx = idx;
      activePlots.forEach((p) => p.updateHighlight(idx));
    }

    function buildTableView() {
      const wrap = document.createElement('div');
      wrap.className = 'rotor-table-wrap';
      const table = document.createElement('table');
      table.className = 'rotor-val-table';

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      const headers = [
        'Condition',
        'CoolLBM T (N)',
        'STAR-CCM+ T',
        'Aerocae T',
        'PoF Exp T',
        'ΔT vs STAR',
        'CoolLBM Q (N·m)',
        'STAR-CCM+ Q',
        'Hover FM',
      ];
      headers.forEach((h) => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = h;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      const tableRows = [];
      ROTOR_DATA.forEach((pt) => {
        tableRows.push({
          cond: `${pt.rpm} RPM · 3 mm`,
          cbT: pt.T.cb3.toFixed(1),
          fvmT: pt.T.fvm.toFixed(1),
          aeroT: pt.T.aero.toFixed(1),
          expT: pt.T.exp.toFixed(1),
          dT: fmtSigned(pt.dT.cb3, 2),
          cbQ: pt.Q.cb3.toFixed(2),
          fvmQ: pt.Q.fvm.toFixed(2),
          fm: pt.FM.cb3.toFixed(3),
        });
        if (pt.T.cb2 !== undefined) {
          tableRows.push({
            cond: `${pt.rpm} RPM · 2 mm`,
            cbT: pt.T.cb2.toFixed(1),
            fvmT: pt.T.fvm.toFixed(1),
            aeroT: pt.T.aero.toFixed(1),
            expT: pt.T.exp.toFixed(1),
            dT: `${fmtSigned(((pt.T.cb2 - pt.T.aero) / pt.T.aero) * 100, 2)}*`,
            cbQ: pt.Q.cb2.toFixed(2),
            fvmQ: pt.Q.fvm.toFixed(2),
            fm: pt.FM.cb2.toFixed(3),
          });
        }
      });

      tableRows.forEach((r) => {
        const tr = document.createElement('tr');
        const cells = [
          { text: r.cond },
          { text: r.cbT, primary: true },
          { text: r.fvmT },
          { text: r.aeroT },
          { text: r.expT },
          { text: r.dT, primary: true },
          { text: r.cbQ, primary: true },
          { text: r.fvmQ },
          { text: r.fm },
        ];
        cells.forEach((c) => {
          const td = document.createElement('td');
          if (c.primary) td.className = 'col-primary';
          td.textContent = c.text;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });

      table.appendChild(tbody);
      wrap.appendChild(table);
      return wrap;
    }

    function buildIgeFfView() {
      const grid = document.createElement('div');
      grid.className = 'rotor-plot-grid';

      const IGE_PTS = [
        { hR: 0.50, om: 1.169, pwr: 1.140, fine: 1.159, cb23: 1.211, cb1: 1.333, fm: 0.858, T: 449.6 },
        { hR: 0.75, om: 1.055, pwr: 1.080, cb23: 1.082, cb1: 1.125, fm: 0.790, T: 406.0 },
        { hR: 1.00, om: 1.075, pwr: 1.053, cb23: 1.044, cb1: 1.067, fm: 0.761, T: 413.6 },
        { hR: 1.50, om: 1.016, pwr: 1.022, cb23: 1.019, cb1: 1.029, fm: 0.728, T: 391.0 },
        { hR: 2.00, om: 1.003, pwr: 1.013, cb23: 1.011, cb1: 1.016, fm: 0.718, T: 386.0 },
      ];
      const FF_PTS = [
        { mu: 0.00, ogeT: 384.74, mx: 0.00, my: 0.00 },
        { mu: 0.05, ogeT: 405.28, cplT: 402.75, mx: 13.96, my: 25.08, cplMy: 7.66 },
        { mu: 0.10, ogeT: 443.28, cplT: 448.79, mx: 35.66, my: 36.45, cplMy: 32.95 },
        { mu: 0.15, ogeT: 482.43, mx: 52.13, my: 35.11 },
        { mu: 0.20, ogeT: 525.96, mx: 69.84, my: 33.06 },
      ];

      // Plot A: IGE Hover Thrust Ratio vs h/R
      const makeCard = (title, metric, legendItems, svgMarkup) => {
        const card = document.createElement('div');
        card.className = 'rotor-plot-card';
        card.innerHTML = `
          <div class="rotor-plot-head">
            <h4 class="rotor-plot-title">${title}</h4>
            <span class="rotor-plot-metric">${metric}</span>
          </div>
          <div class="mp-val-legend" style="margin-bottom:6px;">${legendItems.map((it) =>
            `<span class="mp-val-legend-item"><span class="mp-val-swatch ${it.dash ? 'dashed' : ''}" style="${it.dash ? '' : `background:${it.c};`}color:${it.c};"></span>${it.n}</span>`
          ).join('')}</div>
          <div class="rotor-svg-wrap">${svgMarkup}</div>`;
        return card;
      };

      const W = 540, H = 296, pL = 56, pR = 20, pT = 16, pB = 42, pw = W - pL - pR, ph = H - pT - pB;
      // SVG 1: IGE
      const sx1 = (v) => pL + ((v - 0.40) / 1.70) * pw;
      const sy1 = (v) => pT + (1 - (v - 0.98) / 0.38) * ph;
      const yT1 = [1.00, 1.08, 1.16, 1.24, 1.32];
      const xT1 = [0.50, 0.75, 1.00, 1.50, 2.00];
      const pathOf = (arr, fx, fy) => arr.map((d, i) => `${i ? 'L' : 'M'} ${fx(d).toFixed(1)},${fy(d).toFixed(1)}`).join(' ');

      const svg1 = `<svg class="rotor-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="IGE Hover Thrust Ratio vs height-to-radius ratio">
        ${yT1.map((y) => `<line x1="${pL}" y1="${sy1(y).toFixed(1)}" x2="${W - pR}" y2="${sy1(y).toFixed(1)}" stroke="${y === 1 ? 'rgba(148,163,184,0.36)' : 'rgba(148,163,184,0.13)'}" stroke-width="1"/><text x="${pL - 9}" y="${(sy1(y) + 3.5).toFixed(1)}" text-anchor="end" class="rotor-tick">${y.toFixed(2)}</text>`).join('')}
        ${xT1.map((x) => `<line x1="${sx1(x).toFixed(1)}" y1="${pT + ph}" x2="${sx1(x).toFixed(1)}" y2="${pT + ph + 4}" stroke="rgba(148,163,184,0.3)"/><text x="${sx1(x).toFixed(1)}" y="${pT + ph + 17}" text-anchor="middle" class="rotor-tick">${x.toFixed(2)}</text>`).join('')}
        <line x1="${pL}" y1="${pT + ph}" x2="${W - pR}" y2="${pT + ph}" stroke="rgba(148,163,184,0.28)"/>
        <path d="${pathOf(IGE_PTS, (d) => sx1(d.hR), (d) => sy1(d.cb1))}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="5 4"/>
        <path d="${pathOf(IGE_PTS, (d) => sx1(d.hR), (d) => sy1(d.cb23))}" fill="none" stroke="#f59e0b" stroke-width="2.1" stroke-dasharray="6 3"/>
        <path d="${pathOf(IGE_PTS, (d) => sx1(d.hR), (d) => sy1(d.pwr))}" fill="none" stroke="#34d399" stroke-width="2.4"/>
        <path d="${pathOf(IGE_PTS, (d) => sx1(d.hR), (d) => sy1(d.om))}" fill="none" stroke="#38bdf8" stroke-width="2.6"/>
        ${IGE_PTS.map((d) => `<circle cx="${sx1(d.hR).toFixed(1)}" cy="${sy1(d.om).toFixed(1)}" r="4.5" fill="#38bdf8" stroke="${SURFACE}" stroke-width="1.8"/><circle cx="${sx1(d.hR).toFixed(1)}" cy="${sy1(d.pwr).toFixed(1)}" r="4.1" fill="#34d399" stroke="${SURFACE}" stroke-width="1.6"/>`).join('')}
        <polygon points="${sx1(0.50).toFixed(1)},${(sy1(1.159) - 6).toFixed(1)} ${(sx1(0.50) + 6).toFixed(1)},${sy1(1.159).toFixed(1)} ${sx1(0.50).toFixed(1)},${(sy1(1.159) + 6).toFixed(1)} ${(sx1(0.50) - 6).toFixed(1)},${sy1(1.159).toFixed(1)}" fill="#fde047" stroke="${SURFACE}" stroke-width="1.6"/>
        <text x="${(sx1(0.50) + 10).toFixed(1)}" y="${(sy1(1.169) - 10).toFixed(1)}" fill="#7dd3fc" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">1.169 (FM 0.86 / 0.92)</text>
        <text x="${pL + pw / 2}" y="${H - 6}" text-anchor="middle" class="rotor-axis-title">Normalized Ground Height h / R</text>
      </svg>`;

      // SVG 2: Forward Flight Thrust & Moments vs Advance Ratio mu
      const sx2 = (v) => pL + ((v + 0.01) / 0.22) * pw;
      const sy2T = (v) => pT + (1 - (v - 360) / 190) * ph; // 360..550 N
      const sy2M = (v) => pT + (1 - (v - 0) / 80) * ph;    // 0..80 Nm (right axis)
      const yT2 = [380, 420, 460, 500, 540];
      const xT2 = [0.00, 0.05, 0.10, 0.15, 0.20];
      const cplPts = FF_PTS.filter((d) => d.cplT !== undefined);

      const svg2 = `<svg class="rotor-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Forward Flight Thrust and Hub Moments vs Advance Ratio">
        ${yT2.map((y) => `<line x1="${pL}" y1="${sy2T(y).toFixed(1)}" x2="${W - 44}" y2="${sy2T(y).toFixed(1)}" stroke="rgba(148,163,184,0.13)" stroke-width="1"/><text x="${pL - 9}" y="${(sy2T(y) + 3.5).toFixed(1)}" text-anchor="end" class="rotor-tick">${y}</text>`).join('')}
        ${[0, 20, 40, 60, 80].map((m) => `<text x="${W - 38}" y="${(sy2M(m) + 3.5).toFixed(1)}" text-anchor="start" fill="#f59e0b" font-family="JetBrains Mono, monospace" font-size="10">${m}</text>`).join('')}
        ${xT2.map((x) => `<line x1="${sx2(x).toFixed(1)}" y1="${pT + ph}" x2="${sx2(x).toFixed(1)}" y2="${pT + ph + 4}" stroke="rgba(148,163,184,0.3)"/><text x="${sx2(x).toFixed(1)}" y="${pT + ph + 17}" text-anchor="middle" class="rotor-tick">${x.toFixed(2)}</text>`).join('')}
        <line x1="${pL}" y1="${pT + ph}" x2="${W - 44}" y2="${pT + ph}" stroke="rgba(148,163,184,0.28)"/>
        <path d="${pathOf(FF_PTS, (d) => sx2(d.mu), (d) => sy2T(d.ogeT))}" fill="none" stroke="#38bdf8" stroke-width="2.6"/>
        <path d="${pathOf(FF_PTS, (d) => sx2(d.mu), (d) => sy2M(d.mx))}" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="6 3"/>
        <path d="${pathOf(FF_PTS, (d) => sx2(d.mu), (d) => sy2M(d.my))}" fill="none" stroke="#ec4899" stroke-width="2.2"/>
        ${FF_PTS.map((d) => `<circle cx="${sx2(d.mu).toFixed(1)}" cy="${sy2T(d.ogeT).toFixed(1)}" r="4.5" fill="#38bdf8" stroke="${SURFACE}" stroke-width="1.8"/><rect x="${(sx2(d.mu) - 3.5).toFixed(1)}" y="${(sy2M(d.mx) - 3.5).toFixed(1)}" width="7" height="7" rx="1" fill="#f59e0b" stroke="${SURFACE}" stroke-width="1.4"/><circle cx="${sx2(d.mu).toFixed(1)}" cy="${sy2M(d.my).toFixed(1)}" r="3.8" fill="#ec4899" stroke="${SURFACE}" stroke-width="1.5"/>`).join('')}
        ${cplPts.map((d) => `<polygon points="${sx2(d.mu).toFixed(1)},${(sy2T(d.cplT) - 6).toFixed(1)} ${(sx2(d.mu) + 6).toFixed(1)},${sy2T(d.cplT).toFixed(1)} ${sx2(d.mu).toFixed(1)},${(sy2T(d.cplT) + 6).toFixed(1)} ${(sx2(d.mu) - 6).toFixed(1)},${sy2T(d.cplT).toFixed(1)}" fill="#34d399" stroke="${SURFACE}" stroke-width="1.5"/><circle cx="${sx2(d.mu).toFixed(1)}" cy="${sy2M(d.cplMy).toFixed(1)}" r="4.8" fill="none" stroke="#34d399" stroke-width="2"/>`).join('')}
        <text x="${(sx2(0.05) + 8).toFixed(1)}" y="${(sy2M(7.66) - 6).toFixed(1)}" fill="#6ee7b7" font-family="JetBrains Mono, monospace" font-size="9.8">Cpl M_y=+7.7 N·m</text>
        <text x="${(sx2(0.20) - 94).toFixed(1)}" y="${(sy2T(525.96) - 8).toFixed(1)}" fill="#7dd3fc" font-family="JetBrains Mono, monospace" font-size="10.2" font-weight="700">526.0 N (+36.7%)</text>
        <text x="${pL + pw / 2}" y="${H - 6}" text-anchor="middle" class="rotor-axis-title">Forward-Flight Advance Ratio μ  (Left: T [N] · Right: |M_x|, M_y [N·m])</text>
      </svg>`;

      grid.appendChild(
        makeCard(
          'IGE Hover Thrust Ratio T / T₀',
          'h/R=0.50: +16.9% · FM 0.86–0.92',
          [
            { n: 'CoolLBM (Const Ω)', c: '#38bdf8' },
            { n: 'CoolLBM (Const P)', c: '#34d399' },
            { n: '2 mm Fine', c: '#fde047' },
            { n: 'Cheeseman–Bennett (−2/3)', c: '#f59e0b', dash: true },
            { n: 'CB (−1)', c: '#94a3b8', dash: true },
          ],
          svg1
        )
      );
      grid.appendChild(
        makeCard(
          'Forward Flight & Coupled IGE',
          'μ=0.20: 526 N (+36.7%)',
          [
            { n: 'OGE Thrust T (N)', c: '#38bdf8' },
            { n: 'Cpl IGE+FF (h/R=0.75)', c: '#34d399' },
            { n: 'Roll |M_x| (N·m)', c: '#f59e0b', dash: true },
            { n: 'Pitch M_y (N·m)', c: '#ec4899' },
          ],
          svg2
        )
      );
      return grid;
    }

    function renderRotorStage(animate = true) {
      rotorValStage.textContent = '';
      activePlots = [];
      activeHoverIdx = null;

      if (activeRotorMode === 'ige_ff') {
        const igeGrid = buildIgeFfView();
        if (!animate) igeGrid.style.animation = 'none';
        rotorValStage.appendChild(igeGrid);
        if (rotorValFootnote) {
          rotorValFootnote.textContent =
            '19-case NS62 full-envelope campaign (1500 RPM, H100 + GH200): IGE constant-power thrust augmentation tracks Cheeseman–Bennett closely while resolving fountain recirculation at h/R = 0.50 (2 mm fine: FM = 0.924); in coupled IGE+FF (h/R = 0.75), horseshoe-vortex impingement suppresses nose-up pitch M_y to +7.66 N·m at μ = 0.05 before recovering to +32.95 N·m at μ = 0.10.';
        }
        return;
      }

      if (activeRotorMode === 'table') {
        const tableWrap = buildTableView();
        if (!animate) tableWrap.style.animation = 'none';
        rotorValStage.appendChild(tableWrap);
        if (rotorValFootnote) {
          rotorValFootnote.textContent =
            'Rev 4–8 steady means at 3 mm (157.7M cells) and Rev 3–6 at 2 mm (470.5M cells), zero case-specific tuning. *2 mm ΔT shown vs Aerocae LBM (+3.96% vs STAR-CCM+); 10-rev 1500 RPM steady mean T = 384.6 N (+0.02% vs STAR-CCM+).';
        }
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'rotor-plot-grid';
      if (!animate) grid.style.animation = 'none';

      const specs =
        activeRotorMode === 'curves'
          ? [
              {
                key: 'thrust',
                title: 'Hover Thrust T (N)',
                metric: 'Mean |ΔT| = 0.82% vs STAR-CCM+',
                field: 'T',
                yMin: 0,
                yMax: 1000,
                yTicks: [0, 200, 400, 600, 800, 1000],
                formatTick: (v) => v.toLocaleString('en-US'),
                formatVal: (v) => `${v.toFixed(1)} N`,
                areaWash: true,
              },
              {
                key: 'torque',
                title: 'Hover Torque Q (N·m)',
                metric: '1500 RPM: +1.31% vs STAR-CCM+',
                field: 'Q',
                yMin: 0,
                yMax: 80,
                yTicks: [0, 20, 40, 60, 80],
                formatTick: (v) => String(v),
                formatVal: (v) => `${v.toFixed(2)} N·m`,
                areaWash: true,
              },
            ]
          : [
              {
                key: 'devT',
                title: 'Thrust Deviation ΔT vs STAR-CCM+ (%)',
                metric: 'All 6 speeds inside ±2% band',
                field: 'dT',
                yMin: -4,
                yMax: 12,
                yTicks: [-4, 0, 4, 8, 12],
                zeroLine: true,
                band: [-2, 2],
                bandLabel: '±2% band',
                formatTick: (v) => (v > 0 ? `+${v}%` : v < 0 ? `−${Math.abs(v)}%` : '0%'),
                formatVal: (v) => fmtSigned(v, 2),
                areaWash: false,
              },
              {
                key: 'fm',
                title: 'Hover Figure of Merit (FM)',
                metric: '0.696–0.709 (3 mm) · 0.740 (2 mm)',
                field: 'FM',
                yMin: 0.64,
                yMax: 0.92,
                yTicks: [0.65, 0.7, 0.75, 0.8, 0.85, 0.9],
                formatTick: (v) => v.toFixed(2),
                formatVal: (v) => v.toFixed(3),
                areaWash: false,
              },
            ];

      specs.forEach((spec) => {
        const plot = buildInteractivePlot(spec);
        activePlots.push(plot);
        grid.appendChild(plot.card);
      });

      rotorValStage.appendChild(grid);

      if (rotorValFootnote) {
        rotorValFootnote.textContent =
          activeRotorMode === 'curves'
            ? 'Hover any RPM column to inspect synchronized solver readouts; click legend chips to isolate curves. Above 1750 RPM, experimental thrust rises above all rigid-blade CFD solvers due to blade aeroelastic pitch-up.'
            : 'All six CoolLBM 3 mm speeds stay within ±1.9% of STAR-CCM+ FVM-LES (0.82% mean |ΔT|); refining to 2 mm lifts hover Figure of Merit from 0.705 to 0.740 toward experiment (0.765).';
      }
    }

    rotorValTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === activeRotorMode) return;
        activeRotorMode = nextMode;
        rotorValTabs.forEach((b) => {
          const active = b.dataset.mode === activeRotorMode;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderLegend();
        renderRotorStage(true);
      });
    });

    document.addEventListener('click', (e) => {
      if (activeHoverIdx !== null && !rotorValStage.contains(e.target)) {
        setSyncedHover(null);
      }
    });

    renderLegend();
    renderRotorStage(false);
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
    {
      id: '13',
      cat: 'viz',
      catLabel: '3D Fields & Reports',
      title: 'Aeroacoustics: Open-Wake Permeable FW-H & Directivity',
      shortTitle: 'Aeroacoustics FW-H',
      src: 'assets/images/coollbm-ui-13-acoustics-fwh.webp?v=20261229d',
      desc: 'GPU source-time-dominant convective Form 1C FW-H control surface with wake-crossing face omission, near-field 24-microphone ring, 36-observer far-field directivity ring, and automated Welch PSD / 1/3-octave / OASPL post-processing.',
    },
    {
      id: '14',
      cat: 'setup',
      catLabel: 'Setup & Physics',
      title: 'Rotating Machinery Aeroacoustics (Moving Farassat 1A)',
      shortTitle: 'Rotating FW-H & LRF',
      src: 'assets/images/coollbm-ui-14-rotating-fwh.webp?v=20261229d',
      desc: 'Direct LRF zone and rotating-body linking with automatic RPM, axis, and spin-up ramp inheritance, 3D rotation-axis overlay, co-rotating cylindrical permeable FW-H surface, and static/co-rotating near-field probes.',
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
          resetUiAutoplay();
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

    let isUiHovered = false;
    let isUiVisible = true;
    let uiAutoplayTimer = null;
    const lbmUiShowcaseEl = document.querySelector('#coollbm-desktop .ui-showcase-stage');

    function resetUiAutoplay() {
      if (prefersReducedMotion) return;
      clearInterval(uiAutoplayTimer);
      uiAutoplayTimer = setInterval(() => {
        if (isUiHovered || !isUiVisible || document.hidden) return;
        if (lightbox && lightbox.classList.contains('open')) return;
        const items = getFilteredUiItems(activeUiCat);
        if (items.length <= 1) return;
        stepLbmUi(1);
      }, 5000);
    }

    lbmUiFilters.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.cat === activeUiCat) return;
        lbmUiFilters.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderLbmUiGrid(btn.dataset.cat, true);
        resetUiAutoplay();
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

    if (lbmUiPrevBtn) lbmUiPrevBtn.addEventListener('click', () => { stepLbmUi(-1); resetUiAutoplay(); });
    if (lbmUiNextBtn) lbmUiNextBtn.addEventListener('click', () => { stepLbmUi(1); resetUiAutoplay(); });

    if (lbmUiViewport) {
      const uiPrevOverlay = document.createElement('button');
      uiPrevOverlay.type = 'button';
      uiPrevOverlay.className = 'gallery-arrow gallery-arrow-prev light-overlay';
      uiPrevOverlay.setAttribute('aria-label', 'Previous Desktop view');
      uiPrevOverlay.innerHTML = ARROW_PREV_SVG;
      uiPrevOverlay.addEventListener('click', (e) => {
        e.stopPropagation();
        stepLbmUi(-1);
        resetUiAutoplay();
      });

      const uiNextOverlay = document.createElement('button');
      uiNextOverlay.type = 'button';
      uiNextOverlay.className = 'gallery-arrow gallery-arrow-next light-overlay';
      uiNextOverlay.setAttribute('aria-label', 'Next Desktop view');
      uiNextOverlay.innerHTML = ARROW_NEXT_SVG;
      uiNextOverlay.addEventListener('click', (e) => {
        e.stopPropagation();
        stepLbmUi(1);
        resetUiAutoplay();
      });

      lbmUiViewport.appendChild(uiPrevOverlay);
      lbmUiViewport.appendChild(uiNextOverlay);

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

    if (lbmUiShowcaseEl) {
      lbmUiShowcaseEl.addEventListener('mouseenter', () => { isUiHovered = true; });
      lbmUiShowcaseEl.addEventListener('mouseleave', () => { isUiHovered = false; });
      lbmUiShowcaseEl.addEventListener('focusin', () => { isUiHovered = true; });
      lbmUiShowcaseEl.addEventListener('focusout', () => { isUiHovered = false; });
      const uiVisObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => { isUiVisible = entry.isIntersecting; });
        },
        { threshold: 0.1 }
      );
      uiVisObserver.observe(lbmUiShowcaseEl);
    }

    renderLbmUiGrid('all', false);
    resetUiAutoplay();

    if (lbmUiStageBar) {
      registerHeightLock(() => {
        const savedId = activeUiId;
        measureMaxHeight(
          lbmUiStageBar,
          LBM_UI_VIEWS,
          (v) => {
            if (lbmUiHeroMeta) lbmUiHeroMeta.textContent = `${v.id} / ${LBM_UI_VIEWS.length} · ${v.catLabel}`;
            if (lbmUiHeroTitle) lbmUiHeroTitle.textContent = v.title;
            if (lbmUiHeroDesc) lbmUiHeroDesc.textContent = v.desc;
          },
          () => selectLbmUiView(savedId, false)
        );
      });
    }
  }

  /* ------------------------------------------------------------------------
     11C. CoolAtmos Interactive Benchmarks, Storm Validation SVG & Studio UI
     ------------------------------------------------------------------------ */
  const ATMOS_BENCH = {
    throughput: {
      footnote:
        'Directly measured on 1× NVIDIA GH200 120 GB (Arrhenius HPC) with zero host-device loop transfers (0 H2D/D2H per step). Sharp-interface SDF delivers 988.5 MLUPS — retaining 91% of flat-grid speed while outperforming terrain-following shifted coordinates by 2.24×.',
      rows: [
        {
          label: '1× GH200 · Dry Flat (256²×96)',
          pct: 100,
          valueText: '1,084.4 MLUPS',
          inside: '0 H2D/D2H',
          gradient: 'linear-gradient(90deg, #7c3aed, #a78bfa, #38bdf8)',
          valColor: '#ddd6fe',
        },
        {
          label: '1× GH200 · Dry Flat (384²×160)',
          pct: 95,
          valueText: '1,035.2 MLUPS',
          inside: '23.6M cells',
          gradient: 'linear-gradient(90deg, #6d28d9, #8b5cf6)',
          valColor: '#c4b5fd',
        },
        {
          label: '1× GH200 · Sharp SDF (256²×96)',
          pct: 91,
          valueText: '988.5 MLUPS',
          inside: '2.24× shifted',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: '1× GH200 · Sharp SDF (512²×256)',
          pct: 82,
          valueText: '889.7 MLUPS',
          inside: '67.1M cells',
          gradient: 'linear-gradient(90deg, #0369a1, #38bdf8)',
          valColor: '#bae6fd',
        },
        {
          label: '1× GH200 · Shifted (256²×96)',
          pct: 41,
          valueText: '440.7 MLUPS',
          inside: '2.24× slower',
          muted: true,
          valColor: '#94a3b8',
        },
        {
          label: '1× GH200 · Full M2M (256²×96)',
          pct: 24,
          valueText: '255.2 MLUPS',
          inside: '10-sp cloud',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
      ],
    },
    terrain: {
      footnote:
        'Full 3D moist mixed-phase (Morrison-2M + buoyant LES) stress tests over a 2.0 km 37° alpine double-ridge (3600 s) and 1.5 km 75° vertical cliff escarpment (1800 s). Sharp-interface SDF maintains zero pressure inversions and 10⁻¹⁰–10⁻¹¹ closed-domain dry-mass balance without vertical filtering.',
      rows: [
        {
          label: 'Sharp SDF · 37° Alpine (Closed)',
          pct: 100,
          valueText: '44.8 MLUPS',
          inside: '0 Inv · 2.7e-10',
          gradient: 'linear-gradient(90deg, #7c3aed, #a78bfa, #38bdf8)',
          valColor: '#ddd6fe',
        },
        {
          label: 'Sharp SDF · 75° Cliff (Free-Slip)',
          pct: 94,
          valueText: '41.9 MLUPS',
          inside: '0 Faults · 1800s',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: 'Sharp SDF · 75° Cliff + IBM-MOST',
          pct: 88,
          valueText: '39.6 MLUPS',
          inside: '0 Faults · Wall',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: 'Shifted Coords · 37° Alpine',
          pct: 63,
          valueText: '28.3 MLUPS',
          inside: 'Filtered',
          muted: true,
          valColor: '#94a3b8',
        },
        {
          label: 'Shifted Coords · 75° Cliff',
          pct: 12,
          valueText: 'Diverged (NaN)',
          inside: '< 5 min',
          gradient: 'linear-gradient(90deg, #991b1b, #ef4444)',
          valColor: '#fca5a5',
        },
      ],
    },
    scaling: {
      footnote:
        'Single-GPU 1× GH200 120 GB fits up to 268.4M dry cells (1024²×256) and 151.0M full 10-species Morrison-2M cloud cells (768²×256) with 0 H2D/D2H loop transfers, paired with bitwise-exact Y-slab multi-GPU MPI scaling across workstations and clusters.',
      rows: [
        {
          label: '1× GH200 · 268M Dry (1024²×256)',
          pct: 100,
          valueText: '597.2 MLUPS',
          inside: '268M · 0 H2D',
          gradient: 'linear-gradient(90deg, #7c3aed, #a78bfa, #38bdf8)',
          valColor: '#ddd6fe',
        },
        {
          label: '1× GH200 · 205M Dry (896²×256)',
          pct: 84,
          valueText: '683.7 MLUPS',
          inside: '205M cells',
          gradient: 'linear-gradient(90deg, #6d28d9, #8b5cf6)',
          valColor: '#c4b5fd',
        },
        {
          label: '1× GH200 · 151M Cloud (768²×256)',
          pct: 66,
          valueText: '204.4 MLUPS',
          inside: '151M 10-sp',
          gradient: 'linear-gradient(90deg, #059669, #34d399)',
          valColor: '#6ee7b7',
        },
        {
          label: '1× GH200 · 67M Cloud (512²×256)',
          pct: 48,
          valueText: '227.2 MLUPS',
          inside: '67M 10-sp',
          gradient: 'linear-gradient(90deg, #0d9488, #2dd4bf)',
          valColor: '#99f6e4',
        },
        {
          label: '2× 2080 Ti MPI · Sharp SDF',
          pct: 36,
          valueText: '271.7 MLUPS',
          inside: '1.66× · 82.8%',
          gradient: 'linear-gradient(90deg, #0284c7, #38bdf8)',
          valColor: '#7dd3fc',
        },
        {
          label: '2× 2080 Ti MPI · Moist M2M',
          pct: 22,
          valueText: '70.6 MLUPS',
          inside: '1.49× bitwise',
          gradient: 'linear-gradient(90deg, #d97706, #fbbf24)',
          valColor: '#fcd34d',
        },
      ],
    },
  };

  wireBenchChart(
    '#atmosBenchTabs .seg-btn',
    document.getElementById('atmosBenchChart'),
    document.getElementById('atmosBenchFootnote'),
    ATMOS_BENCH,
    'throughput'
  );

  // Synchronized Interactive Storm Validation SVG + 5-Tier Matrix (#coolatmos-storm-validation)
  const atmosValStage = document.getElementById('atmosValStage');
  const atmosValLegend = document.getElementById('atmosValLegend');
  const atmosValFootnote = document.getElementById('atmosValFootnote');
  const atmosValTabs = document.querySelectorAll('#atmosValTabs .seg-btn');

  if (atmosValStage) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const SURFACE = '#0b1224';

    const KSLC_PTS = [
      { x: 14, lbl: '23:14Z', obsU: 3.60, obsT: 0.56, t5U: 3.02, t5T: 0.01, t4U: 3.01, t4T: 0.00, t3U: 3.43, t3T: -0.06, t2U: 3.23, t2T: -0.07 },
      { x: 16, lbl: '23:16Z', obsU: 3.09, obsT: 0.00, t5U: 3.00, t5T: 0.01, t4U: 3.00, t4T: 0.00, t3U: 3.82, t3T: -0.11, t2U: 3.23, t2T: -0.08 },
      { x: 18, lbl: '23:18Z', obsU: 4.12, obsT: 0.00, t5U: 3.02, t5T: 0.01, t4U: 2.99, t4T: 0.00, t3U: 5.20, t3T: -0.26, t2U: 3.23, t2T: -0.08 },
      { x: 20, lbl: '23:20Z', obsU: 5.66, obsT: 0.00, t5U: 3.09, t5T: 0.01, t4U: 3.02, t4T: 0.00, t3U: 13.67, t3T: -2.47, t2U: 3.23, t2T: -0.08 },
      { x: 22, lbl: '23:22Z', obsU: 4.63, obsT: 0.00, t5U: 3.20, t5T: 0.00, t4U: 3.07, t4T: -0.01, t3U: 18.69, t3T: -1.45, t2U: 3.23, t2T: -0.09 },
      { x: 24, lbl: '23:24Z', obsU: 4.63, obsT: 0.00, t5U: 3.34, t5T: -0.02, t4U: 3.13, t4T: -0.02, t3U: 18.39, t3T: -1.91, t2U: 3.23, t2T: -0.09 },
      { x: 26, lbl: '23:26Z', obsU: 6.17, obsT: 0.00, t5U: 3.59, t5T: -0.07, t4U: 3.21, t4T: -0.04, t3U: 20.33, t3T: -2.34, t2U: 3.23, t2T: -0.10 },
      { x: 28, lbl: '23:28Z', obsU: 13.89, obsT: -0.55, t5U: 6.42, t5T: -0.42, t4U: 3.29, t4T: -0.06, t3U: 18.67, t3T: -2.72, t2U: 3.23, t2T: -0.10 },
      { x: 30, lbl: '23:30Z', obsU: 10.29, obsT: -2.22, t5U: 12.50, t5T: -1.48, t4U: 3.33, t4T: -0.09, t3U: 17.42, t3T: -2.64, t2U: 3.23, t2T: -0.10 },
      { x: 32, lbl: '23:32Z', obsU: 11.83, obsT: -2.78, t5U: 14.22, t5T: -2.49, t4U: 3.20, t4T: -0.16, t3U: 16.86, t3T: -2.96, t2U: 3.23, t2T: -0.11 },
      { x: 34, lbl: '23:34Z', obsU: 13.89, obsT: -3.33, t5U: 17.10, t5T: -1.98, t4U: 6.37, t4T: -1.29, t3U: 16.07, t3T: -3.27, t2U: 3.23, t2T: -0.11 },
      { x: 36, lbl: '23:36Z', obsU: 16.98, obsT: -2.78, t5U: 17.90, t5T: -3.14, t4U: 11.98, t4T: -2.66, t3U: 12.37, t3T: -2.56, t2U: 3.23, t2T: -0.12 },
      { x: 38, lbl: '23:38Z', obsU: 16.46, obsT: -2.22, t5U: 19.95, t5T: -3.61, t4U: 13.78, t4T: -1.55, t3U: 11.25, t3T: -2.84, t2U: 3.24, t2T: -0.12 },
      { x: 40, lbl: '23:40Z', obsU: 13.38, obsT: -2.22, t5U: 18.52, t5T: -3.44, t4U: 13.43, t4T: -1.58, t3U: 9.85, t3T: -2.43, t2U: 3.24, t2T: -0.12 },
      { x: 42, lbl: '23:42Z', obsU: 13.89, obsT: -2.78, t5U: 14.77, t5T: -2.16, t4U: 14.15, t4T: -1.90, t3U: 10.68, t3T: -2.38, t2U: 3.23, t2T: -0.13 },
      { x: 44, lbl: '23:44Z', obsU: 11.83, obsT: -3.33, t5U: 11.15, t5T: -3.19, t4U: 12.51, t4T: -1.45, t3U: 9.27, t3T: -1.63, t2U: 3.24, t2T: -0.13 },
      { x: 46, lbl: '23:46Z', obsU: 8.75, obsT: -2.78, t5U: 9.83, t5T: -3.59, t4U: 10.77, t4T: -1.73, t3U: 5.78, t3T: -1.43, t2U: 3.23, t2T: -0.14 },
      { x: 48, lbl: '23:48Z', obsU: 7.72, obsT: -2.78, t5U: 8.62, t5T: -2.52, t4U: 9.36, t4T: -2.13, t3U: 7.10, t3T: -2.02, t2U: 3.24, t2T: -0.13 },
      { x: 50, lbl: '23:50Z', obsU: 5.66, obsT: -2.22, t5U: 5.30, t5T: -1.39, t4U: 7.24, t4T: -1.93, t3U: 14.60, t3T: -4.05, t2U: 3.23, t2T: -0.15 },
      { x: 52, lbl: '23:52Z', obsU: 3.09, obsT: -2.22, t5U: 2.53, t5T: -1.43, t4U: 5.43, t4T: -1.38, t3U: 11.47, t3T: -3.88, t2U: 3.24, t2T: -0.14 },
    ];

    const BJ_PTS = [
      { x: 0, lbl: '0 s', t5U: 6.88, t5T: 0.00, t4U: 6.88, t4T: 0.00, t3U: 6.88, t3T: 0.00, t2U: 6.88, t2T: 0.00 },
      { x: 60, lbl: '60 s', t5U: 7.64, t5T: -0.08, t4U: 7.64, t4T: -0.08, t3U: 7.63, t3T: -0.08, t2U: 7.59, t2T: -0.17 },
      { x: 120, lbl: '120 s', t5U: 7.51, t5T: -0.11, t4U: 7.51, t4T: -0.11, t3U: 7.49, t3T: -0.11, t2U: 7.54, t2T: -0.17 },
      { x: 180, lbl: '180 s', t5U: 7.69, t5T: -0.11, t4U: 7.71, t4T: -0.11, t3U: 7.60, t3T: -0.11, t2U: 7.82, t2T: -0.18 },
      { x: 240, lbl: '240 s', t5U: 7.89, t5T: -0.17, t4U: 7.99, t4T: -0.25, t3U: 7.55, t3T: -0.16, t2U: 7.72, t2T: -0.18 },
      { x: 270, lbl: '270 s', t5U: 8.33, t5T: -0.51, t4U: 8.51, t4T: -0.59, t3U: 7.84, t3T: -0.20, t2U: 7.71, t2T: -0.18 },
      { x: 300, lbl: '300 s', t5U: 9.02, t5T: -0.95, t4U: 9.18, t4T: -0.76, t3U: 8.18, t3T: -0.25, t2U: 7.73, t2T: -0.20 },
      { x: 330, lbl: '330 s', t5U: 9.98, t5T: -1.37, t4U: 9.81, t4T: -0.84, t3U: 9.25, t3T: -0.26, t2U: 7.82, t2T: -0.22 },
      { x: 360, lbl: '360 s', t5U: 11.25, t5T: -2.29, t4U: 10.42, t4T: -0.89, t3U: 12.38, t3T: -0.96, t2U: 7.84, t2T: -0.23 },
      { x: 390, lbl: '390 s', t5U: 13.55, t5T: -2.91, t4U: 11.06, t4T: -1.43, t3U: 22.87, t3T: -11.28, t2U: 7.98, t2T: -0.24 },
      { x: 420, lbl: '420 s', t5U: 16.98, t5T: -2.79, t4U: 12.36, t4T: -1.45, t3U: 25.65, t3T: -15.71, t2U: 8.09, t2T: -0.25 },
      { x: 450, lbl: '450 s', t5U: 16.59, t5T: -2.77, t4U: 14.34, t4T: -1.33, t3U: 30.40, t3T: -14.71, t2U: 8.20, t2T: -0.25 },
      { x: 480, lbl: '480 s', t5U: 16.23, t5T: -2.76, t4U: 13.08, t4T: -1.38, t3U: 28.77, t3T: -14.98, t2U: 8.22, t2T: -0.27 },
      { x: 510, lbl: '510 s', t5U: 13.86, t5T: -2.76, t4U: 11.95, t4T: -1.32, t3U: 23.48, t3T: -13.67, t2U: 8.34, t2T: -0.28 },
      { x: 540, lbl: '540 s', t5U: 11.82, t5T: -2.71, t4U: 10.59, t4T: -1.34, t3U: 25.41, t3T: -10.80, t2U: 8.44, t2T: -0.29 },
      { x: 570, lbl: '570 s', t5U: 10.22, t5T: -2.59, t4U: 9.64, t4T: -1.32, t3U: 22.42, t3T: -8.66, t2U: 8.60, t2T: -0.29 },
      { x: 600, lbl: '600 s', t5U: 10.01, t5T: -2.54, t4U: 9.76, t4T: -1.28, t3U: 21.04, t3T: -7.52, t2U: 8.75, t2T: -0.29 },
    ];

    const ATMOS_SERIES = [
      { id: 'obs', label: 'NOAA 1-min ASOS Obs', short: 'NOAA Obs', color: '#f8fafc', dash: '', strokeWidth: 2.3, kslcOnly: true },
      { id: 't5', label: 'CoolAtmos Mixed-Phase (T5)', short: 'Mixed-Phase T5', color: '#a78bfa', dash: '', strokeWidth: 2.6 },
      { id: 't4', label: 'Warm Rain Only (T4)', short: 'Warm Rain T4', color: '#34d399', dash: '5 3', strokeWidth: 2.0 },
      { id: 't3', label: 'Reversible Moist (T3)', short: 'Rev. Moist T3', color: '#38bdf8', dash: '2.5 3', strokeWidth: 1.9 },
      { id: 't2', label: 'Dry Thermal CFD (T2)', short: 'Dry CFD T2', color: '#94a3b8', dash: '6 4', strokeWidth: 1.8 },
    ];

    const visSeries = new Set(ATMOS_SERIES.map((s) => s.id));
    let activeMode = 'kslc';
    let plots = [];
    let hoverIdx = null;

    function svgEl(tag, attrs = {}) {
      const el = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) el.setAttribute(k, String(v));
      });
      return el;
    }

    function setHover(idx) {
      hoverIdx = idx;
      plots.forEach((p) => p.updateHover(idx));
    }

    function renderLegend() {
      if (!atmosValLegend) return;
      atmosValLegend.hidden = activeMode === 'table';
      atmosValLegend.textContent = '';
      ATMOS_SERIES.forEach((s) => {
        if (activeMode === 'beijing' && s.kslcOnly) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rotor-legend-btn';
        btn.setAttribute('aria-pressed', String(visSeries.has(s.id)));
        const sw = svgEl('svg', { viewBox: '0 0 24 12', class: 'rotor-legend-swatch', 'aria-hidden': 'true' });
        sw.appendChild(svgEl('line', { x1: 1, y1: 6, x2: 23, y2: 6, stroke: s.color, 'stroke-width': s.strokeWidth, 'stroke-linecap': 'round', 'stroke-dasharray': s.dash || null }));
        btn.appendChild(sw);
        const sp = document.createElement('span');
        sp.textContent = s.label;
        btn.appendChild(sp);
        btn.addEventListener('click', () => {
          if (visSeries.has(s.id)) {
            if (visSeries.size <= 1) ATMOS_SERIES.forEach((it) => visSeries.add(it.id));
            else visSeries.delete(s.id);
          } else {
            visSeries.add(s.id);
          }
          renderLegend();
          renderStage(false);
        });
        atmosValLegend.appendChild(btn);
      });
    }

    function buildCurvePlot(cfg, dataPts, activeSeries) {
      const W = 540, H = 305, padL = 54, padR = 18, padT = 16, padB = 40;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const xScale = (xv) => padL + ((xv - cfg.xMin) / (cfg.xMax - cfg.xMin)) * plotW;
      const yScale = (yv) => padT + (1 - (yv - cfg.yMin) / (cfg.yMax - cfg.yMin)) * plotH;

      const card = document.createElement('div');
      card.className = 'rotor-plot-card';
      const head = document.createElement('div');
      head.className = 'rotor-plot-head';
      head.innerHTML = `<h4 class="rotor-plot-title">${cfg.title}</h4><span class="rotor-plot-metric">${cfg.metric}</span>`;
      card.appendChild(head);

      const wrap = document.createElement('div');
      wrap.className = 'rotor-svg-wrap';
      const svg = svgEl('svg', { class: 'rotor-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': cfg.title });

      cfg.yTicks.forEach((tk) => {
        const yy = yScale(tk);
        svg.appendChild(svgEl('line', { x1: padL, y1: yy.toFixed(1), x2: padL + plotW, y2: yy.toFixed(1), stroke: tk === 0 ? 'rgba(148,163,184,0.34)' : 'rgba(148,163,184,0.12)', 'stroke-width': 1 }));
        const t = svgEl('text', { x: padL - 8, y: (yy + 3.5).toFixed(1), 'text-anchor': 'end', class: 'rotor-tick' });
        t.textContent = cfg.fmtY(tk);
        svg.appendChild(t);
      });
      cfg.xTicks.forEach((tk) => {
        const xx = xScale(tk.val);
        svg.appendChild(svgEl('line', { x1: xx.toFixed(1), y1: padT, x2: xx.toFixed(1), y2: padT + plotH, stroke: 'rgba(148,163,184,0.08)', 'stroke-width': 1 }));
        const t = svgEl('text', { x: xx.toFixed(1), y: padT + plotH + 16, 'text-anchor': 'middle', class: 'rotor-tick' });
        t.textContent = tk.lbl;
        svg.appendChild(t);
      });

      if (cfg.refLine !== undefined) {
        const ry = yScale(cfg.refLine);
        svg.appendChild(svgEl('line', { x1: padL, y1: ry.toFixed(1), x2: padL + plotW, y2: ry.toFixed(1), stroke: '#94a3b8', 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }));
        const rl = svgEl('text', { x: padL + 6, y: (ry - 5).toFixed(1), class: 'rotor-band-label' });
        rl.textContent = cfg.refLabel;
        svg.appendChild(rl);
      }

      const hoverGuide = svgEl('line', { x1: 0, y1: padT, x2: 0, y2: padT + plotH, stroke: 'rgba(167,139,250,0.55)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', visibility: 'hidden' });
      svg.appendChild(hoverGuide);

      const dotNodes = {};
      activeSeries.forEach((s) => {
        if (!visSeries.has(s.id)) return;
        const field = `${s.id}${cfg.suffix}`;
        const dStr = dataPts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${xScale(pt.x).toFixed(1)},${yScale(pt[field]).toFixed(1)}`).join(' ');
        svg.appendChild(svgEl('path', { d: dStr, fill: 'none', stroke: s.color, 'stroke-width': s.strokeWidth, 'stroke-dasharray': s.dash || null, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
        const dot = svgEl('circle', { cx: 0, cy: 0, r: 4.5, fill: s.color, stroke: SURFACE, 'stroke-width': 2, visibility: 'hidden' });
        svg.appendChild(dot);
        dotNodes[s.id] = dot;
      });

      const colW = plotW / dataPts.length;
      dataPts.forEach((pt, idx) => {
        const hit = svgEl('rect', { x: (xScale(pt.x) - colW / 2).toFixed(1), y: padT, width: colW.toFixed(1), height: plotH, class: 'rotor-hit-col' });
        hit.addEventListener('mouseenter', () => setHover(idx));
        hit.addEventListener('click', () => setHover(hoverIdx === idx ? null : idx));
        svg.appendChild(hit);
      });
      svg.addEventListener('mouseleave', () => setHover(null));

      const tt = document.createElement('div');
      tt.className = 'rotor-tooltip';
      tt.hidden = true;
      wrap.appendChild(svg);
      wrap.appendChild(tt);
      card.appendChild(wrap);

      function updateHover(idx) {
        if (idx === null || !dataPts[idx]) {
          hoverGuide.setAttribute('visibility', 'hidden');
          Object.values(dotNodes).forEach((d) => d.setAttribute('visibility', 'hidden'));
          tt.hidden = true;
          return;
        }
        const pt = dataPts[idx];
        const xx = xScale(pt.x);
        hoverGuide.setAttribute('x1', xx.toFixed(1));
        hoverGuide.setAttribute('x2', xx.toFixed(1));
        hoverGuide.setAttribute('visibility', 'visible');
        let rowsHtml = '';
        activeSeries.forEach((s) => {
          if (!visSeries.has(s.id)) return;
          const val = pt[`${s.id}${cfg.suffix}`];
          const dot = dotNodes[s.id];
          if (dot) {
            dot.setAttribute('cx', xx.toFixed(1));
            dot.setAttribute('cy', yScale(val).toFixed(1));
            dot.setAttribute('visibility', 'visible');
          }
          rowsHtml += `<div class="rotor-tt-row"><span style="width:12px;height:3px;border-radius:2px;background:${s.color};display:inline-block;"></span><span class="rotor-tt-val">${cfg.fmtVal(val)}</span><span class="rotor-tt-name">${s.short}</span></div>`;
        });
        tt.innerHTML = `<div class="rotor-tt-head"><span>${pt.lbl}</span><span class="rotor-tt-tag">${cfg.unit}</span></div><div class="rotor-tt-rows">${rowsHtml}</div>`;
        tt.style.left = idx > dataPts.length * 0.55 ? '14px' : '';
        tt.style.right = idx > dataPts.length * 0.55 ? '' : '14px';
        tt.hidden = false;
      }

      return { card, updateHover };
    }

    function renderStage(animate = true) {
      atmosValStage.textContent = '';
      plots = [];
      hoverIdx = null;

      if (activeMode === 'table') {
        const wrap = document.createElement('div');
        wrap.className = 'rotor-table-wrap';
        if (!animate) wrap.style.animation = 'none';
        wrap.innerHTML = `
          <table class="rotor-val-table">
            <thead>
              <tr>
                <th>Physics Closure Tier</th>
                <th>KSLC U10 r / RMSE</th>
                <th>KSLC ΔT r / RMSE</th>
                <th>KSLC Virga</th>
                <th>Beijing Peak U</th>
                <th>Beijing min θ′</th>
                <th>Beijing Hazard Area</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>NOAA KSLC Obs / Beijing Obs</td>
                <td class="col-primary">17.0 / 25.7 m/s</td>
                <td class="col-primary">−3.33 K</td>
                <td class="col-primary">R− (23:38–42Z)</td>
                <td>17–28 m/s</td>
                <td>—</td>
                <td>Reference</td>
              </tr>
              <tr>
                <td>Tier 1–2 · Dry Fluid / Dry Thermal</td>
                <td>0.00 / 7.45 m/s</td>
                <td>0.00 / 1.98 K</td>
                <td>None</td>
                <td>7.3–8.8 m/s</td>
                <td>−0.29 K</td>
                <td>0.0% (Blind)</td>
              </tr>
              <tr>
                <td>Tier 3 · Reversible Moist (No Sed.)</td>
                <td>0.16 / 7.03 m/s</td>
                <td>0.54 / 1.39 K</td>
                <td>0.000 g/kg</td>
                <td>30.4 m/s</td>
                <td>−15.71 K</td>
                <td>22.5% (2.5× False Alarm)</td>
              </tr>
              <tr>
                <td>Tier 4 · Kessler Warm Rain (1M)</td>
                <td>0.66 / 4.30 m/s</td>
                <td>0.76 / 1.08 K</td>
                <td>0.054 g/kg</td>
                <td>14.3 m/s</td>
                <td>−1.45 K</td>
                <td>4.2% (−53% Missed)</td>
              </tr>
              <tr>
                <td class="col-primary">Tier 5 · CoolAtmos Mixed-Phase (2M)</td>
                <td class="col-primary">0.925 / 2.58 m/s</td>
                <td class="col-primary">0.834 / 0.80 K</td>
                <td class="col-primary">0.275 g/kg</td>
                <td class="col-primary">17.0 m/s</td>
                <td class="col-primary">−2.91 K</td>
                <td class="col-primary">9.0% (Physical Closure)</td>
              </tr>
            </tbody>
          </table>`;
        atmosValStage.appendChild(wrap);
        if (atmosValFootnote) {
          atmosValFootnote.textContent =
            'Zero-time-shift Salt Lake City International Airport (KSLC, 3 July 2023) validation driven solely by 4D NEXRAD radar aloft (z = 3.44–5.84 km, zero subcloud forcing), paired with 25 m building-resolved Beijing CBD (30 May 2024) severe-wind hazard area (Uh > 15 m/s or |w| > 3 m/s).';
        }
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'rotor-plot-grid';
      if (!animate) grid.style.animation = 'none';

      if (activeMode === 'kslc') {
        const sList = ATMOS_SERIES;
        const xTks = [14, 22, 30, 38, 46, 52].map((v) => ({ val: v, lbl: `23:${v}` }));
        plots.push(
          buildCurvePlot(
            { title: 'KSLC 10 m Wind Speed U10 (m/s)', metric: 'CoolAtmos T5: r = 0.925 · RMSE 2.58 m/s', suffix: 'U', xMin: 14, xMax: 52, yMin: 0, yMax: 24, yTicks: [0, 6, 12, 18, 24], xTicks: xTks, unit: 'm/s', fmtY: (v) => String(v), fmtVal: (v) => `${v.toFixed(1)} m/s` },
            KSLC_PTS, sList
          )
        );
        plots.push(
          buildCurvePlot(
            { title: 'KSLC Surface Cold-Pool Drop ΔT (K)', metric: 'CoolAtmos T5: r = 0.834 · RMSE 0.80 K', suffix: 'T', xMin: 14, xMax: 52, yMin: -5, yMax: 1, yTicks: [-5, -4, -3, -2, -1, 0, 1], xTicks: xTks, unit: 'K', fmtY: (v) => String(v), fmtVal: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)} K` },
            KSLC_PTS, sList
          )
        );
        if (atmosValFootnote) {
          atmosValFootnote.textContent =
            'Hover any UTC timestamp to inspect synchronized 10 m wind and temperature readouts; click legend pills to isolate physics tiers. Only full mixed-phase cloud physics captures exact arrival time, amplitude, and decay with zero time shift.';
        }
      } else {
        const sList = ATMOS_SERIES.filter((s) => !s.kslcOnly);
        const xTks = [0, 150, 300, 450, 600].map((v) => ({ val: v, lbl: `${v}s` }));
        plots.push(
          buildCurvePlot(
            { title: 'Beijing CBD Peak Low-Alt Gust (m/s)', metric: 'T5 17.0 m/s vs Dry 8.8 m/s & T3 30.4 m/s', suffix: 'U', xMin: 0, xMax: 600, yMin: 0, yMax: 34, yTicks: [0, 8, 16, 24, 32], xTicks: xTks, refLine: 9.7, refLabel: 'ERA5 10 m gust (9.7 m/s)', unit: 'm/s', fmtY: (v) => String(v), fmtVal: (v) => `${v.toFixed(1)} m/s` },
            BJ_PTS, sList
          )
        );
        plots.push(
          buildCurvePlot(
            { title: 'Beijing CBD Low-Alt Cold Pool min θ′ (K)', metric: 'T3 crashes to −15.7 K vs T5 −2.9 K', suffix: 'T', xMin: 0, xMax: 600, yMin: -17, yMax: 1, yTicks: [-16, -12, -8, -4, 0], xTicks: xTks, unit: 'K', fmtY: (v) => String(v), fmtVal: (v) => `${v.toFixed(2)} K` },
            BJ_PTS, sList
          )
        );
        if (atmosValFootnote) {
          atmosValFootnote.textContent =
            '25 m sharp-interface Beijing CBD (157 m towers, 30 May 2024). Without precipitation sedimentation, reversible moist air (T3) plunges to an unphysical −15.7 K cold pool and 22.5% false-alarm airspace, while dry CFD misses the outflow completely.';
        }
      }

      plots.forEach((p) => grid.appendChild(p.card));
      atmosValStage.appendChild(grid);
    }

    atmosValTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mode === activeMode) return;
        activeMode = btn.dataset.mode;
        atmosValTabs.forEach((b) => {
          const act = b.dataset.mode === activeMode;
          b.classList.toggle('active', act);
          b.setAttribute('aria-selected', String(act));
        });
        renderLegend();
        renderStage(true);
      });
    });

    renderLegend();
    renderStage(false);
  }

  // CoolAtmos Studio Native Desktop Workbench Showcase
  const ATMOS_UI_VIEWS = [
    {
      id: '01',
      title: '75° Steep Escarpment & IBM-MOST Workbench',
      catLabel: 'Sharp-Interface Terrain',
      src: 'assets/images/coolatmos-ui-01-cliff.webp?v=20261229a',
      desc: 'Unified four-zone native desktop workstation running a 1.5 km 75° vertical cliff escarpment with Morrison-2M mixed-phase physics, buoyant LES, IBM-MOST wall modeling, and live 39.6 MLUPS zero-inversion telemetry.',
    },
    {
      id: '02',
      title: '37° Alpine Double-Ridge & Mountain-Wave Viewport',
      catLabel: 'Orographic Waves & Clouds',
      src: 'assets/images/coolatmos-ui-02-alpine.webp?v=20261229a',
      desc: 'Sharp-interface signed-distance topography over a 2.0 km alpine massif with live 3D XZ vertical-velocity slicing (±10.2 m/s), Morrison-2M physics continua tree, property inspector, and integrated TOML case validation.',
    },
  ];

  const atmosUiHeroImg = document.getElementById('atmosUiHeroImg');
  const atmosUiHeroMeta = document.getElementById('atmosUiHeroMeta');
  const atmosUiHeroTitle = document.getElementById('atmosUiHeroTitle');
  const atmosUiHeroDesc = document.getElementById('atmosUiHeroDesc');
  const atmosUiViewport = document.getElementById('atmosUiViewport');
  const atmosUiPrevBtn = document.getElementById('atmosUiPrevBtn');
  const atmosUiNextBtn = document.getElementById('atmosUiNextBtn');
  const atmosUiTabs = document.querySelectorAll('#atmosUiTabs .seg-btn');

  if (atmosUiHeroImg) {
    let curAtmosUi = 0;
    function showAtmosUi(idx, smooth = true) {
      curAtmosUi = (idx + ATMOS_UI_VIEWS.length) % ATMOS_UI_VIEWS.length;
      const v = ATMOS_UI_VIEWS[curAtmosUi];
      if (smooth && atmosUiHeroImg.getAttribute('src') !== v.src) {
        atmosUiHeroImg.classList.add('is-swapping');
        setTimeout(() => {
          atmosUiHeroImg.src = v.src;
          atmosUiHeroImg.alt = `CoolAtmos Studio — ${v.title}`;
          atmosUiHeroImg.classList.remove('is-swapping');
        }, 90);
      } else {
        atmosUiHeroImg.src = v.src;
        atmosUiHeroImg.alt = `CoolAtmos Studio — ${v.title}`;
      }
      if (atmosUiHeroMeta) atmosUiHeroMeta.textContent = `${v.id} / 0${ATMOS_UI_VIEWS.length} · ${v.catLabel}`;
      if (atmosUiHeroTitle) atmosUiHeroTitle.textContent = v.title;
      if (atmosUiHeroDesc) atmosUiHeroDesc.textContent = v.desc;
      atmosUiTabs.forEach((b, bi) => b.classList.toggle('active', bi === curAtmosUi));
    }
    atmosUiTabs.forEach((b, bi) => b.addEventListener('click', () => showAtmosUi(bi, true)));
    if (atmosUiPrevBtn) atmosUiPrevBtn.addEventListener('click', () => showAtmosUi(curAtmosUi - 1, true));
    if (atmosUiNextBtn) atmosUiNextBtn.addEventListener('click', () => showAtmosUi(curAtmosUi + 1, true));
    if (atmosUiViewport) {
      const openAtmosLb = () => {
        const v = ATMOS_UI_VIEWS[curAtmosUi];
        openLightbox(v.src, `CoolAtmos Studio — ${v.title}`, v.desc);
      };
      atmosUiViewport.addEventListener('click', openAtmosLb);
      atmosUiViewport.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openAtmosLb();
        }
      });
    }
    showAtmosUi(0, false);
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

  /* ------------------------------------------------------------------------
     15. CoolLBM Multiphysics Capabilities — 14-Module Interactive Catalog &
         Native SVG Regime Envelope / Verification Curves / Validation Matrix
     ------------------------------------------------------------------------ */
  const LBM_MP_MODULES = [
    {
      code: 'CMB',
      shortTitle: 'Combustion',
      name: 'Compressible Combustion & Reacting Flows',
      cat: 'reacting',
      catLabel: 'Reacting & Multiphase',
      metric: '144M · Re=22.4k',
      badgeClass: 'mp-gold',
      method: 'Multi-species finite-rate Arrhenius (BFER 2-step & 4-step CH₄/Air), NASA-7 c_p(T), Sutherland viscosity, DDF compressible thermal LBM & TENO5/WENO5 scalar advection',
      frontier: 'Sandia Flame D Re_D = 22,400 · dx = 75 μm (416×416×832)',
      guarantee: 'Exact species mass conservation, differential diffusion V_c & sparse active-flame chemistry acceleration (~220 MLUPS on 1× A100)',
      benchmarks: '1D laminar flame speed, 3D expanding spherical flame, 3-grid 33.5M–144M piloted CH₄/Air turbulent reacting jets',
      summary: 'GPU-resident reacting-flow engine resolving turbulence–chemistry interaction, differential diffusion, and strong variable-density thermal expansion without splitting the momentum lattice.',
    },
    {
      code: 'AC-MP',
      shortTitle: 'Phase-Field',
      name: 'High-Density-Ratio Phase-Field Multiphase',
      cat: 'reacting',
      catLabel: 'Reacting & Multiphase',
      metric: '1000:1 3D · 10⁴ WB',
      badgeClass: 'mp-metric',
      method: 'Well-balanced direct-pressure regularized-MRT conservative Allen–Cahn phase-field LBM with harmonic viscosity blending',
      frontier: '10,000:1 flat equilibrium · 1,000:1 3D nonlinear multiphase',
      guarantee: 'Machine-zero flat-interface parasitic currents at 10,000:1 density ratio & strict global phase volume conservation',
      benchmarks: 'Young–Laplace droplets, 3D Rayleigh–Taylor (1,000:1, W=192), Bhaga–Weber rising bubbles, droplet impact & binary coalescence',
      summary: 'Eliminates pressure–density force amplification in extreme density-ratio two-phase flows while preserving sharp interfaces and clean multi-GPU scaling.',
    },
    {
      code: 'VOF',
      shortTitle: 'Free-Surface VOF',
      name: 'Free-Surface VOF & Violent Impacts',
      cat: 'reacting',
      catLabel: 'Reacting & Multiphase',
      metric: 'Exact Mass · 1-Phase',
      badgeClass: 'mp-metric',
      method: 'Single-phase mass-conserving double-buffered analytic-PLIC free-surface VOF LBM with capillary curvature & contact-angle wetting',
      frontier: '4,243 MLUPS (30% fill) · 7,052 MLUPS (140M, 2× GPU)',
      guarantee: 'Zero air-phase compute cost, exact double-buffered liquid mass conservation & orphan-cell elimination across impacts',
      benchmarks: '3D Kleefsman dam-break pillar impact, 3D tank sloshing roof slamming, capillary wetting (30°–120°), cylinder water entry (Fr = 1–100)',
      summary: 'Restricts updates strictly to liquid and interface cells for violent marine, coastal, and splashing free-surface impacts without solving the negligible gas phase.',
    },
    {
      code: 'DPM',
      shortTitle: 'Evaporating Spray',
      name: 'Two-Way Evaporating Discrete Particles',
      cat: 'reacting',
      catLabel: 'Reacting & Multiphase',
      metric: 'St = 10⁻⁵ · 1M Drops',
      badgeClass: 'mp-gold',
      method: 'Exact impulse-conserving L-stable ETD1–2 drag, Brillouin-zone regularized-Stokeslet undisturbed velocity (SIRSC-BZ) & Abramzon–Sirignano vaporization',
      frontier: 'St down to 10⁻⁵ (no substeps) · d_p/Δx up to 1.5 · 1M droplets',
      guarantee: 'Unconditional stiff-drag stability, discrete fluid–particle momentum & First-Law enthalpy/vapor conservation at high Spalding numbers',
      benchmarks: 'Stiff Stokes settling (St = 10⁻⁵–10), Re_τ = 180 & 395 two-way laden turbulent channels, 256³ 1M-droplet n-heptane evaporating spray',
      summary: 'Removes subgrid self-induced velocity bias for lattice-scale particles and integrates stiff drag and volatile spray evaporation accurately on multi-GPU clusters.',
    },
    {
      code: 'CHT',
      shortTitle: 'Conjugate Heat',
      name: 'Multi-Material Conjugate Heat Transfer',
      cat: 'thermal',
      catLabel: 'Thermal & Porous',
      metric: 'k<sub>s</sub>/k<sub>f</sub> = 10⁵ · 15 Mat',
      badgeClass: 'mp-gold',
      method: 'Unconditionally energy-stable partitioned HFE-IMEX (SPD Backward-Euler GMG solid solver + exact flux-injection thermal bounce-back)',
      frontier: '6 orders conductivity contrast (10⁻¹–10⁵) · Fo_s = 8×10⁴',
      guarantee: 'Capacitance-weighted energy non-expansiveness, global maximum principle & 2nd-order convergence with discontinuous contact resistance',
      benchmarks: '4-layer heterogeneous stacks with TIM resistance, Ra = 10⁷ conjugate cavities, 3-material staggered pin-fin microchannel heat sinks',
      summary: 'Decouples solid thermal diffusivity from fluid relaxation stiffness, handling up to 15 heterogeneous solid materials and interfacial contact resistances cleanly.',
    },
    {
      code: 'RAD',
      shortTitle: 'SP₃ / WSGG Rad',
      name: 'Participating-Media & Non-Gray Radiation',
      cat: 'thermal',
      catLabel: 'Thermal & Porous',
      metric: 'SP₃ / WSGG · τ∈[0.01,50]',
      badgeClass: 'mp-metric',
      method: 'Matrix-free geometric multigrid P₁, high-order SP₃, and 3-band non-gray WSGG (H₂O/CO₂) with Robin–Marshak boundaries',
      frontier: 'Optical thickness τ ∈ [0.01, 50] · Ra = 10⁷ coupled convection',
      guarantee: 'Canonical (1,9)-weighted SPD SP₃ operator with uniform block Gauss–Seidel contraction < 4/9 and τ-independent multigrid smoothing',
      benchmarks: 'Exact 3D cube RTE wall-flux maps, cylindrical furnace, Colomer radiation–natural convection (Ra = 10⁷), pressurized non-gray combustor',
      summary: 'Eliminates optically thin smoother stagnation and P₁ boundary-layer overshoots while capturing non-gray H₂O/CO₂ radiative flux inversion in 3D thermal LBM.',
    },
    {
      code: 'POR',
      shortTitle: 'Porous & LTNE',
      name: 'Anisotropic Porous Media & Dual-T LTNE',
      cat: 'thermal',
      catLabel: 'Thermal & Porous',
      metric: 'K₁/K₃=10⁶ · Da=10⁻⁸',
      badgeClass: 'mp-gold',
      method: 'Principal-frame preconditioned implicit Darcy–Forchheimer–Brinkman tensor inversion (IIAT-NR) & asymptotically conserving LTNE',
      frontier: 'Anisotropy K₁/K₃ = 10⁶ · Darcy Da = 10⁻⁸ · 19-decade h_v',
      guarantee: 'Eliminates ill-conditioned laboratory-frame inversion & preserves exact dual-temperature energy conservation across LTE/LTNE limits',
      benchmarks: 'Brinkman–Darcy channels, 3D tilted anisotropic porous sphere wake (Re = 300), 258³ Ra = 10⁷ anisotropic LTNE cavity',
      summary: 'Resolves misaligned metallic foams, catalytic beds, and directional heat exchangers with full 3×3 permeability tensors at 76% of single-phase LBM speed.',
    },
    {
      code: 'VE',
      shortTitle: 'Viscoelastic',
      name: 'Zero-Diffusivity Extreme-Wi Viscoelastic',
      cat: 'complex',
      catLabel: 'Rheology, FSI & MHD',
      metric: 'Wi = 10,000 (κ = 0)',
      badgeClass: 'mp-gold',
      method: 'Structure-preserving Riemannian conformation-tensor LBM (R-WENO5Z + two-sided trace barrier) for Oldroyd-B, FENE-P, LPTT & EPTT',
      frontier: 'Wi up to 10,000 at strictly κ = 0 in 3D complex geometries',
      guarantee: 'Analytically guarantees positive-definite C ≻ 0 and finite extensibility tr(C) < L² without artificial stress diffusion',
      benchmarks: 'Analytical polymer channel, 3D perturbed square duct, 128³ 3D lid-driven cavity, 3D curved Bouzidi cylinder birefringent wake strands',
      summary: 'Breaks the High-Weissenberg Number barrier in arbitrary 3D immersed/curved geometries with zero artificial stress diffusivity and full GPU acceleration.',
    },
    {
      code: 'VP',
      shortTitle: 'Viscoplastic',
      name: 'High-Bn Viscoplastic & Thermoviscous',
      cat: 'complex',
      catLabel: 'Rheology, FSI & MHD',
      metric: 'Bn = 500 · 98.7% Base',
      badgeClass: 'mp-metric',
      method: 'Zero-extra-halo register-local implicit shear-rate LBM for Bingham, Herschel–Bulkley, Carreau & Nahme–Griffith thermoviscous coupling',
      frontier: '384³ 3D cavity up to Bn = 500 · 2,536 MLUPS (RTX 2080 Ti)',
      guarantee: 'Zero extra halo layers, strictly local Newton closure converging to machine precision without lagged-rate plug oscillations',
      benchmarks: 'Bingham/HB Poiseuille & Bouzidi pipe, creeping sphere yield envelope, 384³ 3D viscoplastic cavity & thermoviscous yield runaway',
      summary: 'Captures sharp yield surfaces, rigid unyielded plugs, and viscous-dissipation thermal runaway at nearly identical throughput to Newtonian LBM.',
    },
    {
      code: 'FSI',
      shortTitle: 'Hyperelastic FSI',
      name: 'Large-Deformation Hyperelastic FSI',
      cat: 'complex',
      catLabel: 'Rheology, FSI & MHD',
      metric: 'm* = 0.02 · ν<sub>s</sub>=0.499',
      badgeClass: 'mp-gold',
      method: 'Matrix-free Total Lagrangian hyperelastic FEM (Neo-Hookean & SVK, locking-free Hex8-SRI & Tet4) + deformable IBM + QR-filtered IQN-ILS',
      frontier: 'Mass ratio down to m* = 0.02 · Poisson ratio up to ν_s = 0.499',
      guarantee: 'Eliminates volumetric locking, Jordan-block midpoint instability & added-mass stall (10⁻¹⁴ coupling residual in 17 iterations)',
      benchmarks: '3D Bisshopp–Drucker elastica, Cook membrane, Bhardwaj–Mittal & Turek–Hron FSI3 flapping, m* = 0.02 flapping & inverted-flag bifurcations',
      summary: 'Advances finite-strain nonlinear 3D solids entirely matrix-free on GPU with trust-region QR-filtered interface coupling for ultra-light thin structures.',
    },
    {
      code: 'MHD',
      shortTitle: 'Resistive MHD',
      name: 'Divergence-Free 3D Resistive MHD',
      cat: 'complex',
      catLabel: 'Rheology, FSI & MHD',
      metric: 'Ha=10³ · Re<sub>m</sub>=10⁴',
      badgeClass: 'mp-gold',
      method: 'Structure-preserving hybrid Yee Constrained-Transport + TENO5/Central2 advection + RKL2 super-time-stepping coupled to LBM',
      frontier: 'Ha up to 1,000 (Hunt/Shercliff) · Re_m = 10,000 (3D OT)',
      guarantee: 'Preserves discrete ∇·B = 0 to machine precision (~10⁻¹⁴), eliminating monopole forces & overcoming low-Pm diffusive stiffness via RKL2',
      benchmarks: 'Hartmann & thin-wall Robin ducts (Ha = 1–1,000), Hunt/Shercliff liquid-metal ducts, 3D MHD cavity & 320³ Orszag–Tang turbulence',
      summary: 'Unifies high-Hartmann liquid-metal duct flows and high-magnetic-Reynolds-number reconnection turbulence inside a single GPU-resident divergence-free solver.',
    },
    {
      code: 'AMR',
      shortTitle: 'Moving AMR',
      name: 'Conservative Dynamic Moving Nested AMR',
      cat: 'mesh',
      catLabel: 'AMR, Wind & Acoustics',
      metric: '0.00 Mass/Mom Jump',
      badgeClass: 'mp-metric',
      method: 'Hysteresis-driven 2:1 moving volumetric nested LBM with Esoteric-Pull parity preservation, slope-limited prolongation & exact 8-child restriction',
      frontier: '80+ consecutive shifts · Re = 1,000 translating sphere over 18D',
      guarantee: 'Identically zero discrete mass and momentum jump across patch relocations with Jensen-bounded kinetic energy dissipation',
      benchmarks: '80-shift advected Taylor–Green vortex, translating spheres (Re = 300–1,000), pitching–heaving wings & multi-body crossing spheres',
      summary: 'Tracks long-trajectory moving bodies with compact fine patches that relocate cleanly without spurious acoustic pulses or parity-corrupted rarefaction shocks.',
    },
    {
      code: 'ALM',
      shortTitle: 'Wind Turbine ALM',
      name: 'Wind-Turbine Actuator Line & FW-H',
      cat: 'mesh',
      catLabel: 'AMR, Wind & Acoustics',
      metric: '+2.5% Ovhd · γ=30°',
      badgeClass: 'mp-metric',
      method: 'Spectral-radius-stabilized filtered lifting-line + helical smeared-vorticity anisotropic ALM with BrickGather GPU scatter & permeable FW-H',
      frontier: 'Tandem NREL 5 MW yaw steering (0°–30°) · 1,352 MLUPS (1× GPU)',
      guarantee: 'Eliminates Gaussian tip-vortex smearing bias & discrete lifting-line spectral blow-up at only 2.5% GPU runtime overhead',
      benchmarks: 'Single & tandem NREL 5 MW yaw-steered wakes, cross-stream CVP deflection, dynamic stall & 5D convective FW-H acoustic directivity',
      summary: 'Delivers wind-farm-scale wake steering and far-field aeroacoustics on Cartesian GPU grids with mathematically stabilized tip-load recovery.',
    },
    {
      code: 'FWH',
      shortTitle: 'Aeroacoustics FW-H',
      name: 'GPU-Resident Aeroacoustics & Rotating Machinery FW-H',
      cat: 'mesh',
      catLabel: 'AMR, Wind & Acoustics',
      metric: 'r=0.999999 · +2.1%',
      badgeClass: 'mp-gold',
      method: 'Deduplicated 16-step batched near-field direct sampling (mics + 3D/ROI Welford OASPL), permeable/impermeable Farassat 1A & convective Form 1C, and moving-surface Casalino advanced-time interpolation with GPU-resident analytic kinematics (Production · Desktop GUI Integrated)',
      frontier: 'Rotating sphere M_tip = 0.166 (r = 0.999999, 0.151% peak Δ) · 9,600 panels × 32 obs at +2.1% 2-GPU / +15.6% 1-GPU overhead',
      guarantee: 'Conservative startup-capped Casalino binning, zero host–device DMA race via shared-memory GPU kinematics, strict inertial-vs-LRF binding isolation & native Welch FFT / 1/3-octave / OASPL output',
      benchmarks: '3D acoustic pulse static & rotating (M_tip=0.166) equivalence, Form 1C Doppler asymmetry (1.444), compressible KBC D3Q27, Re=180 Aeolian cylinder dipole, rotating SurfaceIBM blade & 2-level Sliding-Mesh LRF full coupling (1–2 GPUs)',
      summary: 'Production-integrated GPU aeroacoustics engine uniting direct near-field resolution and exact moving-surface Farassat Form 1A/1C across stationary bodies, RotatingVoxel, rotating SurfaceIBM, and cylindrical Sliding-Mesh LRF with full CoolLBM Desktop GUI support.',
    },
    {
      code: 'NSCBC',
      shortTitle: '3D Characteristic',
      name: '3D Corner-Coupled Characteristic BC',
      cat: 'mesh',
      catLabel: 'AMR, Wind & Acoustics',
      metric: 'Ma=0.60 · 24D → 4D',
      badgeClass: 'mp-metric',
      method: 'Exact corner-coupled 3D adaptive-transverse recursive-regularized characteristic boundary conditions (A-RR-3D-NSCBC)',
      frontier: 'Compressible & weakly compressible Ma up to 0.60 · +2.1% step cost',
      guarantee: '246× lower oblique acoustic reflection than 1D LODI at 75° and corner-stable trihedral wave passage on ultra-compact boxes',
      benchmarks: 'Oblique acoustic & Doppler sweeps (Ma = 0.05–0.60), 3D trihedral corner spherical pulse, compressible vortex ring & 4D–6D cylinder aeroacoustics',
      summary: 'Compresses aeroacoustic and vortical simulation boxes from 24D down to 4D–6D while preserving far-field spectra, Strouhal tones, and directivity.',
    },
  ];

  const lbmMpGridWrap = document.getElementById('lbmMpGridWrap');
  const lbmMpGrid = document.getElementById('lbmMpGrid');
  const lbmMpDetail = document.getElementById('lbmMpDetail');
  const lbmMpFilters = document.querySelectorAll('#lbmMpFilters .seg-btn');

  if (lbmMpGrid && lbmMpDetail) {
    let selectedMpCat = 'all';
    let selectedMpCode = 'CMB';
    let mpWrapTimer = null;

    function renderLbmMpDetail(m) {
      if (!m) return;
      lbmMpDetail.innerHTML = `
        <div>
          <div class="chapter-kicker" style="color: #a5b4fc; margin-bottom: 6px;">${m.code} · ${m.catLabel}</div>
          <h4>${m.name}</h4>
          <p>${m.summary}</p>
        </div>
        <div class="solver-detail-meta">
          <div class="detail-kv"><span>Algorithmic Core</span><strong>${m.method}</strong></div>
          <div class="detail-kv"><span>Verified Envelope</span><strong>${m.frontier}</strong></div>
          <div class="detail-kv"><span>Mathematical / Conservation Guarantee</span><strong>${m.guarantee}</strong></div>
          <div class="detail-kv"><span>3D Validation Benchmarks</span><strong>${m.benchmarks}</strong></div>
        </div>
      `;
    }

    function renderLbmMpCatalog(cat = 'all', animate = false) {
      const prevH = animate && lbmMpGridWrap ? Math.round(lbmMpGridWrap.getBoundingClientRect().height) : 0;
      selectedMpCat = cat;
      const items = cat === 'all' ? LBM_MP_MODULES : LBM_MP_MODULES.filter((m) => m.cat === cat);
      if (!items.some((m) => m.code === selectedMpCode)) {
        selectedMpCode = items[0]?.code || 'CMB';
      }

      if (animate && lbmMpGridWrap && prevH > 0) {
        clearTimeout(mpWrapTimer);
        lbmMpGridWrap.style.height = `${prevH}px`;
      }

      lbmMpGrid.innerHTML = items
        .map(
          (m, idx) => `
          <button type="button" class="solver-tile ${m.code === selectedMpCode ? 'selected' : ''}${animate ? ' tile-enter' : ''}"${animate ? ` style="animation-delay:${Math.min(idx * 16, 150)}ms;"` : ''} data-code="${m.code}">
            <span class="s-cat">${m.catLabel}</span>
            <span class="s-code">${m.code} · ${m.shortTitle}</span>
            <div class="s-badges">
              <span class="mini-badge ${m.badgeClass}">${m.metric}</span>
            </div>
          </button>`
        )
        .join('');

      lbmMpGrid.querySelectorAll('.solver-tile').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedMpCode = btn.dataset.code;
          lbmMpGrid.querySelectorAll('.solver-tile').forEach((b) =>
            b.classList.toggle('selected', b.dataset.code === selectedMpCode)
          );
          renderLbmMpDetail(LBM_MP_MODULES.find((x) => x.code === selectedMpCode));
        });
      });

      renderLbmMpDetail(LBM_MP_MODULES.find((x) => x.code === selectedMpCode));

      if (animate && lbmMpGridWrap && prevH > 0) {
        const targetH = Math.ceil(lbmMpGrid.offsetHeight);
        void lbmMpGridWrap.offsetHeight;
        lbmMpGridWrap.style.height = `${targetH}px`;
        mpWrapTimer = setTimeout(() => {
          lbmMpGridWrap.style.height = 'auto';
        }, 380);
      } else if (lbmMpGridWrap) {
        lbmMpGridWrap.style.height = 'auto';
      }
    }

    lbmMpFilters.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.cat === selectedMpCat) return;
        lbmMpFilters.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderLbmMpCatalog(btn.dataset.cat, true);
      });
    });

    renderLbmMpCatalog('all', false);
    registerHeightLock(() => {
      if (lbmMpGridWrap) lbmMpGridWrap.style.height = 'auto';
      measureMaxHeight(
        lbmMpDetail,
        LBM_MP_MODULES,
        (m) => renderLbmMpDetail(m),
        () => renderLbmMpDetail(LBM_MP_MODULES.find((x) => x.code === selectedMpCode) || LBM_MP_MODULES[0])
      );
    });
  }

  /* ------------------------------------------------------------------------
     15B. CoolLBM Multiphysics Verification & Regime Envelope Panel (Native SVG)
     ------------------------------------------------------------------------ */
  const mpDataStage = document.getElementById('lbmMpDataStage');
  const mpDataFootnote = document.getElementById('lbmMpDataFootnote');
  const mpDataTabs = document.querySelectorAll('#lbmMpDataTabs .seg-btn');

  if (mpDataStage) {
    const MP_ENVELOPE = [
      { name: 'Porous Permeability Contrast', sub: 'Anisotropic 3×3 tensor · Da = 10⁻⁸', pct: 100, val: 'K₁/K₃ = 10⁶', tag: 'IIAT-NR · 3D LTNE', grad: 'linear-gradient(90deg, #059669, #34d399)' },
      { name: 'CHT Conductivity Contrast', sub: '15-material solid + contact resistance', pct: 86, val: 'k<sub>s</sub>/k<sub>f</sub> = 10⁵', tag: 'Fo<sub>s</sub> = 8×10⁴', grad: 'linear-gradient(90deg, #0284c7, #38bdf8)' },
      { name: 'Stiff Particle Drag (No Substeps)', sub: 'Impulse-exact ETD1–2 + SIRSC-BZ', pct: 86, val: 'St = 10⁻⁵', tag: 'd<sub>p</sub>/Δx = 1.5', grad: 'linear-gradient(90deg, #0891b2, #22d3ee)' },
      { name: 'Zero-Diffusivity Viscoelasticity', sub: 'Riemannian SPD · κ = 0 complex 3D', pct: 74, val: 'Wi = 10,000', tag: 'C ≻ 0 · trC &lt; L²', grad: 'linear-gradient(90deg, #7c3aed, #ec4899)' },
      { name: 'Multiphase Density Ratio', sub: '10,000:1 flat WB · 1,000:1 3D RTI', pct: 74, val: 'ρ<sub>l</sub>/ρ<sub>g</sub> = 10⁴ / 10³', tag: 'Direct-P R-MRT', grad: 'linear-gradient(90deg, #2563eb, #38bdf8)' },
      { name: '3D Resistive MHD', sub: 'Yee-CT + TENO5/RKL2 · ∇·B ~ 10⁻¹⁴', pct: 74, val: 'Re<sub>m</sub>=10⁴ · Ha=10³', tag: 'Div-Free CT', grad: 'linear-gradient(90deg, #0ea5e9, #34d399)' },
      { name: 'Turbulent Reacting Jet (Sandia D)', sub: '416×416×832 (144M) · 6-species BFER', pct: 66, val: 'Re<sub>D</sub> = 22,400', tag: 'Δx = 75 μm', grad: 'linear-gradient(90deg, #ea580c, #fbbf24)' },
      { name: '3D Viscoplastic Yield Stress', sub: 'Zero-extra-halo implicit · 384³ cavity', pct: 48, val: 'Bn = 500', tag: '98.7% base speed', grad: 'linear-gradient(90deg, #6366f1, #a78bfa)' },
      { name: 'Low-Mass-Ratio Hyperelastic FSI', sub: 'Matrix-free Hex8-SRI + QR-IQN-ILS', pct: 38, val: 'm* = 0.02', tag: 'ν<sub>s</sub> = 0.499', grad: 'linear-gradient(90deg, #d97706, #fde047)' },
      { name: 'Rotating FW-H Aeroacoustics', sub: 'Moving 1A/1C + Casalino · LRF & SurfaceIBM', pct: 94, val: 'r = 0.999999', tag: '0.15% Δ · +2.1% 2-GPU', grad: 'linear-gradient(90deg, #0ea5e9, #fbbf24)' },
    ];

    const fmtPow10 = (v) => {
      const sup = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
      return '10' + String(v).split('').map((c) => sup[c] || c).join('');
    };

    const MP_CURVES = {
      fsi: {
        label: 'FSI m* = 0.02 IQN-ILS',
        title: 'Interface Coupling Residual at Ultra-Low Mass Ratio (m* = 0.02)',
        xLabel: 'Coupling Sub-Iteration k',
        yLabel: 'Relative Interface Residual',
        xMin: 0, xMax: 25, yMin: -14.5, yMax: 0.5,
        xTicks: [0, 5, 10, 15, 20, 25],
        yTicks: [0, -3, -6, -9, -12, -14],
        yFmt: fmtPow10,
        footnote: 'Real residual trace from 3D hyperelastic FSI at m* = 0.02: constant relaxation and Aitken stall under added-mass amplification, whereas QR-filtered IQN-ILS reaches 1.92 × 10⁻¹⁴ in 17 iterations.',
        series: [
          { name: 'QR-Filtered IQN-ILS (CoolLBM)', color: '#38bdf8', width: 2.8, pts: [[0,0],[1,-0.425],[2,-0.636],[3,-1.038],[4,-1.198],[5,-1.373],[6,-0.745],[7,-1.923],[8,-1.980],[9,-2.007],[10,-2.227],[11,-2.450],[12,-2.030],[13,-1.872],[14,-2.920],[15,-2.967],[16,-8.246],[17,-13.716]] },
          { name: 'Dynamic Aitken', color: '#f59e0b', width: 2.2, dashed: true, pts: [[0,0],[1,-0.416],[2,-0.680],[3,-0.849],[4,-1.042],[5,-1.171],[6,-1.023],[7,-1.350],[8,-1.496],[9,-1.536],[10,-1.962],[11,-2.026],[12,-1.389],[13,-2.216],[14,-2.238],[15,-2.296],[16,-2.388],[17,-2.349],[18,-2.348],[19,-2.561],[20,-2.550],[21,-2.760],[22,-2.776],[23,-3.372],[24,-2.894],[25,-2.369]] },
          { name: 'Optimal Const. Relax', color: '#94a3b8', width: 1.9, dashed: true, pts: [[0,0],[1,-0.276],[2,-0.454],[3,-0.635],[4,-0.745],[5,-0.856],[6,-0.920],[7,-0.988],[8,-1.033],[9,-1.081],[10,-1.120],[11,-1.161],[12,-1.198],[13,-1.237],[14,-1.274],[15,-1.311],[16,-1.348],[17,-1.386],[18,-1.423],[19,-1.460],[20,-1.498],[21,-1.535],[22,-1.573],[23,-1.610],[24,-1.648],[25,-1.685]] },
        ],
      },
      nscbc: {
        label: '3D NSCBC Reflection',
        title: 'Oblique Acoustic Energy Reflection R_E vs. Incidence Angle (Ma = 0.05)',
        xLabel: 'Incidence Angle θ (deg)',
        yLabel: 'Reflected Energy Ratio R_E',
        xMin: 0, xMax: 75, yMin: -6.2, yMax: 1.2,
        xTicks: [0, 15, 30, 45, 60, 75],
        yTicks: [1, 0, -2, -4, -6],
        yFmt: fmtPow10,
        footnote: 'Measured oblique plane-wave reflection energy ratio R_E: classical 1D LODI diverges at 75° (R_E = 10.1), while corner-coupled A-RR-3D-NSCBC achieves R_E = 1.45 × 10⁻⁶ at normal incidence and 8× lower reflection than Yoo–Im at 45°.',
        series: [
          { name: 'A-RR-3D-NSCBC (CoolLBM)', color: '#34d399', width: 2.9, pts: [[0,-5.837],[15,-2.260],[30,-2.702],[45,-2.519],[60,-1.962],[75,-1.387]] },
          { name: 'Yoo–Im RR', color: '#818cf8', width: 2.2, pts: [[0,-5.837],[15,-2.208],[30,-2.009],[45,-1.619],[60,-1.236],[75,-0.933]] },
          { name: 'Classical 1D LODI', color: '#f59e0b', width: 2.2, dashed: true, pts: [[0,-3.227],[15,-1.797],[30,-1.831],[45,-1.703],[60,-1.364],[75,1.005]] },
          { name: 'Constant Pressure BC', color: '#f43f5e', width: 1.9, dashed: true, pts: [[0,-0.112],[15,-0.227],[30,-0.237],[45,-0.257],[60,-0.263],[75,-0.341]] },
        ],
      },
      mhd: {
        label: 'MHD Ha = 1–1000',
        title: 'Hartmann Channel Friction Factor C_f Re Across Three Decades (∇·B = 0)',
        xLabel: 'Hartmann Number Ha',
        yLabel: 'Friction Factor C_f Re',
        xMin: 0, xMax: 3.1, yMin: 0.7, yMax: 3.45,
        xTicks: [0, 1, 2, 3],
        xFmt: fmtPow10,
        yTicks: [1, 2, 3],
        yFmt: fmtPow10,
        footnote: 'Hybrid Yee-CT LBM matches the exact analytical Hartmann friction law from Ha = 1 (0.024% L₂ error) through Ha = 1,000 (C_f Re = 2063 vs. 2002 exact, L₂(B) = 0.65%) with identically zero discrete ∇·B.',
        series: [
          { name: 'CoolLBM Yee-CT (Measured)', color: '#38bdf8', width: 2.8, pts: [[0,0.8055],[1,1.3479],[1.699,2.0140],[2,2.3131],[2.301,2.6168],[2.699,3.0160],[3,3.3146]] },
          { name: 'Analytical Hartmann Exact', color: '#fbbf24', width: 2.1, dashed: true, pts: [[0,0.8055],[1,1.3467],[1.699,2.0088],[2,2.3054],[2.301,2.6042],[2.699,3.0009],[3,3.3015]] },
        ],
      },
      combustion: {
        label: 'Sandia Flame D',
        title: '3D Piloted CH₄/Air Reacting Jet Centerline Temperature T_mean(z/D)',
        xLabel: 'Axial Distance z / D',
        yLabel: 'Mean Temperature T (K)',
        xMin: 0, xMax: 12.5, yMin: 260, yMax: 1600,
        xTicks: [0, 2.5, 5, 7.5, 10, 12.5],
        yTicks: [300, 600, 900, 1200, 1500],
        yFmt: (v) => `${v}`,
        footnote: 'Centerline mean temperature evolution from multi-resolution NVIDIA A100 simulations up to 144M cells (416×416×832, dx = 75 μm, Re_D = 22,400 exact Sandia Flame D).',
        series: [
          { name: '416×416×832 · Re_D=22.4k (144M)', color: '#fbbf24', width: 2.8, pts: [[0,300],[1,300],[2,301.2],[3,310.8],[4,352.6],[5,409.1],[6,456.8],[7,488.4],[8,529.7],[9,584.2],[10,618.9],[11,615.3],[12,558.1],[12.5,511.3]] },
          { name: '384×384×768 · Re_D=16.8k (113M)', color: '#fb7185', width: 2.3, pts: [[0,300],[1,300],[2,301.4],[3,322.5],[4,376.4],[5,429.0],[6,472.2],[7,502.8],[8,526.3],[9,574.1],[10,636.8],[11,695.0],[12,764.2],[12.5,818.6]] },
          { name: '384×384×768 · Re_D=11.2k (113M)', color: '#38bdf8', width: 2.3, pts: [[0,300],[1,300],[2,300.8],[3,346.4],[4,415.0],[5,468.4],[6,525.6],[7,572.8],[8,687.6],[9,763.0],[10,754.9],[11,652.1],[12,684.0],[12.5,738.5]] },
          { name: '256×256×512 · Re_D=11.2k (33.5M)', color: '#94a3b8', width: 1.9, dashed: true, pts: [[0,300],[1,300],[2,301.9],[3,321.2],[4,393.4],[5,476.4],[6,519.8],[7,578.6],[8,617.4],[9,734.2],[10,822.6],[11,985.5],[12,1356.0],[12.5,1476.7]] },
        ],
      },
      thermal_abl: {
        label: 'Thermal D3Q19 vs D3Q7',
        dual: true,
        footnote: 'Matched D3Q19+D3Q19 DDF thermal LBM lowers critical diffusivity α_crit by 21× (30.5× stratified) in coupled Von Neumann analysis and captures true negative entrainment (A_R = 0.148, z_i = 1,155 m) in 54.5M 10 m rotating CBL LES, where D3Q7 spuriously reverses flux to +0.626.',
        panels: [
          {
            title: 'Coupled Von Neumann Growth Rate vs Thermal Diffusivity α',
            xLabel: 'Thermal Diffusivity α (lu)',
            yLabel: 'Max Growth Rate g',
            xMin: -4.05, xMax: -1.45, yMin: -0.95, yMax: 1.85,
            xTicks: [-4, -3, -2], xFmt: fmtPow10,
            yTicks: [-0.8, 0, 0.8, 1.6],
            zeroY: 0,
            series: [
              { name: 'Matched D3Q19 (T̄=1)', color: '#38bdf8', width: 2.8, pts: [[-4.0,0.255],[-3.901,0.108],[-3.802,-0.005],[-3.703,-0.006],[-3.505,-0.010],[-3.207,-0.019],[-2.910,-0.039],[-2.613,-0.077],[-2.316,-0.152],[-2.018,-0.301],[-1.721,-0.597],[-1.523,-0.941]] },
              { name: 'D3Q7 (T̄=0.4)', color: '#f59e0b', width: 2.2, dashed: true, pts: [[-4.0,0.909],[-3.802,0.842],[-3.604,0.736],[-3.406,0.579],[-3.207,0.393],[-3.009,0.190],[-2.811,0.021],[-2.712,-0.046],[-2.514,-0.096],[-2.216,-0.191],[-1.820,-0.475],[-1.523,-0.941]] },
              { name: 'D3Q7 (T̄=1.0)', color: '#f43f5e', width: 2.3, dashed: true, pts: [[-4.0,1.730],[-3.802,1.640],[-3.604,1.497],[-3.406,1.299],[-3.207,1.040],[-3.009,0.682],[-2.811,0.314],[-2.613,0.036],[-2.514,-0.071],[-2.216,-0.191],[-1.820,-0.475],[-1.523,-0.941]] },
            ],
          },
          {
            title: '54.5M 10 m Rotating CBL Buoyancy Flux ⟨w′θ′⟩ / Q*',
            xLabel: 'Normalized Height z / z_i',
            yLabel: 'Normalized Flux ⟨w′θ′⟩ / Q*',
            xMin: 0.0, xMax: 1.35, yMin: -0.25, yMax: 1.0,
            xTicks: [0, 0.3, 0.6, 0.9, 1.2],
            yTicks: [-0.2, 0.0, 0.3, 0.6, 0.9],
            zeroY: 0,
            series: [
              { name: 'Matched D3Q19 (A_R = +0.148)', color: '#38bdf8', width: 2.8, pts: [[0.048,0.897],[0.134,0.833],[0.221,0.698],[0.299,0.605],[0.385,0.496],[0.463,0.387],[0.550,0.268],[0.636,0.153],[0.714,0.038],[0.801,-0.070],[0.887,-0.139],[0.965,-0.099],[1.052,-0.005],[1.130,-0.005],[1.216,-0.001],[1.303,-0.001]] },
              { name: 'Mismatched D3Q7 (Eroded Inv.)', color: '#f43f5e', width: 2.3, dashed: true, pts: [[0.052,0.929],[0.133,0.855],[0.213,0.788],[0.301,0.695],[0.382,0.612],[0.470,0.524],[0.550,0.439],[0.631,0.364],[0.719,0.279],[0.799,0.220],[0.880,0.173],[0.968,0.226],[1.048,0.358],[1.137,0.482],[1.217,0.565],[1.297,0.626]] },
            ],
          },
        ],
      },
      particles_rk6: {
        label: 'Nested Particles RK6',
        dual: true,
        footnote: 'H100 10⁶-particle helical vortex convergence confirms exact formal order through 7-stage RK6 (p = 5.995, fastest time-to-accuracy 0.847 ms vs 1.368 ms RK4), bitwise 1- vs 2-GPU nested parity (0/0/0 lost/dup/inv), 3.72B p-sub/s on 2× H100, and continuous urban aerosol settling from PM2.5 to 200 μm.',
        panels: [
          {
            title: 'Helical Vortex Temporal Convergence (N_p = 10⁶, H100)',
            xLabel: 'Substeps per Quarter-Turn N',
            yLabel: 'Position L₂ Error (lu)',
            xMin: 0.55, xMax: 1.55, yMin: -7.2, yMax: 0.8,
            xTicks: [0.602, 0.903, 1.204, 1.505],
            xFmt: (v) => String(Math.round(Math.pow(10, v))),
            yTicks: [0, -2, -4, -6], yFmt: fmtPow10,
            series: [
              { name: 'RK6 (p = 6.00 · 0.85 ms)', color: '#38bdf8', width: 2.9, pts: [[0.602,-4.518],[0.903,-6.322],[1.079,-7.02]] },
              { name: 'RK4 (p = 4.00 · 1.37 ms)', color: '#34d399', width: 2.4, pts: [[0.602,-2.605],[0.903,-3.809],[1.204,-5.013],[1.505,-6.216]] },
              { name: 'Heun-RK2 (p = 2.00)', color: '#f59e0b', width: 2.1, dashed: true, pts: [[0.602,-0.490],[0.903,-1.092],[1.204,-1.694],[1.505,-2.296]] },
              { name: 'Euler (p = 1.02)', color: '#94a3b8', width: 1.9, dashed: true, pts: [[0.602,0.438],[0.903,0.133],[1.204,-0.172],[1.505,-0.478]] },
            ],
          },
          {
            title: '3D Nested Urban Aerosol Fate vs Diameter (No-Slip CCD)',
            xLabel: 'Aerosol Diameter d_p (μm)',
            yLabel: 'Particle Fate Fraction (%)',
            xMin: 0, xMax: 4, yMin: 0, yMax: 100,
            xTicks: [0, 1, 2, 3, 4],
            xFmt: (v) => ['2.5', '25', '60', '120', '200'][v] || '',
            yTicks: [0, 25, 50, 75, 100],
            yFmt: (v) => `${v}%`,
            series: [
              { name: 'Airborne / Exit (%)', color: '#38bdf8', width: 2.8, pts: [[0,91.78],[1,90.83],[2,79.83],[3,46.77],[4,18.86]] },
              { name: 'Ground Settling (%)', color: '#fbbf24', width: 2.6, pts: [[0,0.74],[1,1.29],[2,8.97],[3,31.53],[4,50.34]] },
              { name: 'Building Facade (%)', color: '#f43f5e', width: 2.2, pts: [[0,7.10],[1,7.19],[2,7.29],[3,10.02],[4,15.45]] },
              { name: 'Rooftop Deposition (%)', color: '#34d399', width: 2.0, dashed: true, pts: [[0,0.38],[1,0.70],[2,3.91],[3,11.69],[4,15.35]] },
            ],
          },
        ],
      },
      nested_vol: {
        label: 'Volumetric 2:1 Interface',
        dual: true,
        footnote: 'Exact volumetric Rohde population coupling eliminates the macroscopic 1.4–1.8 Hz cavity-resonance spike by >7 orders of magnitude (2.04×10⁻³ → 8.68×10⁻¹¹), collapses cross-interface TKE jump from 17–20% to <3%, and places CoolLBM #1 overall on AIJ Case E Common-77 accuracy (RMSE = 0.1914 at z_I = 20 m in 18.2 min on 1× GH200).',
        panels: [
          {
            title: '2:1 Interface Acoustic Power P_ρ vs Variance Drift ΔVar(v)',
            xLabel: 'Collocated 1.4–1.8 Hz Density Power P_ρ',
            yLabel: 'Cross-Interface ΔVar(v) (m²/s²)',
            xMin: -11.2, xMax: -2.2, yMin: -1.2, yMax: 9.8,
            xTicks: [-11, -9, -7, -5, -3], xFmt: fmtPow10,
            yTicks: [0, 3, 6, 9],
            zeroY: 0,
            scatterOnly: true,
            series: [
              { name: 'Vol-Rohde (Case E: 8.7×10⁻¹¹)', color: '#38bdf8', width: 2.8, pts: [[-10.06,-0.26]] },
              { name: 'Uniform 2.5 m Reference', color: '#34d399', width: 2.4, pts: [[-10.55,-0.17]] },
              { name: '5-Comp Stress Patch', color: '#fbbf24', width: 2.2, pts: [[-8.18,2.71]] },
              { name: '6-Comp Stress Recon.', color: '#a78bfa', width: 2.2, pts: [[-5.34,9.03]] },
              { name: 'Macro 2:1 Bridge (Case E)', color: '#f43f5e', width: 2.6, pts: [[-2.69,5.38]] },
            ],
          },
          {
            title: 'AIJ Case E 12-Solver Pareto: Speed vs Common-77 RMSE',
            xLabel: 'Wall-Clock Hours per 1,000 s Physical Time',
            yLabel: 'Common-77 Vector RMSE (Lower = Better)',
            xMin: -1.0, xMax: 1.75, yMin: 0.18, yMax: 0.325,
            xTicks: [-1, 0, 1], xFmt: (v) => `${Math.pow(10, v)} h`,
            yTicks: [0.19, 0.22, 0.25, 0.28, 0.31],
            scatterOnly: true,
            series: [
              { name: '#1 CoolLBM Vol 2L zI=20m (0.1914)', color: '#34d399', width: 2.8, pts: [[-0.77,0.1914]] },
              { name: '#2 CoolLBM Vol 3L 85.5M (0.15 h)', color: '#38bdf8', width: 2.8, pts: [[-0.83,0.2005]] },
              { name: 'OpenFOAM WALE LES (23.6 h)', color: '#fbbf24', width: 2.2, pts: [[1.373,0.2028]] },
              { name: 'STAR-CCM+ WALE LES (9.9 h)', color: '#fb923c', width: 2.2, pts: [[0.996,0.2257]] },
              { name: 'FastEddy / Neko / Unif. LBM', color: '#94a3b8', width: 2.0, pts: [[1.258,0.2524],[1.575,0.2767],[-0.155,0.3128]] },
            ],
          },
        ],
      },
      acoustics: {
        label: 'Aeroacoustics FW-H',
        dual: true,
        footnote: 'Left: Exact 3D Gaussian pulse equivalence across Direct LBM, Static Permeable FW-H, and Spinning Permeable Farassat 1A (M_tip = 0.166, r = 0.999999, 0.151% peak error, bitwise 1- vs 2-GPU parity). Right: Re = 180, Ma = 0.15 3D cylinder Aeolian-tone far-field Form 1C directivity (R = 8 m, 10,475 open-wake panels, 57.4 Hz crossflow dipole lobes vs 114.9 Hz 2× drag harmonic).',
        panels: [
          {
            title: 'Moving Farassat 1A (M_tip = 0.166) vs Static FW-H & Direct LBM',
            xLabel: 'Observer Time t (lu)',
            yLabel: 'Acoustic Pressure p′ (×10⁻⁵ lu)',
            xMin: 26, xMax: 62, yMin: -10.5, yMax: 10.5,
            xTicks: [26, 35, 44, 53, 62],
            yTicks: [-10, -5, 0, 5, 10],
            zeroY: 0,
            series: [
              { name: 'Rotating FW-H 1A (M_tip=0.166 · r=0.999999)', color: '#fbbf24', width: 2.9, pts: [[26.0,2.593],[28.0,4.492],[30.0,6.466],[32.0,7.990],[34.0,8.519],[36.0,7.576],[38.0,5.041],[40.0,1.320],[42.0,-2.740],[44.0,-6.261],[46.0,-8.465],[48.0,-9.106],[50.0,-8.391],[52.0,-6.769],[54.0,-4.896],[56.0,-3.183],[58.0,-1.858],[60.0,-0.978],[62.0,-0.438]] },
              { name: 'Static Permeable FW-H (Ref)', color: '#38bdf8', width: 2.2, dashed: true, pts: [[26.0,2.591],[28.0,4.502],[30.0,6.490],[32.0,8.008],[34.0,8.531],[36.0,7.584],[38.0,5.056],[40.0,1.342],[42.0,-2.732],[44.0,-6.259],[46.0,-8.457],[48.0,-9.109],[50.0,-8.404],[52.0,-6.776],[54.0,-4.891],[56.0,-3.177],[58.0,-1.860],[60.0,-0.977],[62.0,-0.438]] },
              { name: 'Direct Near-Field LBM Mic', color: '#34d399', width: 2.1, dashed: true, pts: [[26.0,3.186],[28.0,4.753],[30.0,6.413],[32.0,7.713],[34.0,8.121],[36.0,7.245],[38.0,4.911],[40.0,1.493],[42.0,-2.310],[44.0,-5.648],[46.0,-7.752],[48.0,-8.395],[50.0,-7.710],[52.0,-6.160],[54.0,-4.357],[56.0,-2.712],[58.0,-1.523],[60.0,-0.760],[62.0,-0.304]] },
            ],
          },
          {
            title: '3D Cylinder Aeolian-Tone Far-Field FW-H Directivity (R = 8 m)',
            xLabel: 'Observer Azimuth Angle θ (deg)',
            yLabel: 'Sound Pressure Level (dB re 20 μPa)',
            xMin: 0, xMax: 360, yMin: 77, yMax: 93,
            xTicks: [0, 60, 120, 180, 240, 300, 360],
            yTicks: [78, 82, 86, 90, 92],
            yFmt: (v) => `${v}`,
            series: [
              { name: 'Far-Field OASPL (Form 1C · 10,475 panels)', color: '#38bdf8', width: 2.8, pts: [[0,86.78],[20,88.50],[40,90.46],[60,90.79],[80,89.46],[100,87.04],[120,84.79],[140,83.70],[160,83.02],[180,82.60],[200,82.86],[220,83.66],[240,85.11],[260,87.51],[280,89.89],[300,91.01],[320,90.53],[340,88.44],[360,86.78]] },
              { name: 'Peak Tone SPL (57.4 Hz Lift / 114.9 Hz Drag)', color: '#fbbf24', width: 2.4, dashed: true, pts: [[0,83.79],[20,83.49],[40,86.78],[60,87.73],[80,86.46],[100,83.31],[120,79.94],[140,79.10],[160,78.97],[180,78.92],[200,79.07],[220,79.19],[240,79.48],[260,82.27],[280,85.65],[300,87.08],[320,86.14],[340,83.51],[360,83.79]] },
            ],
          },
        ],
      },
    };

    let activeMpDataMode = 'envelope';
    let activeMpCurveKey = 'fsi';

    function renderMpEnvelope() {
      mpDataStage.innerHTML = `<div class="mp-env-grid">${MP_ENVELOPE.map((r) => `
        <div class="mp-env-row">
          <div class="mp-env-name">${r.name}<span class="mp-env-sub">${r.sub}</span></div>
          <div class="mp-env-track"><div class="mp-env-fill" style="width:${r.pct}%;background:${r.grad};">${r.tag}</div></div>
          <div class="mp-env-val">${r.val}</div>
        </div>`).join('')}</div>`;
      if (mpDataFootnote) {
        mpDataFootnote.textContent = 'Log-scaled dimensionless envelope verified directly in 3D GPU CoolLBM simulations (bar width maps log10 span across 1–6 orders of magnitude).';
      }
    }

    function renderSingleCurvePanel(panel, compact = false) {
      const legendHtml = `<div class="mp-val-legend">${panel.series.map((s) =>
        `<span class="mp-val-legend-item"><span class="mp-val-swatch ${s.dashed ? 'dashed' : ''}" style="${s.dashed ? '' : `background:${s.color};`}color:${s.color};"></span>${s.name}</span>`
      ).join('')}</div>`;

      const vw = compact ? 520 : 880;
      const vh = compact ? 305 : 320;
      const pad = compact ? { l: 64, r: 18, t: 30, b: 44 } : { l: 84, r: 24, t: 32, b: 48 };
      const pw = vw - pad.l - pad.r, ph = vh - pad.t - pad.b;
      const sx = (x) => pad.l + ((x - panel.xMin) / (panel.xMax - panel.xMin)) * pw;
      const sy = (y) => pad.t + ph - ((y - panel.yMin) / (panel.yMax - panel.yMin)) * ph;

      const gridLines = [
        ...panel.yTicks.map((yt) => {
          const y = sy(yt).toFixed(1);
          const lbl = panel.yFmt ? panel.yFmt(yt) : `${yt}`;
          const isZero = panel.zeroY !== undefined && yt === panel.zeroY;
          return `<line x1="${pad.l}" y1="${y}" x2="${vw - pad.r}" y2="${y}" stroke="${isZero ? 'rgba(148,163,184,0.38)' : 'rgba(148,163,184,0.14)'}" stroke-width="1"/><text x="${pad.l - 9}" y="${Number(y) + 4}" text-anchor="end" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="${compact ? 10 : 11}">${lbl}</text>`;
        }),
        ...panel.xTicks.map((xt) => {
          const x = sx(xt).toFixed(1);
          const lbl = panel.xFmt ? panel.xFmt(xt) : `${xt}`;
          return `<line x1="${x}" y1="${pad.t}" x2="${x}" y2="${vh - pad.b}" stroke="rgba(148,163,184,0.1)" stroke-width="1"/><text x="${x}" y="${vh - pad.b + 17}" text-anchor="middle" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="${compact ? 10 : 11}">${lbl}</text>`;
        }),
      ].join('');

      const paths = panel.series.map((s) => {
        const line = (!panel.scatterOnly && s.pts.length > 1)
          ? `<path d="${s.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.width}" ${s.dashed ? 'stroke-dasharray="7 5"' : ''} stroke-linecap="round" stroke-linejoin="round"/>`
          : '';
        const rad = panel.scatterOnly ? '5.4' : '3.4';
        const circles = s.pts.map((p) => `<circle cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="${rad}" fill="${s.color}" stroke="#0b1224" stroke-width="1.4"/>`).join('');
        return `${line}${circles}`;
      }).join('');

      return `<div class="mp-val-svg-wrap">${legendHtml}
        <svg viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${panel.title}">
          <text x="${pad.l}" y="18" fill="#f1f5f9" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="${compact ? 12.2 : 13.5}">${panel.title}</text>
          ${gridLines}
          <rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>
          ${paths}
          <text x="${pad.l + pw / 2}" y="${vh - 7}" text-anchor="middle" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="${compact ? 11 : 12}" font-weight="600">${panel.xLabel}</text>
          <text x="15" y="${pad.t + ph / 2}" text-anchor="middle" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="${compact ? 11 : 12}" font-weight="600" transform="rotate(-90 15 ${pad.t + ph / 2})">${panel.yLabel}</text>
        </svg>
      </div>`;
    }

    function renderMpCurves(key) {
      activeMpCurveKey = key;
      const cfg = MP_CURVES[key] || MP_CURVES.fsi;
      const subTabsHtml = `<div class="mp-subtabs">${Object.entries(MP_CURVES).map(([k, v]) =>
        `<button type="button" class="mp-subtab-btn ${k === key ? 'active' : ''}" data-ckey="${k}">${v.label}</button>`
      ).join('')}</div>`;

      const bodyHtml = cfg.dual
        ? `<div class="mp-dual-svg-grid">${cfg.panels.map((p) => renderSingleCurvePanel(p, true)).join('')}</div>`
        : renderSingleCurvePanel(cfg, false);

      mpDataStage.innerHTML = `${subTabsHtml}${bodyHtml}`;

      if (mpDataFootnote) mpDataFootnote.textContent = cfg.footnote;
      mpDataStage.querySelectorAll('.mp-subtab-btn').forEach((b) => {
        b.addEventListener('click', () => renderMpCurves(b.dataset.ckey));
      });
    }

    function renderMpMatrix() {
      mpDataStage.innerHTML = `<div class="mp-matrix-wrap"><table class="mp-matrix-table">
        <thead><tr><th>Module</th><th>Core Numerical Method</th><th>Verified Frontier</th><th>Key Conservation &amp; Benchmarks</th></tr></thead>
        <tbody>${LBM_MP_MODULES.map((m) => `<tr>
          <td>${m.code} · ${m.name}</td>
          <td>${m.method}</td>
          <td><code>${m.metric}</code></td>
          <td>${m.guarantee}</td>
        </tr>`).join('')}</tbody>
      </table></div>`;
      if (mpDataFootnote) {
        mpDataFootnote.textContent = 'Summary of all 15 GPU-resident CoolLBM multiphysics and advanced numerical engines verified across analytical solutions and nonlinear 3D benchmarks.';
      }
    }

    function setMpDataMode(mode) {
      activeMpDataMode = mode;
      mpDataTabs.forEach((b) => {
        const isAct = b.dataset.mode === mode;
        b.classList.toggle('active', isAct);
        b.setAttribute('aria-selected', String(isAct));
      });
      if (mode === 'envelope') renderMpEnvelope();
      else if (mode === 'curves') renderMpCurves(activeMpCurveKey);
      else renderMpMatrix();
    }

    mpDataTabs.forEach((btn) => {
      btn.addEventListener('click', () => setMpDataMode(btn.dataset.mode));
    });
    setMpDataMode('envelope');
  }
})();
