import { TOOLS } from '../data/tools.js?v=portfolio-v4-27';

export function initSlide04Tools({ reduced, scrollNav } = {}) {
  const slide04 = document.getElementById('slide-04');
  const toolsRunway = document.getElementById('toolsRunway');
  const toolsWheelShell = document.getElementById('toolsWheelShell');
  const toolsWheelSvg = document.getElementById('toolsWheelSvg');
  const toolsWedgesLayer = document.getElementById('toolsWedgesLayer');
  const toolsActiveDiamond = document.getElementById('toolsActiveDiamond');
  const hubTitle1 = document.getElementById('hubTitle1');
  const hubTitle2 = document.getElementById('hubTitle2');
  const hubDesc1 = document.getElementById('hubDesc1');
  const hubDesc2 = document.getElementById('hubDesc2');
  const toolsHubCounter = document.getElementById('toolsHubCounter');

  let onToolsSync = null;
  const isMobileMode = () => window.innerWidth <= 900;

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

  function getWheelBottomAnchorInStage(stageOrRect, maybeStageEl) {
    const stageEl = maybeStageEl || (stageOrRect && stageOrRect.nodeType === 1 ? stageOrRect : document.getElementById('projectsTrailStage'));
    const toolsStageEl = toolsRunway ? toolsRunway.querySelector('.tools-stage') : null;
    if (toolsRunway && toolsStageEl && toolsWheelShell && stageEl) {
      const runwayRect = toolsRunway.getBoundingClientRect();
      const toolsStageRect = toolsStageEl.getBoundingClientRect();
      const shellRect = toolsWheelShell.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();

      // Remove any transient CSS translate (e.g., .reveal translateY(14px)) so the
      // anchor stays locked to the wheel's resting subpixel coordinates in stage space.
      const transformStr = window.getComputedStyle(toolsWheelShell).transform;
      let shiftX = 0;
      let shiftY = 0;
      if (transformStr && transformStr !== 'none') {
        const mat = new DOMMatrixReadOnly(transformStr);
        shiftX = mat.m41 || 0;
        shiftY = mat.m42 || 0;
      }

      const unpinnedStageLeft = toolsStageRect.left;
      const unpinnedStageTop = isMobileMode()
        ? toolsStageRect.top
        : (runwayRect.bottom - toolsStageRect.height);
      const shellInToolsStageLeft = (shellRect.left - shiftX) - toolsStageRect.left;
      const shellInToolsStageTop = (shellRect.top - shiftY) - toolsStageRect.top;

      const svgW = shellRect.width || toolsWheelShell.offsetWidth || 800;
      const svgH = shellRect.height || toolsWheelShell.offsetHeight || 800;

      const svgLeftInStage = (unpinnedStageLeft + shellInToolsStageLeft) - stageRect.left;
      const svgTopInStage = (unpinnedStageTop + shellInToolsStageTop) - stageRect.top;

      // Exact bottom edge of the 12/12 wheel (rOut = 316 in -400..400 SVG viewBox)
      const dx = svgLeftInStage + svgW * 0.5;
      const dy = svgTopInStage + ((316 + 400) / 800) * svgH;

      return {
        dx,
        dy,
        wheelCenter: {
          x: svgLeftInStage + svgW * 0.5,
          y: svgTopInStage + svgH * 0.5,
          outerR: (316 / 800) * svgW,
          slot16R: (336 / 800) * svgW
        }
      };
    }
    const fallbackW = stageEl ? (stageEl.clientWidth || stageEl.offsetWidth) : (stageOrRect?.width || 1200);
    return {
      dx: fallbackW * 0.5,
      dy: -24,
      wheelCenter: null
    };
  }

  if (!slide04 || !toolsWheelShell || !toolsWheelSvg || !toolsWedgesLayer || !toolsActiveDiamond) {
    return {
      controller: null,
      setOnToolsSync(fn) { onToolsSync = fn; },
      getToolsRunwayEndY,
      getToolsRunwayStep: () => 0,
      getToolsCount: () => TOOLS.length,
      getWheelBottomAnchorInStage
    };
  }

  const NS = 'http://www.w3.org/2000/svg';
  const SLOTS = 12;
  const rIn = 176;
  const rOut = 316;
  const stepDeg = 360 / SLOTS;
  const halfAngle = 12.55 * Math.PI / 180;
  const TOTAL_RUNWAY_STEPS = TOOLS.length + 1; // 0..11 = tools 01..12, 12 = grey trail, 13 = dark stem & release
  const NOTCH_PX = 85;
  const mod = (n, m) => ((n % m) + m) % m;
  const clampRunwayStep = (n) => Math.max(0, Math.min(TOTAL_RUNWAY_STEPS, n));
  const wrapDeg = (deg) => {
    let d = deg % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  };

  function splitTitle(title) {
    const words = String(title || '').trim().split(/\s+/);
    if (words.length <= 1) return [words[0] || '', ''];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }

  function splitTwoRows(text) {
    const words = String(text || '').trim().split(/\s+/).slice(0, 7);
    if (words.length <= 2) return [words.join(' '), ''];
    let best = Math.ceil(words.length / 2);
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ').length;
      const b = words.slice(i).join(' ').length;
      const diff = Math.abs(a - b);
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    }
    return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }

  function buildWedgePath(ri, ro, ha) {
    const a0 = -Math.PI / 2 - ha;
    const a1 = -Math.PI / 2 + ha;
    const x1 = Math.cos(a0) * ri, y1 = Math.sin(a0) * ri;
    const x2 = Math.cos(a0) * ro, y2 = Math.sin(a0) * ro;
    const x3 = Math.cos(a1) * ro, y3 = Math.sin(a1) * ro;
    const x4 = Math.cos(a1) * ri, y4 = Math.sin(a1) * ri;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${ro} ${ro} 0 0 1 ${x3.toFixed(2)} ${y3.toFixed(2)} L ${x4.toFixed(2)} ${y4.toFixed(2)} A ${ri} ${ri} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
  }

  const basePath = buildWedgePath(rIn, rOut, halfAngle);
  const activePath = buildWedgePath(rIn - 6, rOut + 20, halfAngle + 0.004);

  let runwayStep = 0;
  let activeIdx = 0;
  let wheelAngle = 0;
  let wheelAccum = 0;
  let lastWheelTs = 0;
  let wheelStepping = false;

  const nodes = Array.from({ length: SLOTS }, (_, slotIdx) => {
    const g = document.createElementNS(NS, 'g');
    g.classList.add('wedge-group');

    const face = document.createElementNS(NS, 'path');
    face.classList.add('wedge-face');
    face.setAttribute('d', basePath);

    const num = document.createElementNS(NS, 'text');
    num.classList.add('wedge-num');
    num.setAttribute('x', '0');
    num.setAttribute('y', '-252');

    const lbl = document.createElementNS(NS, 'text');
    lbl.classList.add('wedge-label');
    lbl.setAttribute('x', '0');
    lbl.setAttribute('y', '-220');

    const fixedAngle = slotIdx * stepDeg;
    g.setAttribute('transform', `rotate(${fixedAngle.toFixed(2)})`);
    g.appendChild(face);
    g.appendChild(num);
    g.appendChild(lbl);
    toolsWedgesLayer.appendChild(g);
    return { g, face, num, lbl, slotIdx, fixedAngle, toolIdx: null };
  });

  function slotRelOffset(slotIdx, actIdx) {
    let diff = mod(slotIdx - mod(actIdx, SLOTS), SLOTS);
    if (diff > SLOTS / 2) diff -= SLOTS;
    return diff;
  }

  function render() {
    const active = TOOLS[activeIdx];
    const [t1, t2] = splitTitle(active.title);
    if (hubTitle1) hubTitle1.textContent = t1;
    if (hubTitle2) hubTitle2.textContent = t2;
    const [d1, d2] = splitTwoRows(active.desc);
    if (hubDesc1) hubDesc1.textContent = d1;
    if (hubDesc2) hubDesc2.textContent = d2;
    if (toolsHubCounter) toolsHubCounter.textContent = `${activeIdx + 1} / ${TOOLS.length}`;

    toolsWedgesLayer.setAttribute('transform', `rotate(${wheelAngle.toFixed(2)})`);

    nodes.forEach((n) => {
      const diff = slotRelOffset(n.slotIdx, activeIdx);
      const abs = Math.abs(diff);
      const isActive = diff === 0;
      const toolIdx = mod(activeIdx + diff, TOOLS.length);

      if (n.toolIdx !== toolIdx) {
        n.toolIdx = toolIdx;
        n.num.textContent = String(toolIdx + 1).padStart(2, '0');
        n.lbl.textContent = TOOLS[toolIdx].short;
      }

      const opacity = isActive ? 1 : Math.max(0.42, 0.68 - (abs - 1) * 0.052);
      n.g.classList.toggle('is-active', isActive);
      n.face.setAttribute('d', isActive ? activePath : basePath);
      n.num.setAttribute('y', isActive ? '-264' : '-252');
      n.lbl.setAttribute('y', isActive ? '-228' : '-220');
      n.g.style.opacity = opacity.toFixed(2);
      if (isActive && n.g !== toolsWedgesLayer.lastElementChild) toolsWedgesLayer.appendChild(n.g);
    });
  }

  function setRunwayStep(nextStep, immediate = false) {
    const clampedStep = clampRunwayStep(nextStep);
    const nextIdx = Math.min(TOOLS.length - 1, clampedStep);
    const stepChanged = clampedStep !== runwayStep;
    const idxChanged = nextIdx !== activeIdx;

    if (!stepChanged && !idxChanged && !immediate) return false;

    const diff = nextIdx - activeIdx;
    runwayStep = clampedStep;
    activeIdx = nextIdx;
    if (idxChanged) {
      wheelAngle -= diff * stepDeg;
    }

    render();
    if (onToolsSync) onToolsSync(immediate);
    return true;
  }

  function smoothstep(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  function updateProximityFade() {
    const { topY, runway } = getRunwayMetrics();
    const endY = topY + runway;
    const vh = Math.max(1, window.innerHeight || 900);
    const sy = window.scrollY;

    const fadeInStart = topY - vh * 0.9;
    const fadeInEnd = topY - vh * 0.15;
    const fadeOutEnd = endY + vh * 0.85;

    let alpha = 1;
    if (sy < fadeInEnd) {
      alpha = smoothstep((sy - fadeInStart) / Math.max(1, fadeInEnd - fadeInStart));
    } else if (sy > endY) {
      alpha = 1 - smoothstep((sy - endY) / Math.max(1, fadeOutEnd - endY));
    }

    const alphaStr = alpha.toFixed(3);
    toolsWheelShell.style.opacity = alphaStr;
    toolsActiveDiamond.style.opacity = alphaStr;
  }

  function syncWheelFromScroll(immediate = false) {
    if (isMobileMode()) {
      toolsWheelShell.style.opacity = '1';
      toolsActiveDiamond.style.opacity = '1';
      return;
    }
    updateProximityFade();
    if (wheelStepping && !immediate) return;
    const { topY, runway } = getRunwayMetrics();
    const progress = Math.max(0, Math.min(1, (window.scrollY - topY) / runway));
    const step = Math.round(progress * TOTAL_RUNWAY_STEPS);
    setRunwayStep(step, Boolean(immediate));
  }

  let pageSettled = document.readyState === 'complete';
  let lastObservedScrollY = window.scrollY;
  let wasMobile = isMobileMode();

  window.addEventListener('scroll', () => {
    const isInitialRestore = !pageSettled || (lastObservedScrollY === 0 && window.scrollY > window.innerHeight * 0.5);
    lastObservedScrollY = window.scrollY;
    syncWheelFromScroll(isInitialRestore);
  }, { passive: true });
  window.addEventListener('resize', () => {
    const nowMobile = isMobileMode();
    if (nowMobile !== wasMobile) {
      wasMobile = nowMobile;
      wheelAngle = -activeIdx * stepDeg;
      if (nowMobile) {
        toolsWedgesLayer.style.transition = '';
        render();
      }
    }
    syncWheelFromScroll(true);
  }, { passive: true });

  // Mobile Finger-Spin Drag & Wedge Tap (desktop scroll-wheel stays untouched)
  let dragPointerId = null;
  let dragCenterX = 0;
  let dragCenterY = 0;
  let dragLastAngle = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragMoved = false;
  let dragLastTs = 0;
  let dragAngVel = 0;

  function pointerAngleDeg(clientX, clientY) {
    return Math.atan2(clientX - dragCenterX, -(clientY - dragCenterY)) * (180 / Math.PI);
  }

  toolsWheelSvg.addEventListener('pointerdown', (e) => {
    if (!isMobileMode()) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = toolsWheelSvg.getBoundingClientRect();
    dragCenterX = rect.left + rect.width * 0.5;
    dragCenterY = rect.top + rect.height * 0.5;
    dragPointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragMoved = false;
    dragLastAngle = pointerAngleDeg(e.clientX, e.clientY);
    dragLastTs = performance.now();
    dragAngVel = 0;
    toolsWedgesLayer.style.transition = 'none';
    toolsWheelSvg.classList.add('is-dragging');
    try { toolsWheelSvg.setPointerCapture(e.pointerId); } catch (_) {}
  });

  toolsWheelSvg.addEventListener('pointermove', (e) => {
    if (!isMobileMode() || e.pointerId !== dragPointerId) return;
    if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 5) {
      dragMoved = true;
    }
    if (Math.hypot(e.clientX - dragCenterX, e.clientY - dragCenterY) < 12) return;
    const curAngle = pointerAngleDeg(e.clientX, e.clientY);
    const dAngle = wrapDeg(curAngle - dragLastAngle);
    dragLastAngle = curAngle;

    const now = performance.now();
    const dt = Math.max(4, now - dragLastTs);
    dragLastTs = now;
    dragAngVel = dragAngVel * 0.45 + (dAngle / dt) * 0.55;

    wheelAngle += dAngle;
    const nearestStep = Math.round(-wheelAngle / stepDeg);
    activeIdx = mod(nearestStep, TOOLS.length);
    runwayStep = activeIdx;
    render();
  });

  function finishDrag(e) {
    if (e.pointerId !== dragPointerId) return;
    const wasMoved = dragMoved;
    const tapAngle = pointerAngleDeg(e.clientX, e.clientY);
    const tapDist = Math.hypot(e.clientX - dragCenterX, e.clientY - dragCenterY);
    const scale = (toolsWheelSvg.getBoundingClientRect().width || 360) / 800;

    dragPointerId = null;
    toolsWheelSvg.classList.remove('is-dragging');
    toolsWedgesLayer.style.transition = '';
    try { toolsWheelSvg.releasePointerCapture(e.pointerId); } catch (_) {}

    if (!isMobileMode()) return;

    let targetAngle = wheelAngle;
    if (wasMoved) {
      const ageMs = performance.now() - dragLastTs;
      const vel = ageMs < 90 ? dragAngVel : 0;
      const momentum = reduced && reduced.matches ? 0 : Math.max(-180, Math.min(180, vel * 150));
      targetAngle = wheelAngle + momentum;
    } else if (e.type === 'pointerup' && tapDist >= 145 * scale && tapDist <= 350 * scale) {
      targetAngle = wheelAngle - tapAngle;
    }

    const snapStep = Math.round(-targetAngle / stepDeg);
    wheelAngle = -snapStep * stepDeg;
    activeIdx = mod(snapStep, TOOLS.length);
    runwayStep = activeIdx;
    render();
  }

  toolsWheelSvg.addEventListener('pointerup', finishDrag);
  toolsWheelSvg.addEventListener('pointercancel', finishDrag);
  window.addEventListener('pageshow', () => {
    lastObservedScrollY = window.scrollY;
    if (window.scrollY > 0) syncWheelFromScroll(true);
  });
  window.addEventListener('load', () => {
    pageSettled = true;
    lastObservedScrollY = window.scrollY;
    if (window.scrollY > 0) syncWheelFromScroll(true);
  }, { passive: true });

  const controller = {
    clearStepping() { wheelStepping = false; },
    getRunwayTopY() { return getRunwayMetrics().topY; },
    getRunwayEndY() { const { topY, runway } = getRunwayMetrics(); return topY + runway; },
    handleWheel(e) {
      const { rect, topY, runway } = getRunwayMetrics();
      const mult = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dy = e.deltaY * mult;
      if (dy === 0) return false;

      const clampY = scrollNav ? scrollNav.clampY : (v) => v;

      if (dy > 0 && runwayStep === 0 && rect.top <= 24 && rect.top > 0.5) {
        e.preventDefault();
        wheelAccum = 0;
        wheelStepping = true;
        if (scrollNav) scrollNav.lerpTo(clampY(topY));
        return true;
      }

      if (dy < 0 && runwayStep >= TOTAL_RUNWAY_STEPS && rect.bottom >= window.innerHeight - 24 && rect.bottom < window.innerHeight - 0.5) {
        e.preventDefault();
        wheelAccum = 0;
        wheelStepping = true;
        if (scrollNav) scrollNav.lerpTo(clampY(topY + runway));
        return true;
      }

      const inRunway = rect.top <= 0.5 && rect.bottom >= window.innerHeight - 0.5;
      if (!inRunway) return false;

      if (dy > 0 && runwayStep >= TOTAL_RUNWAY_STEPS) return false;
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
        const nextStep = clampRunwayStep(runwayStep + steps);
        const nextY = clampY(topY + (nextStep / TOTAL_RUNWAY_STEPS) * runway);
        if (nextStep === TOTAL_RUNWAY_STEPS) {
          if (Math.abs(window.scrollY - nextY) > 0.5) {
            if (scrollNav) { wheelStepping = true; scrollNav.lerpTo(nextY); }
            else { wheelStepping = false; window.scrollTo(0, nextY); }
          } else {
            wheelStepping = false;
          }
          setRunwayStep(nextStep);
        } else {
          wheelStepping = true;
          if (scrollNav) scrollNav.lerpTo(nextY);
          else { wheelStepping = false; window.scrollTo(0, nextY); }
          setRunwayStep(nextStep);
        }
      }
      return true;
    }
  };

  window.__toolsWheel = {
    jumpTo: (stepOrIdx) => {
      if (isMobileMode()) {
        const idx = mod(Math.round(stepOrIdx), TOOLS.length);
        activeIdx = idx;
        runwayStep = idx;
        wheelAngle = -idx * stepDeg;
        render();
        return;
      }
      const clamped = clampRunwayStep(stepOrIdx);
      const { topY, runway } = getRunwayMetrics();
      const clampY = scrollNav ? scrollNav.clampY : (v) => v;
      const y = clampY(topY + (clamped / TOTAL_RUNWAY_STEPS) * runway);
      wheelStepping = false;
      if (scrollNav) scrollNav.snapTo(y, y);
      else window.scrollTo(0, y);
      setRunwayStep(clamped, true);
    },
    getIndex: () => activeIdx,
    getStep: () => runwayStep
  };

  render();
  syncWheelFromScroll(true);

  return {
    controller,
    setOnToolsSync(fn) { onToolsSync = fn; },
    getToolsRunwayEndY,
    getToolsRunwayStep: () => runwayStep,
    getToolsCount: () => TOOLS.length,
    getWheelBottomAnchorInStage
  };
}
