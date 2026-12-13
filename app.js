/**
 * ASWIN RAM — Full-Stack Developer & Creative Technologist
 * Personal Portfolio Interactive Scroll Experience
 * 
 * 1. Single-Clock Lenis Smooth Scroll + GSAP ScrollTrigger Synchronization
 * 2. Section 1: Hero — 3D Interactive Cybernetic & Human Hands Scroll Convergence
 * 3. Section 2: Kinetic Warp Tunnel — ASWIN RAM -> FULL-STACK DEV -> DIGITAL INNOVATION
 * 4. Section 3: 3D Isometric Stack — Sequential 5-Layer 3D Scroll Reveal & HUD
 * 5. Section 5: Precision Telemetry Sliders & Count-Up Numbers
 * 6. Interactive Suites: Web Audio Synthesizer, Works Filter, Sprint Estimator, Modal Inspector
 */

(function () {
  'use strict';

  const gsap = typeof window !== 'undefined' ? window.gsap : undefined;
  const ScrollTrigger = typeof window !== 'undefined' ? window.ScrollTrigger : undefined;

  // =========================================================================
  // 1. STATE & DATA DICTIONARY
  // =========================================================================
  const state = {
    soundEnabled: false,
    activeDiscipline: 'ecommerce',
    activeTier: 'mvp',
    activeLayerIndex: 0,
    hasConnectedOnce: false
  };

  const layersData = [
    {
      layer: '01 / 05',
      title: 'ZyroWear – Full-Stack E-Commerce',
      desc: 'Independently designed and developed end-to-end live e-commerce platform with a custom admin dashboard, Razorpay payment gateway, and automated order email notifications.',
      liveUrl: 'https://www.zyrowearonline.in/',
      deliverables: [
        '✓ Storefront + Custom Admin Dashboard',
        '✓ Product, Offer, Stock & Order Management',
        '✓ Razorpay Online Payment Gateway',
        '✓ Customer & Owner Order Email Alerts'
      ]
    },
    {
      layer: '02 / 05',
      title: 'VCUBE – Architecture & Interiors',
      desc: 'Responsive web prototype built for an architectural, interior design, construction, and Vastu consultation studio using Next.js, React.js, and Tailwind CSS.',
      liveUrl: 'https://vcube-eight.vercel.app/',
      deliverables: [
        '✓ Next.js & React.js App Architecture',
        '✓ Editorial Project & Service Showcases',
        '✓ Responsive Tailwind CSS Design System',
        '✓ Live Production Prototype on Vercel'
      ]
    },
    {
      layer: '03 / 05',
      title: 'Admin & Operations Panels',
      desc: 'Custom internal dashboards tailored for store owners and teams to manage catalogs, promotional offers, stock levels, and live customer orders from one place.',
      deliverables: [
        '✓ Product CRUD & Variant Management',
        '✓ Offer & Discount Rule Configuration',
        '✓ Real-Time Stock & Inventory Tracking',
        '✓ Order Status & Fulfillment Workflows'
      ]
    },
    {
      layer: '04 / 05',
      title: 'Payments & Automations',
      desc: 'Reliable Razorpay checkout integrations paired with server-side verification and automated transactional email pipelines for both buyers and store owners.',
      deliverables: [
        '✓ Razorpay Payment Gateway Integration',
        '✓ Verified Checkout & Order Persistence',
        '✓ Automated Customer Order Confirmations',
        '✓ Instant Store Owner New-Order Alerts'
      ]
    },
    {
      layer: '05 / 05',
      title: 'Full-Stack Web Apps',
      desc: 'End-to-end web development from clean Tailwind CSS interfaces to Next.js API routes, Supabase databases, authentication, and production deployments.',
      deliverables: [
        '✓ Next.js Frontend & Backend Routes',
        '✓ Supabase Database & Backend Services',
        '✓ Tailwind CSS Responsive Components',
        '✓ Production Hosting & Optimization'
      ]
    }
  ];

  // =========================================================================
  // 2. LENIS SMOOTH SCROLLING & GSAP INTEGRATION
  // =========================================================================
  let lenisInstance = null;

  try {
    if (typeof window.Lenis !== 'undefined') {
      lenisInstance = new window.Lenis({
        duration: 1.25,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1.0,
        touchMultiplier: 1.8
      });

      // Synchronize with GSAP ScrollTrigger if present
      if (window.gsap && window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
        lenisInstance.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => {
          lenisInstance.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        function rafLoop(time) {
          lenisInstance.raf(time);
          requestAnimationFrame(rafLoop);
        }
        requestAnimationFrame(rafLoop);
      }
    }
  } catch (err) {
    console.warn('Lenis smooth scroll initialization notice:', err);
  }

  // =========================================================================
  // 3. WEB AUDIO API SYNTHESIZER (Luxury Ambient Feedback)
  // =========================================================================
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTone(freq = 440, type = 'sine', duration = 0.15, gainVal = 0.08) {
    if (!state.soundEnabled || !audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  }

  function playSparkChime() {
    if (!state.soundEnabled) return;
    playTone(784, 'sine', 0.25, 0.05);
    setTimeout(() => playTone(987, 'sine', 0.28, 0.06), 80);
    setTimeout(() => playTone(1318, 'sine', 0.40, 0.07), 170);
  }

  const soundToggle = document.getElementById('soundToggle');
  soundToggle?.addEventListener('click', () => {
    initAudio();
    state.soundEnabled = !state.soundEnabled;
    soundToggle.classList.toggle('active', state.soundEnabled);
    if (state.soundEnabled) {
      playTone(880, 'sine', 0.15, 0.06);
      showToast('Sound Enabled: Ambient Audio Synthesis Active');
    } else {
      showToast('Sound Muted');
    }
  });

  // =========================================================================
  // 4. TOAST NOTICE HELPER
  // =========================================================================
  const toast = document.getElementById('toastNotice');
  let toastTimer = null;
  function showToast(message) {
    if (!toast) return;
    const msgEl = toast.querySelector('.toast-msg');
    if (msgEl) msgEl.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  // Email Copy Buttons
  document.querySelectorAll('.copy-email-btn[data-email]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const email = btn.getAttribute('data-email') || 'aswinramks77@gmail.com';
      if (navigator.clipboard) {
        navigator.clipboard.writeText(email).then(() => {
          showToast('✓ ' + email + ' copied to clipboard!');
          playTone(660, 'sine', 0.12, 0.05);
        }).catch(() => {
          showToast('Direct email: ' + email);
        });
      } else {
        showToast('Direct email: ' + email);
      }
    });
  });

  // =========================================================================
  // 5. SLIDE-OUT NAVIGATION DRAWER & QUICK JUMPS
  // =========================================================================
  const menuToggle = document.getElementById('menuToggle');
  const drawerClose = document.getElementById('drawerClose');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function openDrawer() {
    if (!mobileDrawer) return;
    mobileDrawer.classList.add('open');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    menuToggle?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    playTone(520, 'sine', 0.1, 0.04);
  }

  function closeDrawer() {
    if (!mobileDrawer) return;
    mobileDrawer.classList.remove('open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    menuToggle?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  menuToggle?.addEventListener('click', openDrawer);
  drawerClose?.addEventListener('click', closeDrawer);
  mobileDrawer?.addEventListener('click', (e) => {
    if (e.target === mobileDrawer) closeDrawer();
  });

  document.querySelectorAll('.drawer-link').forEach(link => {
    link.addEventListener('click', () => {
      closeDrawer();
      const idx = link.getAttribute('data-index');
      if (idx !== null) {
        setTimeout(() => jumpToIsoLayer(parseInt(idx, 10)), 350);
      }
    });
  });

  document.getElementById('launchProjectBtn')?.addEventListener('click', () => {
    scrollToElement('contact');
    playTone(700, 'sine', 0.1, 0.05);
  });

  document.querySelectorAll('.nav-jump-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const jump = pill.getAttribute('data-jump');
      const targetMap = { ecommerce: 0, portfolio: 1, college: 2, ai: 3 };
      if (jump in targetMap) {
        jumpToIsoLayer(targetMap[jump]);
      }
    });
  });

  function scrollToElement(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisInstance) {
      lenisInstance.scrollTo(el, { offset: -20, duration: 1.4 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function jumpToIsoLayer(index) {
    const showcaseSection = document.getElementById('showcase');
    if (!showcaseSection) return;
    const rect = showcaseSection.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const sectionTop = rect.top + scrollTop;
    const stepHeight = (showcaseSection.offsetHeight - window.innerHeight) / 4;
    const targetScroll = sectionTop + index * stepHeight;
    if (lenisInstance) {
      lenisInstance.scrollTo(targetScroll, { duration: 1.4 });
    } else {
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    }
  }

  // =========================================================================
  // 6. SECTION 1: HERO — 3D CYBERNETIC HANDS SCENE (NEURALKINETICS)
  //
  // - Real-time 3D PBR WebGL articulated Robotic Hand & Human Hand
  // - Procedural ceramic shells, titanium joints, PBR skin, fingernails
  // - Contact aura orb, synapse burst, and floating neural motes
  // - Directly driven by GSAP ScrollTrigger timeline (scrub: 1.8)
  // =========================================================================
  const heroTrack = document.getElementById('heroTrack');
  const handsMount = document.getElementById('hands3dMount');

  let handController = null;

  if (handsMount && typeof window.HandSceneController !== 'undefined') {
    try {
      handController = new window.HandSceneController({
        container: handsMount,
        transparent: true,
        theme: 'light',
        robotOnLeft: true,
        onMetricsUpdate: (metrics) => {
          if (metrics.isTouching && !state.hasConnectedOnce) {
            state.hasConnectedOnce = true;
            playSparkChime();
          }
        }
      });
    } catch (e) {
      console.warn('3D Hands initialization notice:', e);
    }
  }

  // Tap or Spacebar triggers synapse burst
  handsMount?.addEventListener('click', () => {
    handController?.triggerSynapseTouch();
    playSparkChime();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      handController?.triggerSynapseTouch();
      playSparkChime();
    }
  });

  const heroPortal = document.getElementById('heroPortal');
  const heroHeadlineOverlay = document.querySelector('.hero-headline-overlay');
  const heroBottomGrid = document.querySelector('.hero-bottom-grid');

  function updateHeroUI(progress) {
    const p = Math.max(0, Math.min(1, progress));

    // Update 3D Hands reach progress directly from scroll!
    if (handController) {
      handController.setManualReach(p);
    }

    // Dynamic Section Exit & Seamless Dark Portal Transition into Section 2
    if (p > 0.78) {
      const exitProgress = (p - 0.78) / 0.22; // 0.0 to 1.0
      if (heroHeadlineOverlay) {
        heroHeadlineOverlay.style.opacity = `${Math.max(0, 1 - exitProgress * 1.35)}`;
        heroHeadlineOverlay.style.transform = `translateY(${-exitProgress * 40}px)`;
      }
      if (heroBottomGrid) {
        heroBottomGrid.style.opacity = `${Math.max(0, 1 - exitProgress * 1.35)}`;
        heroBottomGrid.style.transform = `translateY(${exitProgress * 30}px)`;
      }
      if (heroPortal) {
        heroPortal.style.opacity = `${exitProgress}`;
        heroPortal.style.clipPath = `circle(${exitProgress * 160}% at 50% 50%)`;
      }
    } else {
      if (heroHeadlineOverlay) {
        heroHeadlineOverlay.style.opacity = '1';
        heroHeadlineOverlay.style.transform = 'translateY(0)';
      }
      if (heroBottomGrid) {
        heroBottomGrid.style.opacity = '1';
        heroBottomGrid.style.transform = 'translateY(0)';
      }
      if (heroPortal) {
        heroPortal.style.opacity = '0';
        heroPortal.style.clipPath = 'circle(0% at 50% 50%)';
      }
    }

    if (p < 0.85) {
      state.hasConnectedOnce = false;
    } else if (!state.hasConnectedOnce) {
      state.hasConnectedOnce = true;
      playSparkChime();
    }
  }

  // Master GSAP Hero Timeline (scrub: 1.8)
  if (window.gsap && window.ScrollTrigger && heroTrack) {
    ScrollTrigger.create({
      trigger: '#heroTrack',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.8,
      onUpdate: (self) => {
        updateHeroUI(self.progress);
      }
    });
  }
  updateHeroUI(0);

  // =========================================================================
  // 7. SECTION 2: SCROLL-DRIVEN TYPOGRAPHY WARP TUNNEL
  //
  // ASWIN RAM starts 100% visible! Never a blank tunnel!
  // Transforms strictly on scroll: ASWIN RAM -> FULL-STACK DEV -> DIGITAL INNOVATION
  // =========================================================================
  const tunnelTrack = document.getElementById('tunnel');
  const wordUrNiche = document.getElementById('wordUrNiche');
  const wordEngineering = document.getElementById('wordEngineering');
  const wordInnovation = document.getElementById('wordInnovation');
  const tunnelProgressFill = document.getElementById('tunnelProgressFill');
  const tunnelCanvas = document.getElementById('tunnelCanvas');

  let tunnelCtx = null;
  let tunnelStars = [];
  let tunnelSpeedFactor = 3.5;

  if (tunnelCanvas) {
    tunnelCtx = tunnelCanvas.getContext('2d');
    function resizeTunnel() {
      tunnelCanvas.width = window.innerWidth;
      tunnelCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeTunnel);
    resizeTunnel();

    for (let i = 0; i < 180; i++) {
      tunnelStars.push({
        x: (Math.random() - 0.5) * 1600,
        y: (Math.random() - 0.5) * 1000,
        z: Math.random() * 1000 + 1,
        prevZ: 1000,
        baseSpeed: Math.random() * 3 + 4,
        color: Math.random() > 0.4 ? '#3b82f6' : '#ffffff'
      });
    }

    function renderTunnel() {
      const w = tunnelCanvas.width;
      const h = tunnelCanvas.height;
      const cx = w / 2;
      const cy = h / 2;

      tunnelCtx.fillStyle = 'rgba(7, 8, 10, 0.42)';
      tunnelCtx.fillRect(0, 0, w, h);

      for (let i = 0; i < tunnelStars.length; i++) {
        const s = tunnelStars[i];
        s.prevZ = s.z;
        s.z -= s.baseSpeed * tunnelSpeedFactor;

        if (s.z <= 0) {
          s.z = 1000;
          s.prevZ = 1000;
          s.x = (Math.random() - 0.5) * 1600;
          s.y = (Math.random() - 0.5) * 1000;
        }

        const k = 260 / s.z;
        const px = s.x * k + cx;
        const py = s.y * k + cy;

        const prevK = 260 / s.prevZ;
        const prevPx = s.x * prevK + cx;
        const prevPy = s.y * prevK + cy;

        if (px >= 0 && px <= w && py >= 0 && py <= h) {
          const alpha = Math.min(1, (1000 - s.z) / 400);
          tunnelCtx.strokeStyle = s.color;
          tunnelCtx.globalAlpha = alpha;
          tunnelCtx.lineWidth = Math.max(1, (1 - s.z / 1000) * 3);
          tunnelCtx.beginPath();
          tunnelCtx.moveTo(prevPx, prevPy);
          tunnelCtx.lineTo(px, py);
          tunnelCtx.stroke();
          tunnelCtx.globalAlpha = 1;
        }
      }
      requestAnimationFrame(renderTunnel);
    }
    requestAnimationFrame(renderTunnel);
  }

  const tunnelPortal = document.getElementById('tunnelPortal');

  // Master GSAP Timeline for Tunnel Typography
  if (window.gsap && window.ScrollTrigger && tunnelTrack) {
    const tunnelTL = gsap.timeline({
      scrollTrigger: {
        trigger: '#tunnel',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.5,
        onUpdate: (self) => {
          if (tunnelProgressFill) tunnelProgressFill.style.width = `${self.progress * 100}%`;
          tunnelSpeedFactor = 3.0 + self.progress * 7.0;

          // Seamless Light Iris Portal Transition into Section 3 (Isometric Stack)
          if (self.progress > 0.82) {
            const exitP = (self.progress - 0.82) / 0.18;
            if (tunnelPortal) {
              tunnelPortal.style.opacity = `${exitP}`;
              tunnelPortal.style.clipPath = `circle(${exitP * 160}% at 50% 50%)`;
            }
          } else {
            if (tunnelPortal) {
              tunnelPortal.style.opacity = '0';
              tunnelPortal.style.clipPath = 'circle(0% at 50% 50%)';
            }
          }
        }
      }
    });

    // Word 1: ASWIN RAM starts 100% visible!
    tunnelTL.fromTo('#wordUrNiche', {
      opacity: 1,
      scale: 1.0,
      filter: 'blur(0px)'
    }, {
      opacity: 0,
      scale: 1.35,
      filter: 'blur(16px)',
      duration: 0.32,
      ease: 'power1.inOut'
    }, 0.12);

    // Word 2: ENGINEERING scales in from 0.8 to 1.0, stays visible, then dissolves
    tunnelTL.fromTo('#wordEngineering', {
      opacity: 0,
      scale: 0.8,
      filter: 'blur(16px)'
    }, {
      opacity: 1,
      scale: 1.0,
      filter: 'blur(0px)',
      duration: 0.25,
      ease: 'power1.out'
    }, 0.28);

    tunnelTL.to('#wordEngineering', {
      opacity: 0,
      scale: 1.35,
      filter: 'blur(16px)',
      duration: 0.25,
      ease: 'power1.in'
    }, 0.58);

    // Word 3: DIGITAL INNOVATION scales in and remains bold and glowing
    tunnelTL.fromTo('#wordInnovation', {
      opacity: 0,
      scale: 0.8,
      filter: 'blur(16px)'
    }, {
      opacity: 1,
      scale: 1.0,
      filter: 'blur(0px)',
      duration: 0.28,
      ease: 'power1.out'
    }, 0.65);

    tunnelTL.to('#wordInnovation', {
      opacity: 0,
      scale: 1.45,
      filter: 'blur(22px)',
      duration: 0.20,
      ease: 'power2.in'
    }, 0.88);
  }

  // =========================================================================
  // 8. SECTION 3: 3D ISOMETRIC STACK SEQUENTIAL SCROLL
  // =========================================================================
  const isoCards = [
    document.getElementById('isoCard1'),
    document.getElementById('isoCard2'),
    document.getElementById('isoCard3'),
    document.getElementById('isoCard4'),
    document.getElementById('isoCard5')
  ];

  const hudLayerNumber = document.getElementById('hudLayerNumber');
  const hudTitle = document.getElementById('hudTitle');
  const hudDesc = document.getElementById('hudDesc');
  const hudDeliverables = document.getElementById('hudDeliverables');
  const dotPips = document.querySelectorAll('.dot-pip');

  function updateHUD(layerIndex) {
    if (layerIndex === state.activeLayerIndex) return;
    state.activeLayerIndex = layerIndex;
    const data = layersData[layerIndex];
    if (!data) return;

    if (hudLayerNumber) hudLayerNumber.textContent = `LAYER ${data.layer}`;
    if (hudTitle) hudTitle.textContent = data.title;
    if (hudDesc) hudDesc.textContent = data.desc;
    if (hudDeliverables) {
      hudDeliverables.innerHTML = data.deliverables.map(d => `<li>${d}</li>`).join('');
    }

    dotPips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx === layerIndex);
    });

    playTone(500 + layerIndex * 85, 'sine', 0.08, 0.03);
  }

  dotPips.forEach(pip => {
    pip.addEventListener('click', () => {
      const step = parseInt(pip.getAttribute('data-step'), 10);
      jumpToIsoLayer(step);
    });
  });

  function updateIsometricScroll(progress) {
    const p = Math.max(0, Math.min(1, progress));

    const ranges = [
      { start: 0.00, end: 0.20 },
      { start: 0.20, end: 0.40 },
      { start: 0.40, end: 0.60 },
      { start: 0.60, end: 0.80 },
      { start: 0.80, end: 1.00 }
    ];

    let currentActive = 0;
    for (let i = 0; i < ranges.length; i++) {
      if (p >= ranges[i].start) currentActive = i;
    }
    updateHUD(currentActive);

    // Card 1: Base Layer
    if (isoCards[0]) {
      const dim = p > 0.22 ? Math.max(0.65, 1 - (p - 0.22) * 0.8) : 1;
      isoCards[0].style.transform = `translateZ(0px) translateY(0px)`;
      isoCards[0].style.opacity = `${dim}`;
      isoCards[0].style.filter = `brightness(${dim})`;
    }

    // Cards 2 through 5 target landing positions
    const cardTransforms = [
      { z: 60, y: -25 },
      { z: 120, y: -50 },
      { z: 180, y: -75 },
      { z: 240, y: -100 }
    ];

    for (let i = 1; i <= 4; i++) {
      const card = isoCards[i];
      if (!card) continue;
      const target = cardTransforms[i - 1];
      const startP = ranges[i].start;
      const endP = startP + 0.16;

      if (p < startP) {
        card.style.transform = `translateZ(${target.z + 260}px) translateY(${target.y - 320}px)`;
        card.style.opacity = '0';
      } else if (p < endP) {
        const factor = (p - startP) / 0.16;
        const easeFactor = Math.sin((factor * Math.PI) / 2);
        const curZ = (target.z + 260) - easeFactor * 260;
        const curY = (target.y - 320) + easeFactor * 320;
        card.style.transform = `translateZ(${curZ}px) translateY(${curY}px)`;
        card.style.opacity = `${factor}`;
        card.style.filter = 'brightness(1)';
      } else {
        const isDimmed = i < currentActive;
        const dim = isDimmed ? 0.75 : 1;
        card.style.transform = `translateZ(${target.z}px) translateY(${target.y}px)`;
        card.style.opacity = `${dim}`;
        card.style.filter = `brightness(${dim})`;
      }
    }
  }

  // Bind Isometric Stack to GSAP ScrollTrigger
  const showcaseSection = document.getElementById('showcase');
  if (window.gsap && window.ScrollTrigger && showcaseSection) {
    ScrollTrigger.create({
      trigger: '#showcase',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.5,
      onUpdate: (self) => {
        updateIsometricScroll(self.progress);
      }
    });
  }
  updateIsometricScroll(0);

  isoCards.forEach((card, idx) => {
    if (!card) return;
    card.addEventListener('click', () => {
      if (state.activeLayerIndex === idx) {
        openModal(idx);
      } else {
        jumpToIsoLayer(idx);
      }
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (state.activeLayerIndex === idx) {
          openModal(idx);
        } else {
          jumpToIsoLayer(idx);
        }
      }
    });
  });

  // =========================================================================
  // 9. SELECTED WORKS: 3D MAGNETIC TILT, HOLOGRAPHIC SHEEN & FILTERING
  // =========================================================================
  const filterPills = document.querySelectorAll('.filter-pill');
  const workCards = document.querySelectorAll('.work-showcase-card');
  const worksGrid = document.getElementById('worksCardsGrid');

  const supportsHoverTilt = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  workCards.forEach(card => {
    if (!supportsHoverTilt) return;
    const glare = card.querySelector('.card-glare-sheen');
    let currentX = 0, currentY = 0;
    let targetX = 0, targetY = 0;
    let isHovered = false;
    let rafId = null;

    function animateTilt() {
      if (!isHovered) {
        currentX += (0 - currentX) * 0.1;
        currentY += (0 - currentY) * 0.1;
        if (Math.abs(currentX) > 0.05 || Math.abs(currentY) > 0.05) {
          card.style.transform = `perspective(1200px) rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg) translateY(0px)`;
          rafId = requestAnimationFrame(animateTilt);
        } else {
          card.style.transform = '';
        }
        return;
      }

      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      card.style.transform = `perspective(1200px) rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg) translateY(-8px)`;
      rafId = requestAnimationFrame(animateTilt);
    }

    card.addEventListener('mouseenter', () => {
      isHovered = true;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(animateTilt);
      playTone(720, 'sine', 0.06, 0.02);
    });

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      targetX = -((y - centerY) / centerY) * 10; // max 10deg
      targetY = ((x - centerX) / centerX) * 12;  // max 12deg

      if (glare) {
        const percentX = (x / rect.width) * 100;
        const percentY = (y / rect.height) * 100;
        glare.style.setProperty('--mouse-x', `${percentX}%`);
        glare.style.setProperty('--mouse-y', `${percentY}%`);
      }
    });

    card.addEventListener('mouseleave', () => {
      isHovered = false;
      targetX = 0;
      targetY = 0;
    });
  });

  if (window.gsap && window.ScrollTrigger && worksGrid && workCards.length) {
    gsap.fromTo('.work-showcase-card', {
      y: 90,
      opacity: 0,
      rotateX: 18,
      scale: 0.94
    }, {
      scrollTrigger: {
        trigger: '#worksCardsGrid',
        start: 'top 80%',
        toggleActions: 'play none none reverse'
      },
      y: 0,
      opacity: 1,
      rotateX: 0,
      scale: 1,
      duration: 1.1,
      stagger: 0.18,
      ease: 'power3.out',
      clearProps: 'transform'
    });
  }

  function filterWorks(cat) {
    filterPills.forEach(p => p.classList.toggle('active', p.getAttribute('data-category') === cat));
    workCards.forEach(card => {
      const cCat = card.getAttribute('data-category');
      if (cat === 'all' || cCat === cat) {
        card.style.display = '';
        card.style.opacity = '1';
        card.style.transform = '';
      } else {
        card.style.display = 'none';
        card.style.opacity = '0';
        card.style.transform = 'translateY(15px)';
      }
    });
    playTone(550, 'sine', 0.08, 0.03);
  }

  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      const cat = pill.getAttribute('data-category');
      filterWorks(cat);
    });
  });

  // =========================================================================
  // 11. SPRINT ESTIMATOR CONTROLLER
  // =========================================================================
  const calcChips = document.querySelectorAll('.calc-chip');
  const tierCards = document.querySelectorAll('.calc-tier-card');
  const tierRadios = document.querySelectorAll('.calc-tier-card input[name="scopeTier"]');
  const estDaysOutput = document.getElementById('estDaysOutput');
  const estDeliverablesOutput = document.getElementById('estDeliverablesOutput');
  const btnInitSprint = document.getElementById('btnInitSprint');

  const estimatorRates = {
    ecommerce: {
      mvp: { days: '7 – 10 Business Days', deliverables: 'Includes: Next.js Storefront + Tailwind CSS + Supabase Products + Responsive UI.' },
      production: { days: '14 – 18 Business Days', deliverables: 'Includes: Storefront + Custom Admin Dashboard + Stock, Offer & Order Management.' },
      bespoke: { days: '21 – 28 Business Days', deliverables: 'Includes: End-to-End Store + Admin Panel + Razorpay Payments + Customer & Owner Email Alerts.' }
    },
    portfolio: {
      mvp: { days: '4 – 6 Business Days', deliverables: 'Includes: Responsive Studio Website + Editorial Layouts + Live Vercel Deployment.' },
      production: { days: '8 – 12 Business Days', deliverables: 'Includes: Multi-Page Next.js Site + Interactive Motion + Contact & Lead Workflows.' },
      bespoke: { days: '14 – 18 Business Days', deliverables: 'Includes: Custom Interactive Showcase + Dynamic CMS/Database + Full SEO Setup.' }
    },
    college: {
      mvp: { days: '5 – 7 Business Days', deliverables: 'Includes: Product & Category CRUD + Supabase Integration + Clean Admin UI.' },
      production: { days: '10 – 14 Business Days', deliverables: 'Includes: Offer, Stock & Order Management + Role-Based Admin Access.' },
      bespoke: { days: '15 – 20 Business Days', deliverables: 'Includes: Full Operations Suite + Razorpay Reconciliation + Automated Email Notifications.' }
    },
    ai: {
      mvp: { days: '7 – 10 Business Days', deliverables: 'Includes: Next.js Frontend + Backend Routes + Supabase Auth & Database Setup.' },
      production: { days: '14 – 20 Business Days', deliverables: 'Includes: Full-Stack App + Custom Dashboard + Transactional Email Integration.' },
      bespoke: { days: '21 – 30 Business Days', deliverables: 'Includes: Complete End-to-End Product + Payments + Automated Workflows + Live Deployment.' }
    }
  };

  function recalculateSprint() {
    const data = estimatorRates[state.activeDiscipline]?.[state.activeTier];
    if (!data) return;
    if (estDaysOutput) estDaysOutput.textContent = data.days;
    if (estDeliverablesOutput) estDeliverablesOutput.textContent = data.deliverables;
  }

  calcChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const discipline = chip.getAttribute('data-type');
      if (!discipline || !(discipline in estimatorRates)) return;

      state.activeDiscipline = discipline;
      calcChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');

      recalculateSprint();
      playTone(620, 'sine', 0.08, 0.03);
    });
  });

  tierRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.activeTier = radio.value;
      tierCards.forEach(card => {
        card.classList.toggle('active', card.contains(radio));
      });
      recalculateSprint();
      playTone(660, 'sine', 0.08, 0.03);
    });
  });

  recalculateSprint();

  btnInitSprint?.addEventListener('click', () => {
    scrollToElement('contact');
    const briefArea = document.getElementById('projectBrief');
    if (briefArea) {
      briefArea.value = `[Inquiry via Sprint Estimator]\nDiscipline: ${state.activeDiscipline.toUpperCase()}\nScope Tier: ${state.activeTier.toUpperCase()}\nEstimated Timeline: ${estDaysOutput ? estDaysOutput.textContent : 'TBD'}\n\nDetails: `;
    }
    const verticalSelect = document.getElementById('projectVertical');
    if (verticalSelect) {
      verticalSelect.value = state.activeDiscipline;
    }
    showToast('✓ Sprint parameters loaded into Direct Dispatch!');
    playTone(740, 'sine', 0.12, 0.05);
  });

  // =========================================================================
  // 12. BLUEPRINT MODAL CONTROLLER
  // =========================================================================
  const modal = document.getElementById('projectModal');
  const modalClose = document.getElementById('modalClose');
  const modalDynamicContent = document.getElementById('modalDynamicContent');

  function openModal(layerIndex) {
    if (!modal) return;
    const data = layersData[layerIndex];
    if (!data) return;

    if (modalDynamicContent) {
      const liveLinkHtml = data.liveUrl
        ? `<a href="${data.liveUrl}" target="_blank" rel="noopener noreferrer" class="modal-live-link"><span>Visit Live Project</span><span>↗</span></a>`
        : '';
      modalDynamicContent.innerHTML = `
        <div class="modal-blueprint-card">
          <div class="modal-eyebrow">PROJECT SPECIFICATION // ${data.layer}</div>
          <h3 class="modal-heading">${data.title}</h3>
          <p class="modal-desc">${data.desc}</p>
          <div class="modal-deliverables-box">
            <span class="deliverables-title">FEATURES &amp; ARCHITECTURE</span>
            <ul class="modal-list">
              ${data.deliverables.map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
          <div class="modal-action-row" style="margin-top: 24px;">
            <button class="pill-btn cta-large" id="modalCommissionBtn" style="font-size: 0.92rem; padding: 12px 26px;">
              <span>Build Something Similar</span>
              <span class="cta-glyph">→</span>
            </button>
            ${liveLinkHtml}
          </div>
        </div>
      `;
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    playTone(540, 'sine', 0.12, 0.04);

    document.getElementById('modalCommissionBtn')?.addEventListener('click', () => {
      closeModal();
      scrollToElement('contact');
      const verticalSelect = document.getElementById('projectVertical');
      if (verticalSelect) {
        const valMap = ['ecommerce', 'portfolio', 'college', 'ai', 'fullstack'];
        verticalSelect.value = valMap[layerIndex] || 'ecommerce';
      }
    });
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.querySelectorAll('.open-blueprint-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const rawIdx = btn.getAttribute('data-layer') ?? btn.getAttribute('data-index') ?? '0';
      const idx = parseInt(rawIdx, 10);
      openModal(idx);
    });
  });

  document.getElementById('hudInspectBtn')?.addEventListener('click', () => {
    openModal(state.activeLayerIndex);
  });

  // =========================================================================
  // 13. DIRECT DISPATCH TRANSMISSION FORM
  // =========================================================================
  const contactForm = document.getElementById('contactForm');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('clientName')?.value || 'Client';
    showToast(`✓ Transmission dispatched, ${name}. We'll respond within 4 hours.`);
    playTone(880, 'sine', 0.15, 0.06);
    contactForm.reset();
  });

  // =========================================================================
  // 14. BACK TO TOP
  // =========================================================================
  document.getElementById('backToTop')?.addEventListener('click', () => {
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { duration: 1.6 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    playTone(720, 'sine', 0.1, 0.04);
  });

})();
