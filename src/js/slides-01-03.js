export function initSlides01To03({ reduced, coarse } = {}) {
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarseQuery = coarse || window.matchMedia('(pointer: coarse)');

  // 3D Pillar Card tilt + click & Enter/Space flip (Slide 02)
  const hoverMql = window.matchMedia('(hover: hover) and (pointer: fine)');
  const MAX_RX = 14;
  const MAX_RY = 10;

  document.querySelectorAll('.pillar-card').forEach((card) => {
    const tilt = card.querySelector('.card-tilt');

    const toggle = () => {
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
    };

    const resetTilt = () => {
      if (!tilt) return;
      tilt.classList.remove('is-tilting');
      tilt.style.setProperty('--rx', '0deg');
      tilt.style.setProperty('--ry', '0deg');
      tilt.style.setProperty('--rx-num', '0');
      tilt.style.setProperty('--ry-num', '0');
    };

    card.addEventListener('click', toggle);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });

    card.addEventListener('pointermove', (e) => {
      if (!tilt || !hoverMql.matches || reducedQuery.matches || e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const nx = px * 2 - 1;
      const ny = py * 2 - 1;

      const rx = -ny * MAX_RX;
      const ry = nx * MAX_RY;

      tilt.classList.add('is-tilting');
      tilt.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      tilt.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      tilt.style.setProperty('--rx-num', rx.toFixed(2));
      tilt.style.setProperty('--ry-num', ry.toFixed(2));
    });

    card.addEventListener('pointerleave', resetTilt);
    card.addEventListener('pointercancel', resetTilt);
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
      if (reducedQuery.matches || window.innerWidth <= 900) return;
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

  // Proximity tapered pen-check under RIC (GPU clip-path left->right draw + smooth fade rewind)
  const ricLockup = document.getElementById('ricLockup');
  const ricCheckSvg = document.getElementById('ricCheckSvg');
  if (ricLockup && ricCheckSvg) {
    const isTouchOrReduced = reducedQuery.matches || coarseQuery.matches || window.innerWidth <= 900;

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

    const isDesktopScrub = () => window.innerWidth > 900 && !reducedQuery.matches;

    const measureHeights = () => {
      rows.forEach((s) => {
        s.height = Math.ceil(Math.max(s.inner.scrollHeight, s.inner.getBoundingClientRect().height, s.inner.offsetHeight));
      });
    };

    const applyRow = (s, v) => {
      const clamped = Math.max(0, Math.min(1, v));
      s.row.style.setProperty('--row-open', clamped.toFixed(4));
      if (clamped <= 0.001) {
        s.panel.style.height = '0px';
      } else if (clamped >= 0.999) {
        s.panel.style.height = 'auto';
      } else {
        if (!s.height || s.panel.style.height === 'auto') {
          s.height = Math.ceil(Math.max(s.inner.scrollHeight, s.inner.getBoundingClientRect().height, s.inner.offsetHeight));
        }
        s.panel.style.height = `${(s.height * clamped).toFixed(2)}px`;
      }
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

      const alpha = reducedQuery.matches ? 1 : 1 - Math.exp(-dt / 85);
      let moving = false;

      rows.forEach((s) => {
        if (Math.abs(s.tgt - s.cur) < 0.002 || reducedQuery.matches) {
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
      if (immediate || reducedQuery.matches) {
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
          syncExp(reducedQuery.matches);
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
      syncExp(reducedQuery.matches);
    });

    if (reducedQuery.addEventListener) {
      reducedQuery.addEventListener('change', () => {
        measureHeights();
        syncExp(true);
      });
    }
  }
}
