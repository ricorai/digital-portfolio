export function initScrollNav({ reduced, coarse } = {}) {
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarseQuery = coarse || window.matchMedia('(pointer: coarse)');

  const slides = [...document.querySelectorAll('section[data-slide], .deck-slide')].filter(
    (el, i, arr) => arr.indexOf(el) === i
  );
  const kickerText = document.getElementById('kickerText');
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const orbBtns = [...document.querySelectorAll('#orbRail .orb-btn')];
  const siteHeader = document.querySelector('.site-header--fixed');

  // Desktop Smooth-Wheel Spring (off on touch / <=900px / reduced-motion; syncs external scroll)
  let targetY = window.scrollY;
  let currentY = targetY;
  let velY = 0;
  let lastScriptedY = targetY;
  let rafId = null;
  let lastFrameTs = 0;

  // Hooks wired from Slide 04 & Slide 05
  let toolsWheelController = null;
  let isProjectModalOpen = () => false;

  const lerpEnabled = () => window.innerWidth > 900 && !reducedQuery.matches && !coarseQuery.matches;
  const clampY = (y) => {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.max(0, Math.min(max, y));
  };

  function stepScroll(now) {
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.25 && Math.abs(velY) < 1.5) {
      currentY = targetY;
      velY = 0;
      window.scrollTo(0, currentY);
      lastScriptedY = window.scrollY;
      rafId = null;
      lastFrameTs = 0;
      if (toolsWheelController) toolsWheelController.clearStepping();
      return;
    }
    const ts = typeof now === 'number' ? now : performance.now();
    const dtMs = lastFrameTs ? Math.min(50, Math.max(4, ts - lastFrameTs)) : 16.67;
    lastFrameTs = ts;
    const dtSec = dtMs / 1000;
    const stiffness = 115;
    const damping = 23;
    velY += (diff * stiffness - velY * damping) * dtSec;
    const prevY = currentY;
    currentY = clampY(currentY + velY * dtSec);
    if (toolsWheelController && toolsWheelController.getRunwayTopY) {
      const topY = toolsWheelController.getRunwayTopY();
      if (prevY <= topY && targetY <= topY && currentY > topY) {
        currentY = topY;
        velY = 0;
      }
    }
    if ((currentY <= 0 && velY < 0) || (currentY >= clampY(Infinity) && velY > 0)) {
      velY = 0;
    }
    window.scrollTo(0, currentY);
    lastScriptedY = window.scrollY;
    rafId = requestAnimationFrame(stepScroll);
  }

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
      if (currentY < topY && nextTargetY > topY) {
        nextTargetY = topY;
        velY = Math.min(velY, Math.max(0, (topY - currentY) * 6));
      }
    } else if (e.deltaY < 0 && toolsWheelController && toolsWheelController.getRunwayEndY) {
      const endY = toolsWheelController.getRunwayEndY();
      if (currentY > endY + 4 && nextTargetY < endY) {
        nextTargetY = endY;
        velY = Math.max(velY, Math.min(0, (endY - currentY) * 6));
      }
    }
    targetY = nextTargetY;
    if (!rafId) rafId = requestAnimationFrame(stepScroll);
  }, { passive: false });

  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - lastScriptedY) <= 1) return;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; lastFrameTs = 0; }
    if (toolsWheelController) toolsWheelController.clearStepping();
    velY = 0;
    targetY = currentY = lastScriptedY = window.scrollY;
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (rafId && !lerpEnabled()) { cancelAnimationFrame(rafId); rafId = null; lastFrameTs = 0; }
    velY = 0;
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
      window.scrollTo({ top: y, behavior: reducedQuery.matches ? 'auto' : 'smooth' });
    }
  }

  // Active slide sync via viewport intersection check (accurate for tall Slide 04 & 3-page Slide 05)
  function setActiveSlide(slide) {
    if (!slide) return;
    const { slide: idx, num, name } = slide.dataset;
    const label = num && name ? `${num} / ${name}` : '';
    if (kickerText && label) kickerText.textContent = label;
    navLinks.forEach((n) => {
      const match = (n.dataset.target && n.dataset.target === `#${slide.id}`) ||
        (idx !== undefined && n.dataset.slide === idx);
      n.classList.toggle('is-active', Boolean(match));
    });
    orbBtns.forEach((b) => {
      const match = (b.dataset.target && b.dataset.target === `#${slide.id}`) ||
        (idx !== undefined && b.dataset.index === idx);
      b.classList.toggle('is-active', Boolean(match));
      if (match && label) {
        const tip = b.querySelector('.orb-tip');
        if (tip) tip.textContent = label;
      }
    });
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

    if (window.scrollY + vh >= document.documentElement.scrollHeight - 2) {
      const last = slides[slides.length - 1];
      const lr = last.getBoundingClientRect();
      if (lr.top < vh && lr.bottom > 0) best = last;
    }

    setActiveSlide(best || slides[0]);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && (entry.intersectionRatio >= 0.04 || entry.boundingClientRect.top < window.innerHeight * 0.78)) {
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

  // Frosted fixed header when scrolled past top
  if (siteHeader) {
    const syncHeader = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  return {
    clampY,
    lerpTo(y) {
      if (!rafId) currentY = window.scrollY;
      velY *= 0.35;
      targetY = clampY(y);
      if (!rafId) rafId = requestAnimationFrame(stepScroll);
    },
    scrollToTop() {
      if (lerpEnabled()) {
        currentY = window.scrollY;
        targetY = 0;
        if (!rafId) rafId = requestAnimationFrame(stepScroll);
      } else {
        window.scrollTo({ top: 0, behavior: reducedQuery.matches ? 'auto' : 'smooth' });
      }
    },
    snapTo(y, syncValue) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastFrameTs = 0;
      }
      velY = 0;
      window.scrollTo(0, y);
      const synced = syncValue !== undefined ? syncValue : window.scrollY;
      targetY = currentY = lastScriptedY = synced;
    },
    setHooks(hooks = {}) {
      if (hooks.toolsWheelController !== undefined) {
        toolsWheelController = hooks.toolsWheelController;
      }
      if (hooks.isProjectModalOpen !== undefined) {
        isProjectModalOpen = hooks.isProjectModalOpen;
      }
    }
  };
}
