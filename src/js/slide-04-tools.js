import { TOOLS } from '../data/tools.js?v=38';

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
  const trailTrackLine = document.getElementById('trailTrackLine');
  const trailDropLine = document.getElementById('trailDropLine');
  const trailDropHead = document.getElementById('trailDropHead');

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
    return { left, top, width: el.offsetWidth || 0, height: el.offsetHeight || 0 };
  }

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

      const dx = svgLeftInStage + svgW * 0.5;
      const dy = svgTopInStage + ((480 + 400) / 800) * svgH;
      const startHalfW = (4 / 800) * svgW;

      return {
        dx,
        dy,
        startHalfW,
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
      startHalfW: window.innerWidth <= 820 ? 3.2 : 4,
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

  const NS = 'http://www.w3.org/2000/svg';
  const SLOTS = 13;
  const rIn = 176;
  const rOut = 316;
  const stepDeg = 360 / SLOTS;
  const halfAngle = 12.55 * Math.PI / 180;
  const TOTAL_RUNWAY_STEPS = TOOLS.length; // 0..15 = tools, 16 = reveal trail & release
  const NOTCH_PX = 85;
  const mod = (n, m) => ((n % m) + m) % m;
  const clampRunwayStep = (n) => Math.max(0, Math.min(TOTAL_RUNWAY_STEPS, n));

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
  let ghostRevealed = false;
  let dropRevealed = false;
  let dropInstant = false;
  let wheelAngle = 0;
  let wheelAccum = 0;
  let lastWheelTs = 0;
  let wheelStepping = false;
  let parkedAtStep15 = false;

  const nodes = Array.from({ length: SLOTS }, (_, slotIdx) => {
    const g = document.createElementNS(NS, 'g');
    g.classList.add('wedge-group');
    g.setAttribute('filter', 'url(#wedgeShadow)');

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

    const showTrack = ghostRevealed || dropRevealed;
    const showDrop = dropRevealed;
    if (trailTrackLine) trailTrackLine.classList.toggle('is-active', showTrack);
    if (trailDropLine) {
      trailDropLine.classList.toggle('is-instant', dropInstant);
      trailDropLine.classList.toggle('is-active', showDrop);
    }
    if (trailDropHead) {
      trailDropHead.classList.toggle('is-instant', dropInstant);
      trailDropHead.classList.toggle('is-active', showDrop);
    }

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
      if (isActive) toolsWedgesLayer.appendChild(n.g);
    });
  }

  function setRunwayStep(nextStep, immediate = false, nextDrop = null) {
    const clampedStep = clampRunwayStep(nextStep);
    const nextIdx = Math.min(TOOLS.length - 1, clampedStep);
    const nextGhost = clampedStep >= TOOLS.length;
    const resolvedDrop = nextDrop !== null ? Boolean(nextDrop) : dropRevealed;
    const resolvedInstant = Boolean(immediate && resolvedDrop);
    const stepChanged = clampedStep !== runwayStep;
    const idxChanged = nextIdx !== activeIdx;
    const ghostChanged = nextGhost !== ghostRevealed;
    const dropChanged = resolvedDrop !== dropRevealed || resolvedInstant !== dropInstant;

    if (!stepChanged && !idxChanged && !ghostChanged && !dropChanged && !immediate) return false;

    const diff = nextIdx - activeIdx;
    runwayStep = clampedStep;
    activeIdx = nextIdx;
    ghostRevealed = nextGhost;
    dropRevealed = resolvedDrop;
    dropInstant = resolvedInstant;
    if (idxChanged) {
      wheelAngle -= diff * stepDeg;
    }

    render();
    if (onToolsSync) onToolsSync(immediate);
    return true;
  }

  function syncWheelFromScroll(immediate = false) {
    if (wheelStepping && !immediate) return;
    const { topY, runway } = getRunwayMetrics();
    const endY = topY + runway;
    if (!immediate && parkedAtStep15 && Math.abs(window.scrollY - endY) <= 4) return;
    if (Math.abs(window.scrollY - endY) > 4 || window.scrollY > endY + 2) parkedAtStep15 = false;
    const progress = Math.max(0, Math.min(1, (window.scrollY - topY) / runway));
    const step = Math.round(progress * TOTAL_RUNWAY_STEPS);
    const pastRunway = window.scrollY > endY + 2;
    setRunwayStep(step, Boolean(immediate), pastRunway);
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
        const prevStep = runwayStep;
        const nextStep = clampRunwayStep(runwayStep + steps);
        const nextY = clampY(topY + (nextStep / TOTAL_RUNWAY_STEPS) * runway);
        if (nextStep === TOTAL_RUNWAY_STEPS) {
          parkedAtStep15 = false;
          if (Math.abs(window.scrollY - nextY) > 0.5) {
            if (scrollNav) { wheelStepping = true; scrollNav.lerpTo(nextY); }
            else { wheelStepping = false; window.scrollTo(0, nextY); }
          } else {
            wheelStepping = false;
          }
          setRunwayStep(nextStep);
        } else if (prevStep === TOTAL_RUNWAY_STEPS && nextStep === TOTAL_RUNWAY_STEPS - 1) {
          parkedAtStep15 = true;
          const endY = clampY(topY + runway);
          if (Math.abs(window.scrollY - endY) > 0.5) {
            if (scrollNav) { wheelStepping = true; scrollNav.lerpTo(endY); }
            else { wheelStepping = false; window.scrollTo(0, endY); }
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
      setRunwayStep(clamped, true, false);
    },
    getIndex: () => activeIdx,
    getStep: () => runwayStep,
    isGhostRevealed: () => ghostRevealed,
    isDropRevealed: () => dropRevealed
  };

  render();
  syncWheelFromScroll(true);

  return {
    controller,
    setOnToolsSync(fn) { onToolsSync = fn; },
    getToolsRunwayEndY,
    getUnpinnedDiamondVertexInStage
  };
}
