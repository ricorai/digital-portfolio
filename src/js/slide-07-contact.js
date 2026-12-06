export function initContactSection({ reduced, scrollNav } = {}) {
  const slide07 = document.getElementById('slide-07');
  if (!slide07) return { getDarkProgress: () => 0 };

  const siteHeader = document.getElementById('siteHeader') || document.querySelector('.site-header--fixed');
  const orbRail = document.getElementById('orbRail');
  const backToTopBtn = document.getElementById('backToTopBtn');
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  let currentT = -1;
  let rafPending = false;

  const NAV_VARS = [
    '--nav-dark-t',
    '--nav-ink-primary',
    '--nav-ink-muted',
    '--nav-ink-subtle',
    '--nav-divider',
    '--nav-bg-scrolled',
    '--nav-shadow',
    '--nav-mobile-border'
  ];

  const RAIL_VARS = [
    '--nav-dark-t',
    '--rail-dot',
    '--rail-dot-hover',
    '--rail-dot-active',
    '--rail-dot-ring',
    '--rail-tip-bg',
    '--rail-tip-ink'
  ];

  function computeProgress() {
    const vh = window.innerHeight || 1;
    const rect = slide07.getBoundingClientRect();
    // Purely local bounds: transitions fixed header & orb rail as #slide-07 enters
    const startY = vh * 0.92;
    const endY = vh * 0.14;
    return clamp01((startY - rect.top) / Math.max(1, startY - endY));
  }

  function applyTheme(t) {
    const rounded = Math.round(t * 1000) / 1000;
    if (rounded === currentT) return;
    currentT = rounded;

    const isNavDark = rounded >= 0.48;
    slide07.style.setProperty('--nav-dark-t', String(rounded));
    slide07.classList.add('is-dark-theme');

    if (siteHeader) {
      siteHeader.classList.toggle('is-dark-theme', isNavDark);
      NAV_VARS.forEach((prop) => siteHeader.style.removeProperty(prop));
      siteHeader.style.setProperty('--nav-dark-t', isNavDark ? '1' : '0');
    }

    if (orbRail) {
      orbRail.classList.toggle('is-dark-theme', isNavDark);
      RAIL_VARS.forEach((prop) => orbRail.style.removeProperty(prop));
      orbRail.style.setProperty('--nav-dark-t', isNavDark ? '1' : '0');
    }
  }

  function sync() {
    rafPending = false;
    applyTheme(computeProgress());
  }

  function scheduleSync() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(sync);
  }

  window.addEventListener('scroll', scheduleSync, { passive: true });
  window.addEventListener('resize', scheduleSync);
  sync();

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (scrollNav && typeof scrollNav.scrollToTop === 'function') {
        scrollNav.scrollToTop();
      } else {
        window.scrollTo({ top: 0, behavior: reducedQuery.matches ? 'auto' : 'smooth' });
      }
    });
  }

  return {
    getDarkProgress: () => (currentT < 0 ? computeProgress() : currentT),
    sync
  };
}
