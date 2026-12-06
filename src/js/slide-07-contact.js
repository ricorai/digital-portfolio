export function initContactSection({ reduced, scrollNav } = {}) {
  const slide07 = document.getElementById('slide-07');
  if (!slide07) return { getDarkProgress: () => 0 };

  const siteHeader = document.getElementById('siteHeader') || document.querySelector('.site-header--fixed');
  const orbRail = document.getElementById('orbRail');
  const backToTopBtn = document.getElementById('backToTopBtn');
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');

  const CREAM = [242, 243, 235]; // #F2F3EB
  const NAVY = [37, 50, 65];     // #253241

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgb = (c1, c2, t) =>
    `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;
  const rgba = (c1, a1, c2, a2, t) =>
    `rgba(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))}, ${lerp(a1, a2, t).toFixed(3)})`;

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
    // Purely local bounds: starts transitioning as #slide-07 enters from bottom,
    // settles to t = 1 as #slide-07 approaches top of viewport.
    const startY = vh * 0.92;
    const endY = vh * 0.14;
    return clamp01((startY - rect.top) / Math.max(1, startY - endY));
  }

  function applyTheme(t) {
    const rounded = Math.round(t * 1000) / 1000;
    if (rounded === currentT) return;
    currentT = rounded;

    const isDark = rounded >= 0.5;
    const isNavDark = rounded >= 0.48;
    slide07.style.setProperty('--nav-dark-t', String(rounded));
    slide07.style.setProperty('--contact-bg', rgb(CREAM, NAVY, rounded));
    slide07.style.setProperty('--contact-ink', rgb(NAVY, CREAM, rounded));
    slide07.style.setProperty('--contact-muted', rgba(NAVY, 0.68, CREAM, 0.72, rounded));
    slide07.style.setProperty('--contact-body', rgba(NAVY, 0.88, CREAM, 0.88, rounded));
    slide07.style.setProperty('--contact-hairline', rgba(NAVY, 0.22, CREAM, 0.24, rounded));
    slide07.style.setProperty('--contact-hairline-hover', rgba(NAVY, 0.56, CREAM, 0.65, rounded));
    slide07.classList.toggle('is-dark-theme', isDark);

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
