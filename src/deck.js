(() => {
  const slides = [...document.querySelectorAll('.deck-slide')];
  const kickerText = document.getElementById('kickerText');
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const orbBtns = [...document.querySelectorAll('#orbRail .orb-btn')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)');

  // Desktop Smooth-Wheel Lerp (off on touch / <=900px / reduced-motion; syncs external scroll)
  let targetY = window.scrollY;
  let currentY = targetY;
  let lastScriptedY = targetY;
  let rafId = null;

  const lerpEnabled = () => window.innerWidth > 900 && !reduced.matches && !coarse.matches;
  const clampY = (y) => {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.max(0, Math.min(max, y));
  };

  function stepScroll() {
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      window.scrollTo(0, currentY);
      lastScriptedY = window.scrollY;
      rafId = null;
      if (toolsWheelController) toolsWheelController.clearStepping();
      return;
    }
    currentY += diff * 0.11;
    window.scrollTo(0, currentY);
    lastScriptedY = window.scrollY;
    rafId = requestAnimationFrame(stepScroll);
  }

  // Hook for Slide 04 Warframe Spiral Wheel scroll pacing (1 tick = 1 slot, step 16 = ghost reveal, next tick releases)
  let toolsWheelController = null;
  let getToolsActiveIndex = () => 0;
  let getToolsGhostRevealed = () => false;
  let getToolsRunwayEndY = () => 0;
  let onToolsSync = null;
  let isProjectModalOpen = () => false;

  window.addEventListener('wheel', (e) => {
    if (isProjectModalOpen()) return;
    if (!lerpEnabled() || e.ctrlKey) return;
    if (toolsWheelController && toolsWheelController.handleWheel(e)) {
      return;
    }
    e.preventDefault();
    const mult = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
    let nextTargetY = clampY(targetY + e.deltaY * mult);
    if (e.deltaY > 0 && toolsWheelController && toolsWheelController.getRunwayTopY) {
      const topY = toolsWheelController.getRunwayTopY();
      if (currentY < topY - 4 && nextTargetY > topY) {
        nextTargetY = topY;
      }
    } else if (e.deltaY < 0 && toolsWheelController && toolsWheelController.getRunwayEndY) {
      const endY = toolsWheelController.getRunwayEndY();
      if (currentY > endY + 4 && nextTargetY < endY) {
        nextTargetY = endY;
      }
    }
    targetY = nextTargetY;
    if (!rafId) rafId = requestAnimationFrame(stepScroll);
  }, { passive: false });

  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - lastScriptedY) <= 1) return;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (toolsWheelController) toolsWheelController.clearStepping();
    targetY = currentY = lastScriptedY = window.scrollY;
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (rafId && !lerpEnabled()) { cancelAnimationFrame(rafId); rafId = null; }
    targetY = clampY(targetY);
    currentY = lastScriptedY = window.scrollY;
  });

  function scrollToTarget(selector) {
    const el = selector ? document.querySelector(selector) : null;
    if (!el) return;
    const y = clampY(el.getBoundingClientRect().top + window.scrollY);
    if (lerpEnabled()) {
      currentY = window.scrollY;
      targetY = y;
      if (!rafId) rafId = requestAnimationFrame(stepScroll);
    } else {
      window.scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
  }

  // Active slide sync via viewport intersection check (accurate for tall Slide 04 & 3-page Slide 05)
  function setActiveSlide(slide) {
    if (!slide) return;
    const { slide: idx, num, name } = slide.dataset;
    if (kickerText) kickerText.textContent = `${num} / ${name}`;
    navLinks.forEach((n) => n.classList.toggle('is-active', n.dataset.target === `#${slide.id}`));
    orbBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.index === idx));
  }

  function syncActiveSlide() {
    if (!slides.length) return;
    const vh = window.innerHeight || 1;
    const probeY = vh * 0.45;
    let best = null;
    let bestVisible = -1;

    slides.forEach((s) => {
      const r = s.getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY) {
        best = s;
      }
    });

    if (!best) {
      slides.forEach((s) => {
        const r = s.getBoundingClientRect();
        const visible = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top));
        if (visible > bestVisible) {
          bestVisible = visible;
          best = s;
        }
      });
    }

    setActiveSlide(best || slides[0]);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && (entry.intersectionRatio >= 0.04 || entry.boundingClientRect.top < window.innerHeight * 0.9)) {
        entry.target.classList.add('is-inview');
      }
    });
    syncActiveSlide();
  }, { threshold: [0, 0.02, 0.12, 0.35, 0.55, 0.75] });

  slides.forEach((s) => observer.observe(s));
  window.addEventListener('scroll', syncActiveSlide, { passive: true });
  window.addEventListener('resize', syncActiveSlide);
  syncActiveSlide();

  // Orb / Nav / Brand / CTA smooth scroll
  document.querySelectorAll('[data-target]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToTarget(el.dataset.target);
    });
  });

  // 3D Pillar Card click & Enter/Space flip
  document.querySelectorAll('.pillar-card').forEach((card) => {
    const toggle = () => {
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
    };
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });

  // Slide 01 portrait smooth RAF lerp parallax (zero edge snap, 0% idle CPU)
  const slide01 = document.getElementById('slide-01');
  const portrait = document.getElementById('heroPortrait');
  if (slide01 && portrait) {
    let curX = 0, curY = 0, targetX = 0, targetY = 0;
    let inFrame = false;
    let rafId = null;

    const tick = () => {
      const ease = inFrame ? 0.045 : 0.032;
      curX += (targetX - curX) * ease;
      curY += (targetY - curY) * ease;
      if (Math.abs(targetX - curX) < 0.04 && Math.abs(targetY - curY) < 0.04) {
        curX = targetX;
        curY = targetY;
        portrait.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
        rafId = null;
        return;
      }
      portrait.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
      rafId = requestAnimationFrame(tick);
    };

    const kick = () => { if (!rafId) rafId = requestAnimationFrame(tick); };

    const driftHome = () => {
      inFrame = false;
      targetX = 0;
      targetY = 0;
      kick();
    };

    window.addEventListener('mousemove', (e) => {
      if (reduced.matches || window.innerWidth <= 900) return;
      inFrame = true;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetX = nx * 16;
      targetY = ny * 10;
      kick();
    }, { passive: true });

    document.documentElement.addEventListener('mouseleave', driftHome);
    window.addEventListener('blur', driftHome);
  }

  // Frosted fixed header when scrolled past top
  const siteHeader = document.querySelector('.site-header--fixed');
  if (siteHeader) {
    const syncHeader = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  // Proximity tapered pen-check under RIC (GPU clip-path left->right draw + smooth fade rewind)
  const ricLockup = document.getElementById('ricLockup');
  const ricCheckSvg = document.getElementById('ricCheckSvg');
  if (ricLockup && ricCheckSvg) {
    const isTouchOrReduced = reduced.matches || window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;

    if (isTouchOrReduced) {
      ricCheckSvg.style.opacity = '0.9';
    } else {
      let cur = 0, tgt = 0, penRaf = null;
      const maxR = 380, innerR = 75, ease = 0.085;
      const feather = 22; // soft feathered edge width (%)

      const applyMask = (p) => {
        const head = p * (100 + feather);
        const solid = Math.max(0, head - feather);
        const grad = `linear-gradient(90deg, #000 ${solid.toFixed(1)}%, transparent ${head.toFixed(1)}%)`;
        ricCheckSvg.style.webkitMaskImage = grad;
        ricCheckSvg.style.maskImage = grad;
        ricCheckSvg.style.opacity = Math.min(1, p * 1.35).toFixed(3);
      };
      applyMask(0);

      const tickPen = () => {
        cur += (tgt - cur) * ease;
        if (Math.abs(tgt - cur) < 0.002) {
          cur = tgt;
          penRaf = null;
        } else {
          penRaf = requestAnimationFrame(tickPen);
        }
        applyMask(cur);
      };
      const kickPen = () => { if (!penRaf) penRaf = requestAnimationFrame(tickPen); };
      const rewindPen = () => { tgt = 0; kickPen(); };

      window.addEventListener('mousemove', (e) => {
        if (window.innerWidth <= 900) return;
        const r = ricLockup.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
        tgt = Math.max(0, Math.min(1, 1 - (dist - innerR) / (maxR - innerR)));
        kickPen();
      }, { passive: true });
      document.documentElement.addEventListener('mouseleave', rewindPen);
      window.addEventListener('blur', rewindPen);
    }
  }

  // Slide 03 Experience 5-Row Accordion (Latched-Downward / Reverse-Upward Scrub + Manual Override)
  const expAccordion = document.getElementById('expAccordion');
  if (expAccordion) {
    const rows = [...expAccordion.querySelectorAll('.exp-row')].map((row, idx) => {
      const trigger = row.querySelector('.exp-trigger');
      const panel = row.querySelector('.exp-panel');
      const inner = row.querySelector('.exp-panel-inner');
      return {
        row,
        trigger,
        panel,
        inner,
        height: 0,
        cur: 0,
        tgt: 0,
        override: null,
        overrideScrollY: 0,
        mobileOpen: idx === 0
      };
    }).filter((s) => s.trigger && s.panel && s.inner);

    const isDesktopScrub = () => window.innerWidth > 900 && !reduced.matches;

    const measureHeights = () => {
      rows.forEach((s) => {
        s.height = Math.ceil(Math.max(s.inner.getBoundingClientRect().height, s.inner.offsetHeight));
      });
    };

    const applyRow = (s, v) => {
      const clamped = Math.max(0, Math.min(1, v));
      s.row.style.setProperty('--row-open', clamped.toFixed(4));
      s.panel.style.height = clamped <= 0.001
        ? '0px'
        : clamped >= 0.999
          ? 'auto'
          : `${(s.height * clamped).toFixed(2)}px`;
      const opT = Math.max(0, Math.min(1, (clamped - 0.12) / 0.50));
      s.inner.style.opacity = (opT * opT * (3 - 2 * opT)).toFixed(3);
      const expanded = clamped >= 0.5;
      s.trigger.setAttribute('aria-expanded', String(expanded));
      s.panel.setAttribute('aria-hidden', String(!expanded));
      s.row.classList.toggle('is-open', expanded);
    };

    const computeTargets = () => {
      const scrub = isDesktopScrub();
      const sy = window.scrollY;
      const vh = window.innerHeight || 1;
      // Middle-viewport triphook: stays closed until 73% vh, fully opens at 53% vh.
      const startY = vh * 0.73;
      const endY = vh * 0.53;
      const span = Math.max(1, startY - endY);

      rows.forEach((s) => {
        if (!scrub) {
          s.override = null;
          s.tgt = s.mobileOpen ? 1 : 0;
          return;
        }
        if (s.override !== null && Math.abs(sy - s.overrideScrollY) > 120) {
          s.override = null;
        }
        if (s.override !== null) {
          s.tgt = s.override;
          return;
        }
        const rowTop = s.row.getBoundingClientRect().top;
        if (rowTop <= endY) {
          s.tgt = 1;
        } else if (rowTop >= startY) {
          s.tgt = 0;
        } else {
          const p = (startY - rowTop) / span;
          s.tgt = p * p * (3 - 2 * p);
        }
      });
    };

    let expRaf = null;
    let lastTime = 0;

    const tickExp = (now) => {
      const dt = lastTime ? Math.min(64, Math.max(0, now - lastTime)) : 16.67;
      lastTime = now;

      if (isDesktopScrub()) {
        computeTargets();
      }

      const alpha = reduced.matches ? 1 : 1 - Math.exp(-dt / 85);
      let moving = false;

      rows.forEach((s) => {
        if (Math.abs(s.tgt - s.cur) < 0.002 || reduced.matches) {
          s.cur = s.tgt;
        } else {
          s.cur += (s.tgt - s.cur) * alpha;
          moving = true;
        }
        applyRow(s, s.cur);
      });

      if (moving) {
        expRaf = requestAnimationFrame(tickExp);
      } else {
        expRaf = null;
        lastTime = 0;
      }
    };

    const kickExp = () => {
      if (!expRaf) {
        lastTime = 0;
        expRaf = requestAnimationFrame(tickExp);
      }
    };

    const syncExp = (immediate = false) => {
      computeTargets();
      if (immediate || reduced.matches) {
        if (expRaf) { cancelAnimationFrame(expRaf); expRaf = null; }
        lastTime = 0;
        rows.forEach((s) => {
          s.cur = s.tgt;
          applyRow(s, s.cur);
        });
      } else {
        kickExp();
      }
    };

    rows.forEach((s) => {
      s.trigger.addEventListener('click', () => {
        if (isDesktopScrub()) {
          const isOpen = s.override !== null ? s.override >= 0.5 : s.tgt >= 0.5;
          s.override = isOpen ? 0 : 1;
          s.overrideScrollY = window.scrollY;
          s.tgt = s.override;
          kickExp();
        } else {
          s.mobileOpen = !s.mobileOpen;
          syncExp(reduced.matches);
        }
      });
    });

    measureHeights();
    syncExp(true);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureHeights();
        rows.forEach((s) => applyRow(s, s.cur));
      });
    }

    const slide03 = document.getElementById('slide-03');
    window.addEventListener('scroll', () => {
      if (!isDesktopScrub()) return;
      if (slide03) {
        const r = slide03.getBoundingClientRect();
        if (r.bottom < -120 || r.top > window.innerHeight + 120) return;
      }
      syncExp(false);
    }, { passive: true });

    window.addEventListener('resize', () => {
      measureHeights();
      syncExp(reduced.matches);
    });

    if (reduced.addEventListener) {
      reduced.addEventListener('change', () => {
        measureHeights();
        syncExp(true);
      });
    }
  }

  // Slide 04: Warframe-Inspired Infinite Spiral Tool Wheel
  const slide04 = document.getElementById('slide-04');
  const toolsRunway = document.getElementById('toolsRunway');
  const toolsWheelShell = document.getElementById('toolsWheelShell');
  const toolsWheelSvg = document.getElementById('toolsWheelSvg');
  const toolsWedgesLayer = document.getElementById('toolsWedgesLayer');
  const toolsActiveDiamond = document.getElementById('toolsActiveDiamond');
  const toolsHubCat = document.getElementById('toolsHubCat');
  const toolsHubTitle = document.getElementById('toolsHubTitle');
  const toolsHubDesc = document.getElementById('toolsHubDesc');
  const toolsHubCounter = document.getElementById('toolsHubCounter');

  if (slide04 && toolsWheelShell && toolsWheelSvg && toolsWedgesLayer && toolsActiveDiamond) {
    const TOOLS = [
      { short: 'RYOS',       title: 'Ryos Framework',        cat: 'AI OPERATIONS',    desc: 'Anti-hallucination rules and multi-model workflows that keep builds grounded.' },
      { short: 'AI MODELS',  title: 'Claude · Gemini · GPT', cat: 'AI ORCHESTRATION', desc: 'Directed across audits, specs, and AI-assisted code with clear verification gates.' },
      { short: 'VS CODE',    title: 'VS Code & CLI',         cat: 'DEVELOPMENT',      desc: 'Daily workspace for local builds, terminal scripts, and disciplined code reviews.' },
      { short: 'GITHUB',     title: 'Git & GitHub',          cat: 'VERSION CONTROL',  desc: 'Clean checkpoints, concise documentation, and public releases under ricorai.' },
      { short: 'C# .NET',    title: 'C# (.NET csc.exe)',     cat: 'WINDOWS NATIVE',   desc: 'Zero-dependency 4–85 KB desktop utilities replacing heavy multi-megabyte runtimes.' },
      { short: 'POWERSHELL', title: 'PowerShell & Batch',    cat: 'WINDOWS OPS',      desc: 'System diagnostics, UTF-8 safe automation, and clean detached background tasks.' },
      { short: 'ADGUARD',    title: 'AdGuard & DNS',         cat: 'NETWORKING',       desc: 'Router DHCP static leases, primary/secondary DNS failover, and LAN forensics.' },
      { short: 'WINDIVERT',  title: 'WinDivert & Playit',    cat: 'INFRASTRUCTURE',   desc: 'Dual-NIC packet gating and CGNAT-safe UDP tunnels for self-hosted game servers.' },
      { short: 'CLOUDFLARE', title: 'Cloudflare Workers',    cat: 'EDGE WEB',         desc: 'Zero-npm edge relays, KV state-diffing queues, D1 storage, and Pages dashboards.' },
      { short: 'HTML / CSS', title: 'HTML · CSS · SVG',      cat: 'WEB & MOCKS',      desc: 'Lightweight portals, custom SVG interactions, and measured pixel-accurate UIs.' },
      { short: 'DEVTOOLS',   title: 'Browser DevTools',      cat: 'MANUAL QA',        desc: 'Viewport checks, DPI scaling audits, and real-device verification before shipping.' },
      { short: 'WORKSPACE',  title: 'Google Workspace',      cat: 'OPS & DATA',       desc: 'Structured Sheets pipelines, tailored Docs resumes, and organized Drive tracking.' },
      { short: 'EXCEL',      title: 'Excel & DocuSign',      cat: 'BUSINESS OPS',     desc: '240-row ledger cleanup, VBA/AHK workflow macros, and remote lease coordination.' },
      { short: 'MARKDOWN',   title: 'Markdown & Obsidian',   cat: 'DOCUMENTATION',    desc: 'Plain-English operator guides, context maps, and structured local knowledge bases.' },
      { short: 'CANVA',      title: 'Canva Studio',          cat: 'UI DRAFTING',      desc: 'Rapid visual drafting tables and layout iteration before reverse-engineering to code.' },
      { short: 'SQLITE',     title: 'SQLite & D1',           cat: 'DATA LAYER',       desc: 'Lightweight local databases, role migrations, and serverless Cloudflare D1 storage.' }
    ];

    const SLOTS_PER_TURN = 12;
    const STEP_DEG = 360 / SLOTS_PER_TURN;
    const GAP_DEG = 2.6;
    const R_INNER = 172;
    const R_OUTER = 312;
    const CORNER_R = 9;
    const POP_OUT = 18;
    const R_TEXT_MID = (R_INNER + R_OUTER) * 0.5;
    // Green-check fade zone: 10-11 o'clock right behind active wedge, bottom ring 100% solid!
    const POOL_MIN = -2;
    const POOL_MAX = 11;

    const TOTAL_RUNWAY_STEPS = TOOLS.length; // 16: steps 0..15 = Slots 01..16, step 16 = Ghost Reveal beat
    const mod = (n, m) => ((n % m) + m) % m;
    const clampIdx = (n) => Math.max(0, Math.min(TOOLS.length - 1, n));
    const clampRunwayStep = (n) => Math.max(0, Math.min(TOTAL_RUNWAY_STEPS, n));

    function buildWedgePath(rIn, rOut, halfSpanDeg, cornerR) {
      const toRad = (deg) => (deg * Math.PI) / 180;
      const a0 = -90 - halfSpanDeg;
      const a1 = -90 + halfSpanDeg;
      const dOut = (cornerR / rOut) * (180 / Math.PI);
      const dIn = (cornerR / rIn) * (180 / Math.PI);
      const pt = (r, deg) => [r * Math.cos(toRad(deg)), r * Math.sin(toRad(deg))];

      const [ox0, oy0] = pt(rOut, a0 + dOut);
      const [ox1, oy1] = pt(rOut, a1 - dOut);
      const [oxC1, oyC1] = pt(rOut, a1);
      const [rx1, ry1] = pt(rOut - cornerR, a1);
      const [rx2, ry2] = pt(rIn + cornerR, a1);
      const [ixC1, iyC1] = pt(rIn, a1);
      const [ix1, iy1] = pt(rIn, a1 - dIn);
      const [ix0, iy0] = pt(rIn, a0 + dIn);
      const [ixC0, iyC0] = pt(rIn, a0);
      const [lx2, ly2] = pt(rIn + cornerR, a0);
      const [lx1, ly1] = pt(rOut - cornerR, a0);
      const [oxC0, oyC0] = pt(rOut, a0);

      return [
        `M ${ox0.toFixed(2)} ${oy0.toFixed(2)}`,
        `A ${rOut} ${rOut} 0 0 1 ${ox1.toFixed(2)} ${oy1.toFixed(2)}`,
        `Q ${oxC1.toFixed(2)} ${oyC1.toFixed(2)} ${rx1.toFixed(2)} ${ry1.toFixed(2)}`,
        `L ${rx2.toFixed(2)} ${ry2.toFixed(2)}`,
        `Q ${ixC1.toFixed(2)} ${iyC1.toFixed(2)} ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
        `A ${rIn} ${rIn} 0 0 0 ${ix0.toFixed(2)} ${iy0.toFixed(2)}`,
        `Q ${ixC0.toFixed(2)} ${iyC0.toFixed(2)} ${lx2.toFixed(2)} ${ly2.toFixed(2)}`,
        `L ${lx1.toFixed(2)} ${ly1.toFixed(2)}`,
        `Q ${oxC0.toFixed(2)} ${oyC0.toFixed(2)} ${ox0.toFixed(2)} ${oy0.toFixed(2)}`,
        'Z'
      ].join(' ');
    }

    const WEDGE_D = buildWedgePath(R_INNER, R_OUTER, (STEP_DEG - GAP_DEG) / 2, CORNER_R);
    const pool = [];
    let runwayStep = 0;
    let activeIdx = 0;
    let ghostRevealed = false;
    let smoothFocus = 0;
    let smoothMarkerDeg = 0;
    let wheelAccum = 0;
    let lastWheelTs = 0;
    const NOTCH_PX = 85;
    let wheelRaf = null;
    let wheelStepping = false;
    let lastZKey = '';

    function updateHub() {
      const item = TOOLS[activeIdx];
      if (toolsHubCat) toolsHubCat.textContent = item.cat;
      if (toolsHubTitle) toolsHubTitle.textContent = item.title;
      if (toolsHubDesc) toolsHubDesc.textContent = item.desc;
      if (toolsHubCounter) toolsHubCounter.textContent = `${activeIdx + 1}/${TOOLS.length}`;
    }

    function kickWheel() {
      if (!wheelRaf) wheelRaf = requestAnimationFrame(renderWheel);
    }

    function setRunwayStep(nextStep, immediate = false) {
      const clampedStep = clampRunwayStep(nextStep);
      const nextIdx = Math.min(TOOLS.length - 1, clampedStep);
      const nextGhost = clampedStep >= TOOLS.length;
      const stepChanged = clampedStep !== runwayStep;
      const idxChanged = nextIdx !== activeIdx;
      const ghostChanged = nextGhost !== ghostRevealed;

      if (!stepChanged && !idxChanged && !ghostChanged && !immediate) return false;

      runwayStep = clampedStep;
      activeIdx = nextIdx;
      ghostRevealed = nextGhost;

      if (idxChanged || ghostChanged || immediate) {
        if (immediate || reduced.matches) {
          smoothFocus = activeIdx;
          smoothMarkerDeg = activeIdx * STEP_DEG;
        }
        if (idxChanged || immediate) updateHub();
        kickWheel();
      }
      if (onToolsSync) onToolsSync(immediate);
      return true;
    }

    getToolsActiveIndex = () => activeIdx;
    getToolsGhostRevealed = () => ghostRevealed;
    getToolsRunwayEndY = () => {
      const { topY, runway } = getRunwayMetrics();
      return topY + runway;
    };

    // Build 14-slot scroll-only SVG pool (no click/hover handlers)
    for (let slot = POOL_MIN; slot <= POOL_MAX; slot++) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'tools-wedge-group');

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'tools-wedge-path');
      path.setAttribute('d', WEDGE_D);

      const textWrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const numText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      numText.setAttribute('class', 'tools-wedge-num');
      numText.setAttribute('y', '-12');

      const labelText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      labelText.setAttribute('class', 'tools-wedge-label');
      labelText.setAttribute('y', '13');

      textWrap.appendChild(numText);
      textWrap.appendChild(labelText);
      g.appendChild(path);
      g.appendChild(textWrap);
      toolsWedgesLayer.appendChild(g);

      pool.push({ id: slot - POOL_MIN, g, textWrap, numText, labelText, currentLogical: null });
    }

    // Exact wheel_lab.html green-check continuous spiral curve:
    // - 0 <= d <= +8.2: 100% solid outer ring (bottom completely filled)
    // - +8.2 < d < +11.55: smoothstep 3-slot fade right behind active wedge (10-11 o'clock)
    // - -0.95 < d < 0: clean exit to 0.00 so no two wedges ever collide
    function computeSpiralState(d) {
      const activeProx = Math.max(0, 1 - Math.abs(d) * 1.15);
      const pop = POP_OUT * Math.pow(activeProx, 2.2);

      let tuck = 0;
      if (d < 0) {
        tuck = Math.min(1, -d / 0.95);
      } else if (d > 8.2) {
        tuck = Math.min(1, (d - 8.2) / 3.35);
      }

      const s = tuck * tuck * (3 - 2 * tuck);
      const scale = 1 - s * 0.16;
      const radialShift = pop - s * 18;
      const opacity = Math.max(0, 1 - Math.pow(s, 1.15));
      return { scale, radialShift, opacity, tuck: s };
    }

    function renderWheel() {
      const diff = activeIdx - smoothFocus;
      let moving = false;
      if (Math.abs(diff) < 0.0005 || reduced.matches) {
        smoothFocus = activeIdx;
      } else {
        smoothFocus += diff * 0.20;
        moving = true;
      }

      const targetDeg = activeIdx * STEP_DEG;
      const degDiff = targetDeg - smoothMarkerDeg;
      if (Math.abs(degDiff) < 0.02 || reduced.matches) {
        smoothMarkerDeg = targetDeg;
      } else {
        smoothMarkerDeg += degDiff * 0.24;
        moving = true;
      }

      const base = Math.round(smoothFocus);
      const renderEntries = [];

      for (let p = 0; p < pool.length; p++) {
        const offset = POOL_MIN + p; // -2 .. +11
        const logicalIdx = base + offset;
        const entry = pool[p];

        const d = logicalIdx - smoothFocus;
        const st = computeSpiralState(d);
        if (st.opacity <= 0.008) {
          entry.g.style.display = 'none';
          continue;
        }

        const realIdx = mod(logicalIdx, TOOLS.length);
        entry.g.style.display = '';

        const isAct = logicalIdx === activeIdx;
        entry.g.classList.toggle('is-active', isAct);

        if (entry.currentLogical !== realIdx) {
          entry.currentLogical = realIdx;
          entry.numText.textContent = String(realIdx + 1).padStart(2, '0');
          entry.labelText.textContent = TOOLS[realIdx].short;
        }

        const clockDeg = mod(logicalIdx, SLOTS_PER_TURN) * STEP_DEG;
        entry.g.setAttribute(
          'transform',
          `rotate(${clockDeg}) translate(0, ${(-st.radialShift).toFixed(2)}) scale(${st.scale.toFixed(4)})`
        );
        entry.g.style.opacity = st.opacity.toFixed(3);
        entry.textWrap.setAttribute(
          'transform',
          `translate(0, ${(-R_TEXT_MID).toFixed(2)}) rotate(${-clockDeg})`
        );

        const zScore = isAct ? 1000 : (1 - st.tuck) * 100 - d * 0.5;
        renderEntries.push({ id: entry.id, g: entry.g, zScore });
      }

      renderEntries.sort((a, b) => a.zScore - b.zScore);
      const zKey = renderEntries.map((r) => r.id).join(',');
      if (zKey !== lastZKey) {
        lastZKey = zKey;
        for (const r of renderEntries) {
          toolsWedgesLayer.appendChild(r.g);
        }
      }

      const diamondR = R_OUTER + POP_OUT + 18;
      const rad = ((smoothMarkerDeg - 90) * Math.PI) / 180;
      const markerTransform = `translate(${(diamondR * Math.cos(rad)).toFixed(2)}, ${(diamondR * Math.sin(rad)).toFixed(2)})`;
      toolsActiveDiamond.setAttribute('transform', markerTransform);

      if (moving) {
        wheelRaf = requestAnimationFrame(renderWheel);
      } else {
        wheelRaf = null;
      }
    }

    // Sticky scroll runway metrics anchored to #toolsRunway (after scrolling past the header!)
    function getRunwayMetrics() {
      const host = toolsRunway || slide04;
      const rect = host.getBoundingClientRect();
      const topY = rect.top + window.scrollY;
      const runway = Math.max(1, host.offsetHeight - window.innerHeight);
      return { rect, topY, runway };
    }

    // Native scroll listener -> drives wheel smoothly on Android touch-scroll, scrollbar drag, and desktop!
    function syncWheelFromScroll() {
      if (wheelStepping) return;
      const { topY, runway } = getRunwayMetrics();
      const progress = Math.max(0, Math.min(1, (window.scrollY - topY) / runway));
      const step = Math.round(progress * TOTAL_RUNWAY_STEPS);
      setRunwayStep(step);
    }

    window.addEventListener('scroll', syncWheelFromScroll, { passive: true });
    window.addEventListener('resize', syncWheelFromScroll);

    // Desktop 1-tick = 1-slot pacing inside sticky runway; step 16 reveals ghost trail, next tick releases -> Section 05
    toolsWheelController = {
      clearStepping() {
        wheelStepping = false;
      },
      getRunwayTopY() {
        return getRunwayMetrics().topY;
      },
      getRunwayEndY() {
        const { topY, runway } = getRunwayMetrics();
        return topY + runway;
      },
      handleWheel(e) {
        const { rect, topY, runway } = getRunwayMetrics();
        const inRunway = rect.top <= 48 && rect.bottom >= window.innerHeight - 48;
        if (!inRunway) return false;

        const mult = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
        const dy = e.deltaY * mult;
        if (dy === 0) return false;

        // At step 16 (ghost trail revealed) scrolling down -> release cleanly into Section 05!
        if (dy > 0 && runwayStep >= TOTAL_RUNWAY_STEPS) return false;
        // At step 0 (Slot 01) scrolling up -> release cleanly back into Section 03!
        if (dy < 0 && runwayStep <= 0) return false;

        e.preventDefault();
        const now = performance.now();
        if (now - lastWheelTs > 180 || (wheelAccum !== 0 && ((dy > 0) !== (wheelAccum > 0)))) {
          wheelAccum = 0;
        }
        lastWheelTs = now;
        wheelAccum += dy;

        let steps = 0;
        while (Math.abs(wheelAccum) >= NOTCH_PX) {
          steps += wheelAccum > 0 ? 1 : -1;
          wheelAccum -= (wheelAccum > 0 ? NOTCH_PX : -NOTCH_PX);
        }
        if (Math.abs(dy) >= NOTCH_PX) wheelAccum = 0;

        if (steps !== 0) {
          const prevStep = runwayStep;
          const nextStep = clampRunwayStep(runwayStep + steps);
          const nextY = clampY(topY + (nextStep / TOTAL_RUNWAY_STEPS) * runway);
          if (nextStep === TOTAL_RUNWAY_STEPS) {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = null;
            }
            wheelStepping = false;
            window.scrollTo(0, nextY);
            targetY = currentY = lastScriptedY = window.scrollY;
            setRunwayStep(nextStep);
          } else if (prevStep === TOTAL_RUNWAY_STEPS && nextStep === TOTAL_RUNWAY_STEPS - 1) {
            // Keep scrollY parked at runwayEndY while ghost smoothly fades out in place (zero USB-unplug slide!)
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = null;
            }
            wheelStepping = false;
            const endY = clampY(topY + runway);
            window.scrollTo(0, endY);
            targetY = currentY = lastScriptedY = window.scrollY;
            setRunwayStep(nextStep);
          } else {
            wheelStepping = true;
            targetY = nextY;
            if (!rafId) rafId = requestAnimationFrame(stepScroll);
            setRunwayStep(nextStep);
          }
        }
        return true;
      }
    };

    window.__toolsWheel = {
      jumpTo: (stepOrIdx) => {
        const clamped = clampRunwayStep(stepOrIdx);
        const { topY, runway } = getRunwayMetrics();
        const y = clampY(topY + (clamped / TOTAL_RUNWAY_STEPS) * runway);
        wheelStepping = false;
        window.scrollTo(0, y);
        targetY = currentY = lastScriptedY = y;
        setRunwayStep(clamped, true);
      },
      getIndex: () => activeIdx,
      getStep: () => runwayStep,
      isGhostRevealed: () => ghostRevealed
    };

    updateHub();
    syncWheelFromScroll();
    renderWheel();
  }

  // Slide 05: Continuous Bezier Trail + 10 Alternating Milestones + Case Drawer Modal
  const slide05 = document.getElementById('slide-05');
  const projectsTrailStage = document.getElementById('projectsTrailStage');
  const projectsTrailSvg = document.getElementById('projectsTrailSvg');
  const projectsTrailGhost = document.getElementById('projectsTrailGhost');
  const projectsTrailActive = document.getElementById('projectsTrailActive');
  const projectsTrailMask = document.getElementById('projectsTrailMask');
  const projectsTrailMaskPath = document.getElementById('projectsTrailMaskPath');
  const projectsList = document.getElementById('projectsList');
  const projectsTrailEnd = document.getElementById('projectsTrailEnd');

  const projectModal = document.getElementById('projectModal');
  const projectModalClose = document.getElementById('projectModalClose');
  const projectModalKicker = document.getElementById('projectModalKicker');
  const projectModalTitle = document.getElementById('projectModalTitle');
  const projectModalCategory = document.getElementById('projectModalCategory');
  const projectModalTimeline = document.getElementById('projectModalTimeline');
  const projectModalProof = document.getElementById('projectModalProof');
  const projectModalProblem = document.getElementById('projectModalProblem');
  const projectModalBuilt = document.getElementById('projectModalBuilt');
  const projectModalOutcome = document.getElementById('projectModalOutcome');
  const projectModalActionSlot = document.getElementById('projectModalActionSlot');

  if (slide05 && projectsTrailStage && projectsTrailSvg && projectsTrailGhost && projectsTrailActive && projectsTrailMaskPath && projectsList) {
    const PROJECTS = [
      {
        num: '01',
        proof: 'WINDIVERT',
        title: 'TRES RENTALS WI-FI',
        impact: 'Dual-NIC Windows gateway with packet gating',
        category: 'Captive Gateway',
        date: 'Nov 2026',
        url: 'https://github.com/ricorai/Tenant-Portal',
        problem: 'Rental tenants shared a single residential uplink with zero per-unit metering, no captive onboarding portal, and frequent bandwidth saturation.',
        built: 'Built a dual-NIC Windows captive gateway using WinDivert packet inspection, captive DNS/HTTP routing, and per-tenant 1 Mbps traffic shaping.',
        outcome: 'Delivered reliable tenant onboarding and deterministic packet drops without dedicated enterprise router hardware.'
      },
      {
        num: '02',
        proof: 'CGNAT-SAFE',
        title: 'COMRADE-PANEL',
        impact: 'Outbound .NET daemon & Cloudflare edge panel',
        category: 'Edge Control',
        date: 'Nov 2026',
        url: 'https://comrade-panel.pages.dev',
        problem: 'Managing self-hosted game and server workloads behind strict ISP CGNAT made inbound port forwarding impossible.',
        built: 'Paired an outbound .NET control daemon on the host node with a Cloudflare Worker API and Cloudflare Pages operator dashboard.',
        outcome: 'Enabled secure remote server control and status telemetry across CGNAT boundaries with zero exposed inbound ports.'
      },
      {
        num: '03',
        proof: '32 KB .NET',
        title: 'COMRADE-ZOMBOID',
        impact: 'UDP-tunneled server & binary RCON saver',
        category: 'Server Infra',
        date: 'Nov 2026',
        url: 'https://github.com/ricorai/Comrade-Zomboid',
        problem: 'Project Zomboid multiplayer hosting required complex setup steps, reliable UDP tunneling, and clean RCON-backed world saves.',
        built: 'Authored a compact 32 KB native .NET installer paired with UDP tunnel integration and a binary RCON world-save trigger.',
        outcome: 'Streamlined multiplayer deployment and clean automated world saves on constrained Windows server hardware.'
      },
      {
        num: '04',
        proof: 'ADGUARD DOH',
        title: 'THINKPAD DNS NODE',
        impact: 'Repurposed laptop server with DHCP DNS failover',
        category: 'Home Infra',
        date: 'Nov 2026',
        url: null,
        problem: 'Household DNS filtering needed continuous uptime on legacy hardware without sleep drops or LAN outages during restarts.',
        built: 'Repurposed a 2011 ThinkPad L520 into a headless DNS node running AdGuard DNS-over-HTTPS, failover DHCP alignment, and power-state hardening.',
        outcome: 'Maintained uninterrupted LAN resolution with automatic gateway resilience on minimal hardware.'
      },
      {
        num: '05',
        proof: '76.3 KB',
        title: 'QUICK VOLUME',
        impact: 'Native Win32 Core Audio flyout replacing 80–110 MB bloat',
        category: 'Desktop C#',
        date: 'Nov 2026',
        url: 'https://github.com/ricorai/QuickVolume',
        problem: 'A prior Python-based volume flyout consumed 80–110 MB of memory and dragged startup responsiveness for a single utility.',
        built: 'Rebuilt the utility from scratch in native C# targeting Win32 and Core Audio COM interfaces without heavy runtime bundles.',
        outcome: 'Shrank the binary to 76.3 KB while delivering instant taskbar-wheel audio control.'
      },
      {
        num: '06',
        proof: '57.9 KB',
        title: 'MINTRAY V3',
        impact: 'Featherweight Win32 hook minimizing windows to tray',
        category: 'Desktop C#',
        date: 'Nov 2026',
        url: 'https://github.com/ricorai/MinTray',
        problem: 'Background desktop tools cluttered the Windows taskbar when no native minimize-to-tray option existed.',
        built: 'Implemented a 57.9 KB C# tray utility using Win32 window hooks and clean per-window tray icon restoration.',
        outcome: 'Cleared taskbar clutter with negligible footprint and crisp single-click restore behavior.'
      },
      {
        num: '07',
        proof: '<50MS · 84.5 KB',
        title: 'PROCESSPURGE',
        impact: 'Single-shot process cleaner with installer safety guards',
        category: 'Desktop C#',
        date: 'Nov 2026',
        url: 'https://github.com/ricorai/ProcessPurge',
        problem: 'Stale background helper processes lingered after installs and gaming sessions, yet blind task-killing risked breaking active installers.',
        built: 'Built a single-shot 84.5 KB C# cleaner with explicit NSIS installer detection and parent-process safety guards.',
        outcome: 'Completed targeted cleanup sweeps in under 50ms without interrupting active software setups.'
      },
      {
        num: '08',
        proof: '33.3 KB',
        title: 'REFRESH TASKBAR',
        impact: 'Instant Explorer shell reloader with context-menu hook',
        category: 'Desktop C#',
        date: 'Oct 2026',
        url: 'https://github.com/ricorai/Refresh-Taskbar',
        problem: 'Taskbar and Explorer shell glitches normally forced manual Task Manager restarts and temporary command prompts.',
        built: 'Created a 33.3 KB windowless C# shell reloader wired cleanly into the Windows desktop context menu.',
        outcome: 'Restored frozen taskbars in a single right-click with zero console flash.'
      },
      {
        num: '09',
        proof: 'WORKERS + D1',
        title: 'KONSULTA.AI',
        impact: 'Cloudflare workspace routing legal inquiries into Clio',
        category: 'Cloud App',
        date: 'Aug 2026',
        url: null,
        problem: 'Incoming Facebook legal inquiries required manual triage and copy-paste intake before reaching case management in Clio.',
        built: 'Engineered a serverless Cloudflare Workers and D1 intake workspace to structure inquiries and route leads directly into Clio.',
        outcome: 'Unified social inquiry intake and structured legal case handoff on zero-ops edge infrastructure.'
      },
      {
        num: '10',
        proof: 'CORE 9.7',
        title: 'RYOS FRAMEWORK',
        impact: 'Modular AI ruleset cutting session compactions 16 to 1',
        category: 'AI Architecture',
        date: 'Nov 2026',
        url: 'https://ryoscore.xyz',
        problem: 'Long multi-session engineering work suffered frequent context drift, bloated prompts, and repeated rule re-explanations.',
        built: 'Designed Core 9.7 and modular JIT loading rules with tiered orchestration, strict verification gates, and compact session handoffs.',
        outcome: 'Reduced session compactions from 16 down to 1 while preserving strict workspace ground truth.'
      }
    ];

    const projRows = [];
    const projItems = [];
    let projTriggerY = [];
    let lastFocusedTrigger = null;

    const trailState = {
      totalLen: 0,
      dx: 0,
      dy: 0,
      dropEndY: 0,
      firstRowY: 0,
      endX: 0,
      endY: 1000,
      samples: [],
      currentTipY: 0,
      targetTipY: 0,
      ghostVisible: false,
      unlocked: false,
      rafId: null
    };

    // Render 10 alternating milestones across 3 editorial pages (4, 4, 2)
    function renderProjects() {
      projectsList.innerHTML = '';
      projRows.length = 0;
      projItems.length = 0;

      const pages = [
        document.createElement('div'),
        document.createElement('div'),
        document.createElement('div')
      ];
      pages.forEach((p, idx) => {
        p.className = `proj-page proj-page--p${idx + 1}`;
        projectsList.appendChild(p);
      });

      PROJECTS.forEach((item, idx) => {
        const pageIdx = Math.floor(idx / 4);
        const isOddItem = idx % 2 === 0; // 01, 03, 05, 07, 09, 11 -> RIGHT; 02, 04, ... -> LEFT

        const row = document.createElement('div');
        row.className = `proj-row ${isOddItem ? 'proj-row--right' : 'proj-row--left'}`;
        row.setAttribute('data-idx', String(idx));

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'proj-item';
        btn.setAttribute('data-project-num', item.num);
        btn.setAttribute('aria-label', `${item.title} — ${item.category} — Open case study`);
        btn.innerHTML =
          `<span class="proj-num">${item.num}</span>` +
          `<span class="proj-body">` +
            `<span class="proj-proof">${item.proof}</span>` +
            `<span class="proj-title">${item.title}<span class="proj-arrow" aria-hidden="true">&#8599;</span></span>` +
            `<span class="proj-impact">${item.impact}</span>` +
          `</span>`;

        btn.addEventListener('click', () => {
          lastFocusedTrigger = btn;
          openProjectModal(item);
        });

        row.appendChild(btn);
        pages[pageIdx].appendChild(row);
        projRows.push(row);
        projItems.push(btn);
      });
    }

    function c1SplinePath(pts, verticalStartTangent) {
      if (pts.length < 2) return '';
      const T = pts.map((pt, i) => {
        if (i === 0 && verticalStartTangent) return { tx: 0, ty: 1 };
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const vx = next.x - prev.x;
        const vy = Math.max(1, next.y - prev.y);
        const mag = Math.hypot(vx, vy) || 1;
        return { tx: vx / mag, ty: vy / mag };
      });
      const d = [`M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const dySeg = Math.max(1, p1.y - p0.y);
        const dist = Math.hypot(p1.x - p0.x, dySeg);
        const t0 = T[i];
        const t1 = T[i + 1];
        const h0 = Math.min(dist * 0.36, (dySeg * 0.44) / Math.max(0.25, t0.ty));
        const h1 = Math.min(dist * 0.36, (dySeg * 0.44) / Math.max(0.25, t1.ty));
        const cp1x = p0.x + t0.tx * h0;
        const cp1y = p0.y + t0.ty * h0;
        const cp2x = p1.x - t1.tx * h1;
        const cp2y = p1.y - t1.ty * h1;
        d.push(
          `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`
        );
      }
      return d.join(' ');
    }

    function innerArcTangent(A, B) {
      const dcx = (B.cx - A.cx) * A.dir;
      const dcy = B.cy - A.cy;
      const R = A.r + B.r;
      const D = Math.hypot(dcx, dcy) || 1;
      const ratio = Math.max(-0.999, Math.min(0.999, R / D));
      const phi = Math.atan2(dcy, dcx) - Math.acos(ratio);
      const pExit = { x: A.cx + A.dir * A.r * Math.cos(phi), y: A.cy + A.r * Math.sin(phi) };
      const pEnter = { x: B.cx + B.dir * B.r * Math.cos(phi), y: B.cy - B.r * Math.sin(phi) };
      const t = { tx: -A.dir * Math.sin(phi), ty: Math.cos(phi) };
      return { phi, pExit, pEnter, t };
    }

    function connectArcToArc(A, B) {
      const { phi, pExit, pEnter, t } = innerArcTangent(A, B);
      const hA = (4 / 3) * Math.tan(phi / 4) * A.r;
      const hB = (4 / 3) * Math.tan(phi / 4) * B.r;
      const L = Math.hypot(pEnter.x - pExit.x, pEnter.y - pExit.y);
      return [
        [
          { x: A.cx + A.dir * A.r, y: A.cy },
          { x: A.cx + A.dir * A.r, y: A.cy + hA },
          { x: pExit.x - t.tx * hA, y: pExit.y - t.ty * hA },
          pExit
        ],
        [
          pExit,
          { x: pExit.x + t.tx * (L / 3), y: pExit.y + t.ty * (L / 3) },
          { x: pEnter.x - t.tx * (L / 3), y: pEnter.y - t.ty * (L / 3) },
          pEnter
        ],
        [
          pEnter,
          { x: pEnter.x + t.tx * hB, y: pEnter.y + t.ty * hB },
          { x: B.cx + B.dir * B.r, y: B.cy - hB },
          { x: B.cx + B.dir * B.r, y: B.cy }
        ]
      ];
    }

    function connectArcToEnd(circle, endPt) {
      const vx = endPt.x - circle.cx;
      const vy = endPt.y - circle.cy;
      const D = Math.hypot(vx, vy) || 1;
      const beta = Math.atan2(vy, vx * circle.dir);
      const ratio = Math.max(-0.99, Math.min(0.99, circle.r / D));
      const phi = beta - Math.acos(ratio);
      const pExit = {
        x: circle.cx + circle.dir * circle.r * Math.cos(phi),
        y: circle.cy + circle.r * Math.sin(phi)
      };
      const t = { tx: -circle.dir * Math.sin(phi), ty: Math.cos(phi) };
      const hArc = (4 / 3) * Math.tan(phi / 4) * circle.r;
      const L = Math.hypot(endPt.x - pExit.x, endPt.y - pExit.y);
      return [
        [
          { x: circle.cx + circle.dir * circle.r, y: circle.cy },
          { x: circle.cx + circle.dir * circle.r, y: circle.cy + hArc },
          { x: pExit.x - t.tx * hArc, y: pExit.y - t.ty * hArc },
          pExit
        ],
        [
          pExit,
          { x: pExit.x + t.tx * (L / 3), y: pExit.y + t.ty * (L / 3) },
          { x: endPt.x - t.tx * (L / 3), y: endPt.y - t.ty * (L / 3) },
          endPt
        ]
      ];
    }

    function segsToCurveCommands(segs) {
      return segs.map((s) =>
        `C ${s[1].x.toFixed(2)} ${s[1].y.toFixed(2)}, ${s[2].x.toFixed(2)} ${s[2].y.toFixed(2)}, ${s[3].x.toFixed(2)} ${s[3].y.toFixed(2)}`
      ).join(' ');
    }

    // Exact center coordinates of #toolsActiveDiamond at 3 o'clock (16/16) when #slide-04 is unpinned at bottom of #toolsRunway
    function getUnpinnedDiamondVertexInStage(stageRect) {
      const toolsStageEl = toolsRunway ? toolsRunway.querySelector('.tools-stage') : null;
      if (toolsRunway && toolsStageEl && toolsWheelSvg) {
        const runwayRect = toolsRunway.getBoundingClientRect();
        const toolsStageRect = toolsStageEl.getBoundingClientRect();
        const svgRect = toolsWheelSvg.getBoundingClientRect();
        const shellTransform = toolsWheelShell ? getComputedStyle(toolsWheelShell).transform : 'none';
        const shellTransformY = shellTransform && shellTransform !== 'none'
          ? new DOMMatrixReadOnly(shellTransform).m42
          : 0;

        // At 16/16 (activeIdx === 15), diamondR = 348 at 3 o'clock (348, 0) in viewBox -400..400
        const dxViewport = svgRect.left + ((348 + 400) / 800) * svgRect.width;
        const svgOffsetInStage = (svgRect.top - shellTransformY) - toolsStageRect.top;
        const unpinnedStageTop = runwayRect.bottom - toolsStageRect.height;
        const dyViewport = unpinnedStageTop + svgOffsetInStage + ((0 + 400) / 800) * svgRect.height;
        const startHalfW = (5.5 / 800) * svgRect.width;

        return {
          dx: dxViewport - stageRect.left,
          dy: dyViewport - stageRect.top,
          startHalfW
        };
      }
      return { dx: stageRect.width * 0.72, dy: -24, startHalfW: window.innerWidth <= 820 ? 3.2 : 5.5 };
    }

    function smoothstep(edge0, edge1, x) {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    }

    function buildCalligraphicRibbonPath(centerPathEl, isMobile, startHalfW, dropLen = 68) {
      const L = centerPathEl.getTotalLength();
      if (!(L > 1)) return '';

      const N = 260;
      const ds = L / N;
      const pts = new Array(N + 1);
      for (let i = 0; i <= N; i++) {
        pts[i] = centerPathEl.getPointAtLength((L * i) / N);
      }

      const tangents = new Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const pPrev = pts[Math.max(0, i - 1)];
        const pNext = pts[Math.min(N, i + 1)];
        const vx = pNext.x - pPrev.x;
        const vy = pNext.y - pPrev.y;
        const mag = Math.hypot(vx, vy) || 1;
        tangents[i] = { tx: vx / mag, ty: vy / mag };
      }

      const wMin = isMobile ? 1.0 : 1.2;
      const wMax = isMobile ? 2.4 : 3.8;
      const wStart = startHalfW > 0 ? startHalfW : (isMobile ? 3.2 : 5.5);
      const wEnd = isMobile ? 0.75 : 0.8;
      const holdEnd = dropLen * 0.85;
      const taperEnd = dropLen + 110;

      let widths = new Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const { ty } = tangents[i];
        const s = (L * i) / N;
        const t = i / N;

        const vertBias = Math.pow(Math.abs(ty), 1.4);
        let w = wMin + (wMax - wMin) * vertBias;

        if (s <= holdEnd) {
          w = wStart;
        } else if (s < taperEnd) {
          w = wStart + (w - wStart) * smoothstep(holdEnd, taperEnd, s);
        }
        if (t > 0.92) {
          const endEase = 1 - smoothstep(0.92, 1.0, t);
          w = wEnd + (w - wEnd) * endEase;
        }

        // Prevent inner-edge foldover on any tight bends
        if (i > 0 && i < N) {
          const tPrev = tangents[i - 1];
          const tNext = tangents[i + 1];
          const dot = Math.max(-1, Math.min(1, tPrev.tx * tNext.tx + tPrev.ty * tNext.ty));
          const dTheta = Math.acos(dot);
          if (dTheta > 0.015) {
            const radius = (2 * ds) / dTheta;
            w = Math.min(w, radius * 0.65);
          }
        }
        widths[i] = w;
      }

      // Smooth calligraphic width transitions across neighbors (preserving flush diamond start hold)
      for (let pass = 0; pass < 2; pass++) {
        const nextW = widths.slice();
        for (let i = 1; i < N; i++) {
          const s = (L * i) / N;
          if (s <= holdEnd) continue;
          const avg = 0.22 * widths[i - 1] + 0.56 * widths[i] + 0.22 * widths[i + 1];
          const blend = smoothstep(holdEnd, holdEnd + ds * 2.5, s);
          nextW[i] = widths[i] + (avg - widths[i]) * blend;
        }
        widths = nextW;
      }

      const leftPts = new Array(N + 1);
      const rightPts = new Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const { tx, ty } = tangents[i];
        const nx = -ty;
        const ny = tx;
        const w = widths[i];
        leftPts[i] = { x: pts[i].x + nx * w, y: pts[i].y + ny * w };
        rightPts[i] = { x: pts[i].x - nx * w, y: pts[i].y - ny * w };
      }

      const d = [
        `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`,
        `L ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)}`
      ];

      for (let i = 0; i < N; i++) {
        const cur = leftPts[i];
        const nxt = leftPts[i + 1];
        const mx = (cur.x + nxt.x) * 0.5;
        const my = (cur.y + nxt.y) * 0.5;
        d.push(`Q ${cur.x.toFixed(2)} ${cur.y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`);
      }
      d.push(`L ${leftPts[N].x.toFixed(2)} ${leftPts[N].y.toFixed(2)}`);
      d.push(`L ${pts[N].x.toFixed(2)} ${pts[N].y.toFixed(2)}`);
      d.push(`L ${rightPts[N].x.toFixed(2)} ${rightPts[N].y.toFixed(2)}`);

      for (let i = N; i > 0; i--) {
        const cur = rightPts[i];
        const nxt = rightPts[i - 1];
        const mx = (cur.x + nxt.x) * 0.5;
        const my = (cur.y + nxt.y) * 0.5;
        d.push(`Q ${cur.x.toFixed(2)} ${cur.y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`);
      }
      d.push(`L ${rightPts[0].x.toFixed(2)} ${rightPts[0].y.toFixed(2)}`);
      d.push('Z');
      return d.join(' ');
    }

    function rebuildTrailPath() {
      if (projRows.length === 0) return;

      const stageRect = projectsTrailStage.getBoundingClientRect();
      const stageW = projectsTrailStage.clientWidth || stageRect.width;
      const stageH = projectsTrailStage.scrollHeight || stageRect.height;
      const isMobile = window.innerWidth <= 820;

      projectsTrailSvg.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
      projectsTrailSvg.setAttribute('width', String(stageW));
      projectsTrailSvg.setAttribute('height', String(stageH));
      const { dx, dy, startHalfW } = getUnpinnedDiamondVertexInStage(stageRect);

      if (projectsTrailMask) {
        const maskY = Math.floor(Math.min(-800, dy - 160));
        projectsTrailMask.setAttribute('x', '-200');
        projectsTrailMask.setAttribute('y', String(maskY));
        projectsTrailMask.setAttribute('width', String(Math.ceil(stageW + 400)));
        projectsTrailMask.setAttribute('height', String(Math.ceil(stageH - maskY + 400)));
      }

      const boxes = projItems.map((el, idx) => {
        const r = el.getBoundingClientRect();
        const rr = projRows[idx].getBoundingClientRect();
        return {
          left: r.left - stageRect.left,
          right: r.right - stageRect.left,
          top: r.top - stageRect.top,
          bottom: r.bottom - stageRect.top,
          midY: (r.top - stageRect.top) + r.height * 0.5,
          rowY: (rr.top - stageRect.top) + rr.height * (isMobile ? 0.44 : 0.5)
        };
      });

      projTriggerY = boxes.map((b) => b.rowY);

      const firstRowY = projTriggerY[0];
      const lastRowY = projTriggerY[projTriggerY.length - 1];
      const dropLen = Math.min(68, Math.max(36, (firstRowY - dy) * 0.36));
      const y1 = dy + dropLen;

      let curveD = '';
      let endX = 0;
      let endY = lastRowY;

      if (isMobile) {
        const laneX = 34;
        const firstGutterX = laneX - 4;
        const mSpan = Math.max(180, firstRowY - y1);
        const rMobile = Math.min(115, Math.max(82, mSpan * 0.34));
        const cStart = { cx: dx - rMobile, cy: y1, r: rMobile, dir: +1 };
        const cLane0 = { cx: firstGutterX + rMobile, cy: projTriggerY[0], r: rMobile, dir: -1 };
        const entrySegs = connectArcToArc(cStart, cLane0);

        const lanePts = [];
        for (let m = 0; m < projTriggerY.length; m++) {
          const mOffset = m % 2 === 0 ? -4 : 4;
          lanePts.push({ x: laneX + mOffset, y: projTriggerY[m] });
        }
        endX = laneX + 18;
        endY = Math.min(stageH - 64, Math.max(lastRowY + 76, boxes[9].bottom + 46));
        lanePts.push({ x: endX, y: endY });
        const gutterCurve = c1SplinePath(lanePts, true).replace(/^M\s+[\d.-]+\s+[\d.-]+/, '');
        curveD = ` ${segsToCurveCommands(entrySegs)}${gutterCurve}`;
      } else {
        const r01X = Math.min(stageW - 32, Math.max(stageW * 0.805, boxes[0].right + 54));
        const rMidX = Math.min(stageW - 34, stageW * 0.84);

        const gapLeft24 = boxes[3].top - boxes[1].bottom;
        const l03X = gapLeft24 >= 210
          ? Math.max(48, boxes[1].right - Math.min(115, gapLeft24 * 0.42))
          : Math.max(boxes[1].right + 18, (boxes[1].right + boxes[2].left) * 0.46);

        const y0 = boxes[0].midY;
        const y2 = (boxes[1].bottom + boxes[3].top) * 0.5;
        const gap34 = boxes[4].top - boxes[3].bottom;
        const y3 = Math.max(y2 + 174, boxes[3].midY + Math.min(24, gap34 * 0.14));

        const mid56X = (boxes[5].right + boxes[4].left) * 0.5;
        const yTop5 = boxes[4].bottom - Math.min(20, (boxes[4].bottom - boxes[4].top) * 0.2);
        const yBot6 = boxes[5].top + Math.min(18, (boxes[5].bottom - boxes[5].top) * 0.2);

        const gapLeft68 = boxes[7].top - boxes[5].bottom;
        const l07X = gapLeft68 >= 210
          ? Math.max(48, boxes[5].right - Math.min(115, gapLeft68 * 0.42))
          : Math.max(boxes[5].right + 18, (boxes[5].right + boxes[6].left) * 0.46);

        const y6 = Math.max(yBot6 + 172, (boxes[5].bottom + boxes[7].top) * 0.5);
        const gap78 = boxes[8].top - boxes[7].bottom;
        const y7 = Math.max(y6 + 172, boxes[7].midY + Math.min(16, gap78 * 0.10));

        const y8 = Math.max(y7 + 172, Math.min(boxes[8].midY + 6, boxes[8].top + 42));
        const y9 = Math.max(y8 + 170, boxes[9].midY + 12);
        const l09X = Math.max(stageW * 0.30, Math.min(boxes[8].left - 180, stageW * 0.42));
        const r10X = Math.min(stageW * 0.68, Math.max(boxes[9].right + 220, stageW * 0.58));

        endX = Math.min(stageW * 0.42, Math.max(stageW * 0.34, boxes[9].right - 16));
        endY = Math.min(stageH - 28, Math.max(y9 + 110, boxes[9].bottom + 76));

        const c0 = { cx: r01X - 92, cy: y0, r: 92, dir: +1 };
        const c1 = { cx: l03X + 84, cy: y2, r: 84, dir: -1 };
        const c2 = { cx: rMidX - 84, cy: y3, r: 84, dir: +1 };
        const c3 = { cx: l07X + 84, cy: y6, r: 84, dir: -1 };
        const c4 = { cx: rMidX - 84, cy: y7, r: 84, dir: +1 };
        const c5 = { cx: l09X + 84, cy: y8, r: 84, dir: -1 };
        const c6 = { cx: r10X - 82, cy: y9, r: 82, dir: +1 };

        const segs = [];
        const dy0 = Math.max(80, y0 - y1);
        segs.push([
          { x: dx, y: y1 },
          { x: dx, y: y1 + Math.min(dy0 * 0.44, 240) },
          { x: r01X, y: y0 - Math.min(dy0 * 0.44, 110) },
          { x: r01X, y: y0 }
        ]);
        segs.push(...connectArcToArc(c0, c1));
        segs.push(...connectArcToArc(c1, c2));

        const rBend = 84;
        const yB1 = Math.max(y3 + c2.r + rBend + 6, yTop5);
        const yB2 = Math.min(y6 - c3.r - rBend - 6, yBot6);
        const dyMid = Math.max(24, yB2 - yB1);
        const xShift = dyMid < 120 ? 0 : Math.min(18, dyMid * 0.14);
        const ap1 = { x: mid56X + xShift, y: yB1 };
        const ap2 = { x: mid56X - xShift, y: yB1 + dyMid };
        const cB1 = { cx: ap1.x + rBend, cy: ap1.y, r: rBend, dir: -1 };
        const cB2 = { cx: ap2.x - rBend, cy: ap2.y, r: rBend, dir: +1 };
        segs.push(...connectArcToArc(c2, cB1));
        segs.push([
          ap1,
          { x: ap1.x, y: ap1.y + dyMid * 0.42 },
          { x: ap2.x, y: ap2.y - dyMid * 0.42 },
          ap2
        ]);
        segs.push(...connectArcToArc(cB2, c3));

        segs.push(...connectArcToArc(c3, c4));
        segs.push(...connectArcToArc(c4, c5));
        segs.push(...connectArcToArc(c5, c6));
        segs.push(...connectArcToEnd(c6, { x: endX, y: endY }));

        curveD = ` ${segsToCurveCommands(segs)}`;
      }

      if (projectsTrailEnd) {
        projectsTrailEnd.style.left = `${(endX + 8).toFixed(1)}px`;
        projectsTrailEnd.style.top = `${(endY - 28).toFixed(1)}px`;
      }

      const centerD = `M ${dx.toFixed(2)} ${dy.toFixed(2)} L ${dx.toFixed(2)} ${y1.toFixed(2)}${curveD}`;
      projectsTrailMaskPath.setAttribute('d', centerD);

      const ribbonD = buildCalligraphicRibbonPath(projectsTrailMaskPath, isMobile, startHalfW, dropLen);
      projectsTrailGhost.setAttribute('d', ribbonD);
      projectsTrailActive.setAttribute('d', ribbonD);

      const L = projectsTrailMaskPath.getTotalLength();
      trailState.totalLen = L;
      trailState.dx = dx;
      trailState.dy = dy;
      trailState.dropEndY = y1;
      trailState.firstRowY = firstRowY;
      trailState.endX = endX;
      trailState.endY = endY;

      const N = 260;
      const samples = new Array(N + 1);
      for (let sIdx = 0; sIdx <= N; sIdx++) {
        const s = (L * sIdx) / N;
        const pt = projectsTrailMaskPath.getPointAtLength(s);
        samples[sIdx] = { s, y: pt.y };
      }
      trailState.samples = samples;

      syncProjectsTrail(true);
    }

    function lenAtY(targetY) {
      const samples = trailState.samples;
      const n = samples.length;
      if (n === 0) return 0;
      if (targetY <= samples[0].y) return 0;
      if (targetY >= samples[n - 1].y) return trailState.totalLen;

      let lo = 0;
      let hi = n - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].y <= targetY) lo = mid;
        else hi = mid;
      }
      const a = samples[lo];
      const b = samples[hi];
      const dy = b.y - a.y;
      const frac = dy > 0.001 ? (targetY - a.y) / dy : 0;
      return a.s + frac * (b.s - a.s);
    }

    function computeTrailTarget() {
      const runwayEndY = getToolsRunwayEndY();
      const ghostFlag = window.__toolsWheel ? window.__toolsWheel.isGhostRevealed() : true;
      const ghostVisible = window.scrollY >= runwayEndY - 3 && (ghostFlag || window.scrollY > runwayEndY + 2);
      trailState.ghostVisible = ghostVisible;

      const maxScroll = Math.max(runwayEndY + 1, document.documentElement.scrollHeight - window.innerHeight);
      const activeRange = Math.max(1, maxScroll - runwayEndY);
      const progress = window.scrollY > runwayEndY + 2
        ? Math.max(0, Math.min(1, (window.scrollY - runwayEndY) / activeRange))
        : 0;
      const unlocked = progress > 0.002;
      trailState.unlocked = unlocked;

      if (!unlocked) {
        trailState.targetTipY = trailState.dy;
        return;
      }
      trailState.targetTipY = trailState.dy + progress * (trailState.endY - trailState.dy);
    }

    function renderTrailAtY(tipY) {
      const L = trailState.totalLen;
      const runwayEndY = getToolsRunwayEndY();
      const trailParked = window.scrollY >= runwayEndY - 3;
      const ghostFlag = window.__toolsWheel ? window.__toolsWheel.isGhostRevealed() : true;
      const ghostVisible = Boolean(trailState.ghostVisible) && trailParked && (ghostFlag || window.scrollY > runwayEndY + 2);

      if (projectsTrailGhost) {
        if (!trailParked) {
          projectsTrailGhost.classList.remove('is-ghost-visible', 'is-ghost-parked');
        } else {
          projectsTrailGhost.classList.add('is-ghost-parked');
          projectsTrailGhost.classList.toggle('is-ghost-visible', ghostVisible);
        }
      }
      if (L <= 0) return;

      projectsTrailMaskPath.style.strokeDasharray = `${L.toFixed(2)} ${L.toFixed(2)}`;

      if (!trailState.unlocked) {
        projectsTrailMaskPath.style.strokeDashoffset = L.toFixed(2);
        projectsTrailActive.classList.remove('is-active-visible');
        projItems.forEach((btn) => btn.classList.remove('is-lit'));
        if (projectsTrailEnd) projectsTrailEnd.classList.remove('is-lit');
        return;
      }

      const drawnLen = lenAtY(tipY);
      const activeVisible = window.scrollY > runwayEndY + 1 && drawnLen > 0.1;
      projectsTrailMaskPath.style.strokeDashoffset = Math.max(0, L - drawnLen).toFixed(2);
      projectsTrailActive.classList.toggle('is-active-visible', activeVisible);

      for (let i = 0; i < projItems.length; i++) {
        const lit = tipY >= projTriggerY[i] - 8;
        projItems[i].classList.toggle('is-lit', lit);
      }
      if (projectsTrailEnd) {
        projectsTrailEnd.classList.toggle('is-lit', tipY >= trailState.endY - 5);
      }
    }

    function tickTrail() {
      if (!trailState.unlocked || reduced.matches) {
        trailState.currentTipY = trailState.targetTipY;
        renderTrailAtY(trailState.currentTipY);
        trailState.rafId = null;
        return;
      }
      const diff = trailState.targetTipY - trailState.currentTipY;
      if (Math.abs(diff) < 0.45) {
        trailState.currentTipY = trailState.targetTipY;
        renderTrailAtY(trailState.currentTipY);
        trailState.rafId = null;
        return;
      }
      trailState.currentTipY += diff * 0.18;
      renderTrailAtY(trailState.currentTipY);
      trailState.rafId = requestAnimationFrame(tickTrail);
    }

    function syncProjectsTrail(immediate = false) {
      computeTrailTarget();
      if (immediate || reduced.matches || !trailState.unlocked) {
        if (trailState.rafId) {
          cancelAnimationFrame(trailState.rafId);
          trailState.rafId = null;
        }
        trailState.currentTipY = trailState.targetTipY;
        renderTrailAtY(trailState.currentTipY);
        return;
      }
      if (!trailState.rafId) {
        trailState.rafId = requestAnimationFrame(tickTrail);
      }
    }

    // Accessible Case Drawer Modal
    function openProjectModal(item) {
      if (!projectModal) return;
      projectModalKicker.textContent = `PROJECT ${item.num} · ${item.category}`;
      projectModalTitle.textContent = item.title;
      projectModalCategory.textContent = item.category;
      projectModalTimeline.textContent = item.date;
      projectModalProof.textContent = item.proof;
      projectModalProblem.textContent = item.problem;
      projectModalBuilt.textContent = item.built;
      projectModalOutcome.textContent = item.outcome;

      projectModalActionSlot.innerHTML = '';
      if (item.url) {
        const link = document.createElement('a');
        link.className = 'project-modal-cta';
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = item.url.includes('github.com') ? 'View on GitHub ↗' : 'Visit Live Site ↗';
        projectModalActionSlot.appendChild(link);
      } else {
        const note = document.createElement('span');
        note.className = 'project-modal-local-note';
        note.textContent = 'Verified Local Build · Private Archive';
        projectModalActionSlot.appendChild(note);
      }

      projectModal.classList.add('is-open');
      projectModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (projectModalClose) projectModalClose.focus();
    }

    function closeProjectModal() {
      if (!projectModal || !projectModal.classList.contains('is-open')) return;
      projectModal.classList.remove('is-open');
      projectModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocusedTrigger) {
        lastFocusedTrigger.focus();
        lastFocusedTrigger = null;
      }
    }

    isProjectModalOpen = () => Boolean(projectModal && projectModal.classList.contains('is-open'));

    if (projectModalClose) {
      projectModalClose.addEventListener('click', closeProjectModal);
    }
    if (projectModal) {
      projectModal.addEventListener('click', (e) => {
        if (e.target === projectModal) closeProjectModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeProjectModal();
    });

    onToolsSync = (immediate) => syncProjectsTrail(Boolean(immediate));
    window.addEventListener('scroll', () => syncProjectsTrail(false), { passive: true });
    window.addEventListener('resize', rebuildTrailPath);

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => rebuildTrailPath());
      ro.observe(projectsTrailStage);
    }

    renderProjects();
    rebuildTrailPath();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        rebuildTrailPath();
      });
    }

    window.__projectsTrail = {
      rebuild: rebuildTrailPath,
      sync: syncProjectsTrail,
      getMetrics: () => ({
        dx: trailState.dx,
        dy: trailState.dy,
        endX: trailState.endX,
        endY: trailState.endY,
        totalLen: trailState.totalLen,
        ghostVisible: trailState.ghostVisible,
        unlocked: trailState.unlocked,
        litCount: projItems.filter((b) => b.classList.contains('is-lit')).length,
        barricadeLit: Boolean(projectsTrailEnd && projectsTrailEnd.classList.contains('is-lit')),
        dashoffset: parseFloat(projectsTrailMaskPath.style.strokeDashoffset || '0')
      })
    };
  }
})();
