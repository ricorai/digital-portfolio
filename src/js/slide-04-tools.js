import { TOOLS } from '../data/tools.js?v=38';

export function initSlide04Tools({ reduced, scrollNav } = {}) {
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');

  const slide04 = document.getElementById('slide-04');
  const toolsRunway = document.getElementById('toolsRunway');
  const toolsWheelShell = document.getElementById('toolsWheelShell');
  const toolsWheelSvg = document.getElementById('toolsWheelSvg');
  const toolsWedgesLayer = document.getElementById('toolsWedgesLayer');
  const toolsActiveDiamond = document.getElementById('toolsActiveDiamond');
  const toolsHubTitle = document.getElementById('toolsHubTitle');
  const toolsHubDesc = document.getElementById('toolsHubDesc');
  const toolsHubCounter = document.getElementById('toolsHubCounter');

  let onToolsSync = null;

  function getRunwayMetrics() {
    const host = toolsRunway || slide04;
    if (!host) return { rect: null, topY: 0, runway: 1 };
    const rect = host.getBoundingClientRect();
    const topY = rect.top + window.scrollY;
    const runway = Math.max(1, host.offsetHeight - window.innerHeight);
    return { rect, topY, runway };
  }

  function getToolsRunwayEndY() {
    const { topY, runway } = getRunwayMetrics();
    return topY + runway;
  }

  function getOffsetInAncestor(el, ancestor) {
    let left = 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== ancestor) {
      left += cur.offsetLeft || 0;
      top += cur.offsetTop || 0;
      cur = cur.offsetParent;
    }
    return {
      left,
      top,
      width: el.offsetWidth || 0,
      height: el.offsetHeight || 0
    };
  }

  // Exact center coordinates of #toolsActiveDiamond at 3 o'clock (16/16) when #slide-04 is unpinned at bottom of #toolsRunway
  // Anchored to live offsetTop + offsetHeight relative to #projectsTrailStage (zero scroll/transform drift).
  function getUnpinnedDiamondVertexInStage(stageOrRect, maybeStageEl) {
    const stageEl = maybeStageEl || (stageOrRect && stageOrRect.nodeType === 1 ? stageOrRect : document.getElementById('projectsTrailStage'));
    const toolsStageEl = toolsRunway ? toolsRunway.querySelector('.tools-stage') : null;
    if (toolsRunway && toolsStageEl && toolsWheelShell && stageEl) {
      const deckWrap = document.querySelector('.deck-wrap') || document.body;
      const runwayPos = getOffsetInAncestor(toolsRunway, deckWrap);
      const stagePos = getOffsetInAncestor(stageEl, deckWrap);
      const shellInToolsStage = getOffsetInAncestor(toolsWheelShell, toolsStageEl);

      const unpinnedStageLeft = runwayPos.left + (toolsStageEl.offsetLeft || 0);
      const unpinnedStageTop = runwayPos.top + toolsRunway.offsetHeight - toolsStageEl.offsetHeight;
      const svgW = toolsWheelShell.offsetWidth || 800;
      const svgH = toolsWheelShell.offsetHeight || 800;

      const svgLeftInStage = (unpinnedStageLeft + shellInToolsStage.left) - stagePos.left;
      const svgTopInStage = (unpinnedStageTop + shellInToolsStage.top) - stagePos.top;

      // At 16/16 (activeIdx === 15), diamondR = 348 at 3 o'clock (348, 0) in viewBox -400..400
      const dx = svgLeftInStage + ((348 + 400) / 800) * svgW;
      const dy = svgTopInStage + ((0 + 400) / 800) * svgH;
      const startHalfW = (5.9 / 800) * svgW;

      return {
        dx,
        dy,
        startHalfW,
        wheelCenter: {
          x: svgLeftInStage + svgW * 0.5,
          y: svgTopInStage + svgH * 0.5,
          outerR: (312 / 800) * svgW,
          slot16R: (330 / 800) * svgW
        }
      };
    }
    const fallbackW = stageEl ? (stageEl.clientWidth || stageEl.offsetWidth) : (stageOrRect?.width || 1200);
    return {
      dx: fallbackW * 0.72,
      dy: -24,
      startHalfW: window.innerWidth <= 820 ? 3.2 : 5.9,
      wheelCenter: null
    };
  }

  if (!slide04 || !toolsWheelShell || !toolsWheelSvg || !toolsWedgesLayer || !toolsActiveDiamond) {
    return {
      controller: null,
      setOnToolsSync(fn) { onToolsSync = fn; },
      getToolsRunwayEndY,
      getUnpinnedDiamondVertexInStage
    };
  }

  const SLOTS_PER_TURN = 12;
  const STEP_DEG = 360 / SLOTS_PER_TURN;
  const GAP_DEG = 2.6;
  const R_INNER = 171;
  const R_OUTER = 312;
  const CORNER_R = 9;
  const POP_OUT = 18;
  const R_TEXT_MID = (R_INNER + R_OUTER) * 0.5;
  // Green-check fade zone: 10-11 o'clock right behind active wedge, bottom ring 100% solid!
  const POOL_MIN = -2;
  const POOL_MAX = 11;

  const TOTAL_RUNWAY_STEPS = TOOLS.length; // 16: steps 0..15 = Slots 01..16, step 16 = Ghost Reveal beat
  const mod = (n, m) => ((n % m) + m) % m;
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
  let smoothFocusVel = 0;
  let smoothMarkerDeg = 0;
  let smoothMarkerVel = 0;
  let lastWheelFrameTs = 0;
  let wheelAccum = 0;
  let lastWheelTs = 0;
  const NOTCH_PX = 85;
  let wheelRaf = null;
  let wheelStepping = false;
  let parkedAtStep15 = false;
  let lastZKey = '';

  function updateHub() {
    const item = TOOLS[activeIdx];
    if (toolsHubTitle) toolsHubTitle.textContent = item.title;
    if (toolsHubDesc) toolsHubDesc.textContent = item.desc;
    if (toolsHubCounter) toolsHubCounter.textContent = `${activeIdx + 1} / ${TOOLS.length}`;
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
      if (immediate || reducedQuery.matches) {
        smoothFocus = activeIdx;
        smoothMarkerDeg = activeIdx * STEP_DEG;
      }
      if (idxChanged || immediate) updateHub();
      kickWheel();
    }
    if (onToolsSync) onToolsSync(immediate);
    return true;
  }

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
      tuck = Math.min(1, (d - 8.2) / 2.65);
    }

    const s = tuck * tuck * (3 - 2 * tuck);
    const scale = 1 - s * 0.16;
    const radialShift = d < 0 ? pop - s * 18 : pop;
    const opacity = Math.max(0, 1 - Math.pow(s, 1.15));
    return { scale, radialShift, opacity, tuck: s };
  }

  function renderWheel(now) {
    const ts = typeof now === 'number' ? now : performance.now();
    const dtMs = lastWheelFrameTs ? Math.min(50, Math.max(4, ts - lastWheelFrameTs)) : 16.67;
    lastWheelFrameTs = ts;
    const dtSec = dtMs / 1000;

    const diff = activeIdx - smoothFocus;
    let moving = false;
    if (reducedQuery.matches || (Math.abs(diff) < 0.0005 && Math.abs(smoothFocusVel) < 0.005)) {
      smoothFocus = activeIdx;
      smoothFocusVel = 0;
    } else {
      smoothFocusVel += (diff * 180 - smoothFocusVel * 24.5) * dtSec;
      smoothFocus += smoothFocusVel * dtSec;
      moving = true;
    }

    const targetDeg = activeIdx * STEP_DEG;
    const degDiff = targetDeg - smoothMarkerDeg;
    if (reducedQuery.matches || (Math.abs(degDiff) < 0.02 && Math.abs(smoothMarkerVel) < 0.2)) {
      smoothMarkerDeg = targetDeg;
      smoothMarkerVel = 0;
    } else {
      smoothMarkerVel += (degDiff * 210 - smoothMarkerVel * 26.5) * dtSec;
      smoothMarkerDeg += smoothMarkerVel * dtSec;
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
      lastWheelFrameTs = 0;
      wheelRaf = null;
    }
  }

  // Native scroll listener -> drives wheel smoothly on Android touch-scroll, scrollbar drag, and desktop!
  function syncWheelFromScroll(immediate = false) {
    if (wheelStepping && !immediate) return;
    const { topY, runway } = getRunwayMetrics();
    const endY = topY + runway;
    if (!immediate && parkedAtStep15 && Math.abs(window.scrollY - endY) <= 4) {
      return;
    }
    if (Math.abs(window.scrollY - endY) > 4 || window.scrollY > endY + 2) {
      parkedAtStep15 = false;
    }
    const progress = Math.max(0, Math.min(1, (window.scrollY - topY) / runway));
    const step = Math.round(progress * TOTAL_RUNWAY_STEPS);
    setRunwayStep(step, Boolean(immediate));
  }

  let pageSettled = document.readyState === 'complete';
  let lastObservedScrollY = window.scrollY;

  window.addEventListener('scroll', () => {
    const isInitialRestore = !pageSettled || (lastObservedScrollY === 0 && window.scrollY > window.innerHeight * 0.5);
    lastObservedScrollY = window.scrollY;
    syncWheelFromScroll(isInitialRestore);
  }, { passive: true });
  window.addEventListener('resize', () => syncWheelFromScroll(true), { passive: true });
  window.addEventListener('pageshow', () => {
    lastObservedScrollY = window.scrollY;
    if (window.scrollY > 0) syncWheelFromScroll(true);
  });
  window.addEventListener('load', () => {
    pageSettled = true;
    lastObservedScrollY = window.scrollY;
    if (window.scrollY > 0) syncWheelFromScroll(true);
  }, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (window.scrollY > 0) syncWheelFromScroll(true);
    }).catch(() => {});
  }

  // Desktop 1-tick = 1-slot pacing inside sticky runway; step 16 reveals ghost trail, next tick releases -> Section 05
  const controller = {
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
      const mult = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dy = e.deltaY * mult;
      if (dy === 0) return false;

      const clampY = scrollNav ? scrollNav.clampY : (v) => v;

      // First downward tick before stage settles at top:0 -> cushion-settle onto step 0 instead of rotating wedges early
      if (dy > 0 && runwayStep === 0 && rect.top <= 24 && rect.top > 0.5) {
        e.preventDefault();
        wheelAccum = 0;
        wheelStepping = true;
        if (scrollNav) scrollNav.lerpTo(clampY(topY));
        return true;
      }

      // First upward tick from Slide 05 before stage settles at bottom -> cushion-settle onto endY first
      if (dy < 0 && runwayStep >= TOTAL_RUNWAY_STEPS && rect.bottom >= window.innerHeight - 24 && rect.bottom < window.innerHeight - 0.5) {
        e.preventDefault();
        wheelAccum = 0;
        wheelStepping = true;
        if (scrollNav) scrollNav.lerpTo(clampY(topY + runway));
        return true;
      }

      const inRunway = rect.top <= 0.5 && rect.bottom >= window.innerHeight - 0.5;
      if (!inRunway) return false;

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
          parkedAtStep15 = false;
          if (Math.abs(window.scrollY - nextY) > 0.5) {
            if (scrollNav) {
              wheelStepping = true;
              scrollNav.lerpTo(nextY);
            } else {
              wheelStepping = false;
              window.scrollTo(0, nextY);
            }
          } else {
            wheelStepping = false;
          }
          setRunwayStep(nextStep);
        } else if (prevStep === TOTAL_RUNWAY_STEPS && nextStep === TOTAL_RUNWAY_STEPS - 1) {
          // Keep scrollY parked at runwayEndY while ghost smoothly fades out in place (zero USB-unplug slide!)
          parkedAtStep15 = true;
          const endY = clampY(topY + runway);
          if (Math.abs(window.scrollY - endY) > 0.5) {
            if (scrollNav) {
              wheelStepping = true;
              scrollNav.lerpTo(endY);
            } else {
              wheelStepping = false;
              window.scrollTo(0, endY);
            }
          } else {
            wheelStepping = false;
          }
          setRunwayStep(nextStep);
        } else {
          parkedAtStep15 = false;
          wheelStepping = true;
          if (scrollNav) scrollNav.lerpTo(nextY);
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
      const clampY = scrollNav ? scrollNav.clampY : (v) => v;
      const y = clampY(topY + (clamped / TOTAL_RUNWAY_STEPS) * runway);
      wheelStepping = false;
      parkedAtStep15 = false;
      if (scrollNav) scrollNav.snapTo(y, y);
      else window.scrollTo(0, y);
      setRunwayStep(clamped, true);
    },
    getIndex: () => activeIdx,
    getStep: () => runwayStep,
    isGhostRevealed: () => ghostRevealed
  };

  updateHub();
  syncWheelFromScroll(true);
  renderWheel();

  return {
    controller,
    setOnToolsSync(fn) { onToolsSync = fn; },
    getToolsRunwayEndY,
    getUnpinnedDiamondVertexInStage
  };
}
