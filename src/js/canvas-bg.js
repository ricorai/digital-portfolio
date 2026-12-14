/* ==========================================================================
   Adaptive Topographic Wallpaper (Whisper Site-Ready, 11 Light Strata)
   Locked Layer 0: single static continuous <canvas> backdrop (<=4096px slices).
   ========================================================================== */

const VIEW_W = 1440;
const REF_STOPS = [0, 900, 1800, 2700, 5723, 8018, 8918, 9818];

// 11 Light Parchment Strata (01 -> 06+)
const STRATA_SPECS = [
  {
    id: 's01', x0: -260, y0: 420, x1: 1180, y1: -220, dir: -1, band: 640,
    a1: 42, f1: 2.2, p1: 0.4, a2: 18, f2: 4.5, p2: 1.2, a3: 9, f3: 7.0, p3: 0.3,
    fan: 0.12, step: 9, stroke: '#4E6359', fadeTail: false,
    stops: ['#E7EAE0', '#DCE2D8', '#C9D2C8']
  },
  {
    id: 's02', x0: -260, y0: 1060, x1: 1700, y1: 360, dir: 1, band: 520,
    a1: 46, f1: 2.5, p1: 1.1, a2: 20, f2: 5.0, p2: 0.2, a3: 10, f3: 7.5, p3: 1.8,
    fan: 0.14, step: 9.5, stroke: '#4E6359', fadeTail: true,
    stops: ['#E7EAE0', '#DCE2D8', '#F2F3EB']
  },
  {
    id: 's03', x0: -260, y0: 1580, x1: 1700, y1: 1980, dir: 1, band: 480,
    a1: 38, f1: 2.4, p1: 2.0, a2: 16, f2: 4.8, p2: 0.7, a3: 8, f3: 8.0, p3: 1.1,
    fan: 0.11, step: 9.5, stroke: '#4E6359', fadeTail: true,
    stops: ['#E7EAE0', '#DCE2D8', '#C9D2C8']
  },
  {
    id: 's04', x0: -220, y0: 1860, x1: -220, y1: 3120, dir: -1, band: 420, lobe: 560,
    a1: 44, f1: 2.0, p1: 0.6, a2: 18, f2: 4.0, p2: 1.8, a3: 9, f3: 6.2, p3: 0.5,
    fan: 0.13, step: 9, stroke: '#253241', fadeTail: false,
    stops: ['#DCE2D8', '#C9D2C8', '#C0CBC0']
  },
  {
    id: 's05', x0: -260, y0: 2940, x1: 1700, y1: 2180, dir: 1, band: 560,
    a1: 48, f1: 2.2, p1: 1.5, a2: 20, f2: 4.4, p2: 0.9, a3: 10, f3: 7.2, p3: 2.4,
    fan: 0.14, step: 9.5, stroke: '#4E6359', fadeTail: true,
    stops: ['#E7EAE0', '#DCE2D8', '#F2F3EB']
  },
  {
    id: 's06', x0: -220, y0: 3220, x1: -220, y1: 4920, dir: -1, band: 440, lobe: 580,
    a1: 50, f1: 2.3, p1: 0.3, a2: 22, f2: 4.8, p2: 1.6, a3: 10, f3: 7.6, p3: 0.9,
    fan: 0.14, step: 9, stroke: '#4E6359', fadeTail: false,
    stops: ['#E7EAE0', '#DCE2D8', '#C9D2C8']
  },
  {
    id: 's07', x0: 1660, y0: 3480, x1: 1660, y1: 5340, dir: 1, band: 460, lobe: 620,
    a1: 48, f1: 2.1, p1: 2.1, a2: 20, f2: 4.4, p2: 0.4, a3: 9, f3: 7.0, p3: 1.3,
    fan: 0.14, step: 9, stroke: '#253241', fadeTail: false,
    stops: ['#DCE2D8', '#C9D2C8', '#C2CCC1']
  },
  {
    id: 's08', x0: -260, y0: 5640, x1: 1700, y1: 5020, dir: 1, band: 540,
    a1: 44, f1: 2.7, p1: 0.9, a2: 18, f2: 5.1, p2: 1.9, a3: 9, f3: 7.8, p3: 0.6,
    fan: 0.12, step: 9.5, stroke: '#4E6359', fadeTail: true,
    stops: ['#E7EAE0', '#DCE2D8', '#F2F3EB']
  },
  {
    id: 's09', x0: -220, y0: 6040, x1: -220, y1: 7680, dir: -1, band: 400, lobe: 520,
    a1: 46, f1: 2.2, p1: 1.7, a2: 19, f2: 4.5, p2: 0.5, a3: 9, f3: 7.1, p3: 2.0,
    fan: 0.13, step: 10, stroke: '#4E6359', fadeTail: false,
    stops: ['#EAECE3', '#E7EAE0', '#DCE2D8']
  },
  {
    id: 's10', x0: 1660, y0: 6680, x1: 1660, y1: 8340, dir: 1, band: 440, lobe: 580,
    a1: 44, f1: 2.3, p1: 0.6, a2: 18, f2: 4.7, p2: 1.4, a3: 9, f3: 7.4, p3: 0.2,
    fan: 0.13, step: 9.5, stroke: '#253241', fadeTail: false,
    stops: ['#E7EAE0', '#DCE2D8', '#C9D2C8']
  },
  {
    id: 's11', x0: -260, y0: 8480, x1: 1700, y1: 8840, dir: 1, band: 600,
    a1: 40, f1: 2.5, p1: 1.2, a2: 16, f2: 5.0, p2: 2.3, a3: 8, f3: 7.8, p3: 1.0,
    fan: 0.12, step: 9.5, stroke: '#253241', fadeTail: true,
    stops: ['#DCE2D8', '#C9D2C8', '#9EAEAA']
  }
];

function hexToRgba(hex, alpha = 1) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function traceCatmullRom(ctx, pts, scaleX, closed) {
  const n = pts.length;
  if (n < 2) return;
  ctx.moveTo(pts[0][0] * scaleX, pts[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = (p1[0] + (p2[0] - p0[0]) / 6) * scaleX;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = (p2[0] - (p3[0] - p1[0]) / 6) * scaleX;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0] * scaleX, p2[1]);
  }
  if (closed) ctx.closePath();
}

function buildStratumPoints(spec, offsetDist, steps) {
  const dx = spec.x1 - spec.x0;
  const dy = spec.y1 - spec.y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * spec.dir;
  const ny = (dx / len) * spec.dir;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bx = spec.x0 + dx * t;
    const by = spec.y0 + dy * t;
    const lobeEnv = spec.lobe ? Math.sin(t * Math.PI) : 1;
    const env = 1 - (offsetDist / (spec.band * 1.45)) * 0.20;
    const wave =
      (Math.sin(t * Math.PI * spec.f1 + spec.p1) * spec.a1 * env +
       Math.sin(t * Math.PI * spec.f2 + spec.p2) * spec.a2 * env +
       Math.cos(t * Math.PI * spec.f3 + spec.p3) * spec.a3) *
      (spec.lobe ? (0.35 + 0.65 * lobeEnv) : 1);
    const bulge = spec.lobe ? spec.lobe * Math.pow(lobeEnv, 0.85) : 0;
    const fan = 1 + spec.fan * Math.sin(t * Math.PI * 1.6 + spec.p1 * 0.7);
    const d = (offsetDist * fan * (spec.lobe ? (0.28 + 0.72 * lobeEnv) : 1)) + bulge + wave;
    pts.push([bx + nx * d, by + ny * d]);
  }
  return pts;
}

function makeYMapper(liveStops) {
  const last = REF_STOPS.length - 1;
  return function mapY(refY) {
    if (refY <= 0) {
      const scale0 = (liveStops[1] - liveStops[0]) / (REF_STOPS[1] - REF_STOPS[0]);
      return refY * scale0;
    }
    if (refY >= REF_STOPS[last]) {
      const scaleN = (liveStops[last] - liveStops[last - 1]) / (REF_STOPS[last] - REF_STOPS[last - 1]);
      return liveStops[last] + (refY - REF_STOPS[last]) * scaleN;
    }
    for (let i = 0; i < last; i++) {
      const r0 = REF_STOPS[i];
      const r1 = REF_STOPS[i + 1];
      if (refY <= r1) {
        const t = (refY - r0) / (r1 - r0 || 1);
        return liveStops[i] + (liveStops[i + 1] - liveStops[i]) * t;
      }
    }
    return liveStops[last];
  };
}

function localScaleAt(refY, liveStops) {
  const last = REF_STOPS.length - 1;
  for (let i = 0; i < last; i++) {
    if (refY <= REF_STOPS[i + 1] || i === last - 1) {
      const ratio = (liveStops[i + 1] - liveStops[i]) / (REF_STOPS[i + 1] - REF_STOPS[i]);
      return Math.max(0.62, Math.min(1.25, ratio));
    }
  }
  return 1;
}

function prepareStratum(rawSpec, isNight, mapY, liveStops) {
  const yScale = rawSpec.lobe ? 1 : localScaleAt((rawSpec.y0 + rawSpec.y1) * 0.5, liveStops);
  const spec = {
    ...rawSpec,
    y0: mapY(rawSpec.y0),
    y1: mapY(rawSpec.y1),
    band: rawSpec.band * yScale,
    step: rawSpec.step * yScale,
    a1: rawSpec.a1 * yScale,
    a2: rawSpec.a2 * yScale,
    a3: rawSpec.a3 * yScale
  };

  const ridgePts = buildStratumPoints(spec, 0, 28);
  const polyPts = spec.lobe
    ? ridgePts.concat([[spec.x1, spec.y1], [spec.x0, spec.y0]])
    : ridgePts.concat(buildStratumPoints(spec, spec.band, 28).reverse());

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < polyPts.length; i++) {
    const y = polyPts[i][1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const linesA = [];
  const linesB = [];
  const totalDist = spec.lobe ? spec.lobe : spec.band;
  const count = Math.floor(totalDist / Math.max(4, spec.step));
  for (let k = 1; k < count; k++) {
    const dist = spec.lobe ? -(k * spec.step) : (k * spec.step);
    const lPts = buildStratumPoints(spec, dist, 28);
    if (k % 2 === 1) linesA.push(lPts);
    else linesB.push(lPts);
  }

  const dx = spec.x1 - spec.x0;
  const dy = spec.y1 - spec.y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * spec.dir;
  const ny = (dx / len) * spec.dir;
  const mx = (spec.x0 + spec.x1) * 0.5;
  const my = (spec.y0 + spec.y1) * 0.5;
  const span = spec.lobe ? spec.lobe : spec.band * 0.92;

  return {
    isNight,
    stroke: spec.stroke,
    crestStroke: spec.crestStroke,
    polyPts,
    ridgePts,
    linesA,
    linesB,
    minY: minY - 8,
    maxY: maxY + 8,
    gx0: mx,
    gy0: my,
    gx1: mx + nx * span,
    gy1: my + ny * span,
    gradStops: [
      [0, hexToRgba(spec.stops[0], 1)],
      [0.5, hexToRgba(spec.stops[1], spec.fadeTail ? 0.68 : 1)],
      [1, hexToRgba(spec.stops[2], spec.fadeTail ? 0 : 1)]
    ]
  };
}

function buildValleyCurves(valleyMaxY) {
  const curves = [];
  for (let yBase = -260; yBase <= valleyMaxY; yBase += 42) {
    const pts = [];
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const x = -120 + 1680 * t;
      const y = yBase - 320 * t +
        Math.sin(t * Math.PI * 2.3 + yBase * 0.0022) * 34 +
        Math.cos(t * Math.PI * 4.6 + yBase * 0.0014) * 14;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      pts.push([x, y]);
    }
    curves.push({ pts, minY: minY - 4, maxY: maxY + 4 });
  }
  return curves;
}

function drawStratum(ctx, st, scaleX) {
  ctx.save();
  ctx.beginPath();
  traceCatmullRom(ctx, st.polyPts, scaleX, true);

  const grad = ctx.createLinearGradient(st.gx0 * scaleX, st.gy0, st.gx1 * scaleX, st.gy1);
  for (const [offset, color] of st.gradStops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  ctx.lineCap = 'round';
  if (st.isNight) {
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.50;
    ctx.beginPath();
    for (let i = 0; i < st.linesA.length; i++) traceCatmullRom(ctx, st.linesA[i], scaleX, false);
    for (let i = 0; i < st.linesB.length; i++) traceCatmullRom(ctx, st.linesB[i], scaleX, false);
    ctx.stroke();
  } else {
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.165;
    ctx.beginPath();
    for (let i = 0; i < st.linesA.length; i++) traceCatmullRom(ctx, st.linesA[i], scaleX, false);
    ctx.stroke();

    ctx.globalAlpha = 0.095;
    ctx.beginPath();
    for (let i = 0; i < st.linesB.length; i++) traceCatmullRom(ctx, st.linesB[i], scaleX, false);
    ctx.stroke();

    ctx.strokeStyle = '#FAFBF5';
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.56;
    ctx.beginPath();
    traceCatmullRom(ctx, st.ridgePts, scaleX, false);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  traceCatmullRom(ctx, st.ridgePts, scaleX, false);
  if (st.isNight) {
    ctx.strokeStyle = st.crestStroke;
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.50;
  } else {
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 1.15;
    ctx.globalAlpha = 0.24;
  }
  ctx.stroke();
  ctx.restore();
}

function drawValleyLines(ctx, curves, y0, y1, scaleX) {
  ctx.save();
  ctx.strokeStyle = '#4E6359';
  ctx.lineWidth = 0.7;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.058;
  ctx.beginPath();
  for (let i = 0; i < curves.length; i++) {
    const c = curves[i];
    if (c.maxY < y0 || c.minY > y1) continue;
    traceCatmullRom(ctx, c.pts, scaleX, false);
  }
  ctx.stroke();
  ctx.restore();
}

function drawStrataList(ctx, strata, y0, y1, scaleX) {
  for (let i = 0; i < strata.length; i++) {
    const st = strata[i];
    if (st.maxY < y0 || st.minY > y1) continue;
    drawStratum(ctx, st, scaleX);
  }
}

export function initCanvasBg() {
  const deckWrap = document.querySelector('.deck-wrap');
  if (!deckWrap) return { sync: () => {}, syncAnchors: () => {} };

  let host = document.getElementById('canvasBg');
  let clip = host && host.parentElement && host.parentElement.classList.contains('canvas-bg-clip')
    ? host.parentElement
    : null;
  if (!clip) {
    clip = document.createElement('div');
    clip.className = 'canvas-bg-clip';
    clip.setAttribute('aria-hidden', 'true');
    if (host) {
      host.parentNode.insertBefore(clip, host);
      clip.appendChild(host);
    } else {
      deckWrap.insertBefore(clip, deckWrap.firstChild);
    }
  }
  if (!host) {
    host = document.createElement('div');
    host.id = 'canvasBg';
    host.className = 'canvas-bg';
    clip.appendChild(host);
  }

  const slides = [];
  for (let i = 1; i <= 7; i++) {
    slides.push(document.getElementById(`slide-0${i}`));
  }

  const runway = document.getElementById('toolsRunway') || (slides[3] ? slides[3].querySelector('.tools-runway') : null);
  const stage = runway ? runway.querySelector('.tools-stage') : null;

  const scratchA = document.createElement('canvas');
  let lastRenderW = 0;
  let lastDpr = 0;
  let lastStageH = 0;
  let lastRunwayH = 0;
  let lastNonS3PinStart = -1;
  let lastNonS3DocH = 0;

  let basePinStart = 0;
  let lastAppliedPinStart = -1;
  let topClipEl = null;
  let bgRunwayEl = null;
  let pinCanvasEl = null;
  let bottomBandEl = null;

  function getDocOffset(el) {
    if (!el) return 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== deckWrap) {
      top += cur.offsetTop || 0;
      cur = cur.offsetParent;
    }
    if (cur === deckWrap) return top;
    return Math.round(el.getBoundingClientRect().top - deckWrap.getBoundingClientRect().top);
  }

  function measureMaxS3Height(s3) {
    if (!s3) return 900;
    const stage = s3.querySelector('.exp-stage');
    const acc = document.getElementById('expAccordion');
    if (!stage || !acc) return s3.offsetHeight;
    const stageStyle = getComputedStyle(stage);
    const padTop = parseFloat(stageStyle.paddingTop) || 0;
    const padBot = parseFloat(stageStyle.paddingBottom) || 0;
    const stageGap = parseFloat(stageStyle.rowGap || stageStyle.gap) || 0;
    const head = stage.querySelector('.section-head-split');
    const headH = head ? head.offsetHeight : 0;
    const accStyle = getComputedStyle(acc);
    const accGap = parseFloat(accStyle.rowGap || accStyle.gap) || 0;
    const rows = acc.querySelectorAll('.exp-row');
    let accH = 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowStyle = getComputedStyle(row);
      const rowBorders = (parseFloat(rowStyle.borderTopWidth) || 0) + (parseFloat(rowStyle.borderBottomWidth) || 0);
      const trigger = row.querySelector('.exp-trigger');
      const inner = row.querySelector('.exp-panel-inner');
      const triggerH = trigger ? trigger.offsetHeight : 0;
      const innerH = inner ? Math.ceil(Math.max(inner.scrollHeight, inner.offsetHeight)) : 0;
      accH += rowBorders + triggerH + innerH;
      if (i > 0) accH += accGap;
    }
    const minH = parseFloat(getComputedStyle(s3).minHeight) || window.innerHeight || 0;
    return Math.max(Math.ceil(minH), Math.ceil(padTop + headH + (head ? stageGap : 0) + accH + padBot));
  }

  function measureLayerMetrics() {
    const hostW = Math.max(1, Math.round(host.clientWidth || deckWrap.clientWidth || window.innerWidth || 1440));
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const boxes = [];
    for (let i = 0; i < 7; i++) {
      const s = slides[i];
      const top = s ? Math.round(getDocOffset(s)) : REF_STOPS[i];
      const h = s ? Math.round(s.offsetHeight) : (REF_STOPS[i + 1] - REF_STOPS[i]);
      boxes.push({ top, h });
    }
    const s7End = boxes[6].top + boxes[6].h;
    const docH = Math.max(1, Math.round(Math.max(deckWrap.scrollHeight || 0, s7End)));
    const s3MaxH = measureMaxS3Height(slides[2]);
    const extraS3H = slides[2] ? Math.max(0, s3MaxH - boxes[2].h) : 0;
    const maxWorldH = Math.max(docH, docH + extraS3H + 120);

    return {
      hostW,
      dpr,
      docH,
      extraS3H,
      maxWorldH,
      boxes
    };
  }

  function paintRegion(canvas, worldY0, sliceH, state) {
    if (sliceH <= 0) return;
    const { hostW, dpr, scaleX, valleyCurves, lightStrata } = state;
    const physW = Math.max(1, Math.ceil(hostW * dpr));
    const physH = Math.max(1, Math.ceil(sliceH * dpr));

    canvas.width = physW;
    canvas.height = physH;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const worldY1 = worldY0 + sliceH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);

    // 1. Continuous solid parchment base (2px overfill prevents fractional-DPR edge sampling)
    ctx.fillStyle = '#F2F3EB';
    ctx.fillRect(0, worldY0 - 2, hostW + 2, sliceH + 4);

    // 2. Valley contour field
    drawValleyLines(ctx, valleyCurves, worldY0, worldY1, scaleX);

    // 3. 11 light parchment strata blended once via scratchA
    scratchA.width = physW;
    scratchA.height = physH;
    const ctxA = scratchA.getContext('2d');
    ctxA.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);
    drawStrataList(ctxA, lightStrata, worldY0, worldY1, scaleX);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.64;
    ctx.drawImage(scratchA, 0, 0);
    ctx.restore();
  }

  function renderSlice(targetEl, docY0, worldY0, sliceH, state) {
    if (sliceH <= 0) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'canvas-bg-slice';
    canvas.style.top = `${docY0}px`;
    canvas.style.height = `${sliceH}px`;
    targetEl.appendChild(canvas);
    paintRegion(canvas, worldY0, sliceH, state);
  }

  function applyShift(curPinStartOverride) {
    if (!topClipEl && !bgRunwayEl && !bottomBandEl) return;
    const curPinStart = typeof curPinStartOverride === 'number'
      ? curPinStartOverride
      : (runway && stage ? Math.round(getDocOffset(runway)) : 0);
    if (curPinStart === lastAppliedPinStart) return;
    lastAppliedPinStart = curPinStart;
    const deltaY = curPinStart - basePinStart;
    if (topClipEl) {
      topClipEl.style.height = `${Math.max(0, curPinStart + 16)}px`;
    }
    const tx = `translate3d(0, ${deltaY}px, 0)`;
    if (bgRunwayEl) {
      bgRunwayEl.style.transform = tx;
    }
    if (pinCanvasEl) {
      pinCanvasEl.style.top = `${-deltaY}px`;
    }
    if (bottomBandEl) {
      bottomBandEl.style.transform = tx;
    }
  }

  function render(force = false) {
    const m = measureLayerMetrics();
    const pinStart = runway && stage ? Math.round(getDocOffset(runway)) : 0;
    const stageH = runway && stage ? Math.max(1, Math.round(stage.offsetHeight || window.innerHeight || 900)) : 0;
    const runwayH = runway && stage ? Math.max(stageH, Math.round(runway.offsetHeight || stageH)) : 0;
    const s3H = m.boxes[2] ? m.boxes[2].h : 0;
    const nonS3PinStart = pinStart - s3H;
    const nonS3DocH = m.docH - s3H;
    if (
      !force &&
      m.hostW === lastRenderW &&
      m.dpr === lastDpr &&
      stageH === lastStageH &&
      runwayH === lastRunwayH &&
      Math.abs(nonS3PinStart - lastNonS3PinStart) <= 2 &&
      Math.abs(nonS3DocH - lastNonS3DocH) <= 2
    ) {
      applyShift(pinStart);
      return;
    }
    lastRenderW = m.hostW;
    lastDpr = m.dpr;
    lastStageH = stageH;
    lastRunwayH = runwayH;
    lastNonS3PinStart = nonS3PinStart;
    lastNonS3DocH = nonS3DocH;
    basePinStart = pinStart;
    lastAppliedPinStart = pinStart;

    const pinSpan = Math.max(0, runwayH - stageH);

    const liveWorldStops = [
      0,
      Math.max(1, m.boxes[1].top),
      Math.max(2, m.boxes[2].top),
      Math.max(3, m.boxes[3].top),
      Math.max(4, m.boxes[4].top - pinSpan),
      Math.max(5, m.boxes[5].top - pinSpan),
      Math.max(6, m.boxes[6].top - pinSpan),
      Math.max(7, m.docH - pinSpan)
    ];

    const mapY = makeYMapper(liveWorldStops);
    const lightStrata = STRATA_SPECS.map((s) => prepareStratum(s, false, mapY, liveWorldStops));
    const valleyCurves = buildValleyCurves(Math.ceil((m.maxWorldH - pinSpan) + 320));

    const state = {
      hostW: m.hostW,
      dpr: m.dpr,
      scaleX: m.hostW / VIEW_W,
      valleyCurves,
      lightStrata
    };

    const maxSliceCssH = Math.min(2048, Math.floor(4096 / m.dpr));
    topClipEl = null;
    bgRunwayEl = null;
    pinCanvasEl = null;
    bottomBandEl = null;
    host.innerHTML = '';

    function renderBand(targetEl, docStart, worldStart, bandH) {
      let offset = 0;
      while (offset < bandH) {
        const sliceH = Math.min(maxSliceCssH, bandH - offset);
        renderSlice(targetEl, docStart + offset, worldStart + offset, sliceH, state);
        offset += sliceH;
      }
    }

    if (runway && stage && pinSpan > 0) {
      const topClip = document.createElement('div');
      topClip.className = 'canvas-bg-top-clip';
      topClip.setAttribute('aria-hidden', 'true');
      topClip.style.height = `${Math.max(0, pinStart + 16)}px`;
      host.appendChild(topClip);
      topClipEl = topClip;
      const topBandH = Math.max(0, pinStart + m.extraS3H + 32);
      renderBand(topClip, 0, 0, topBandH);

      const bgRunway = document.createElement('div');
      bgRunway.className = 'tools-bg-runway';
      bgRunway.style.top = `${pinStart}px`;
      bgRunway.style.height = `${runwayH}px`;
      bgRunway.style.transform = 'translate3d(0, 0px, 0)';
      const pinCanvas = document.createElement('canvas');
      pinCanvas.id = 'toolsBgPin';
      pinCanvas.className = 'tools-bg-pin';
      pinCanvas.style.height = `${stageH}px`;
      pinCanvas.setAttribute('aria-hidden', 'true');
      bgRunway.appendChild(pinCanvas);
      host.appendChild(bgRunway);
      bgRunwayEl = bgRunway;
      pinCanvasEl = pinCanvas;
      paintRegion(pinCanvas, pinStart, stageH, state);

      const bottomDocStart = Math.max(0, pinStart + runwayH - 16);
      const bottomWorldStart = Math.max(0, pinStart + stageH - 16);
      const bottomBandH = Math.max(0, m.maxWorldH - bottomDocStart);
      const bottomBand = document.createElement('div');
      bottomBand.className = 'canvas-bg-bottom-band';
      bottomBand.setAttribute('aria-hidden', 'true');
      bottomBand.style.top = `${bottomDocStart}px`;
      bottomBand.style.height = `${bottomBandH}px`;
      bottomBand.style.transform = 'translate3d(0, 0px, 0)';
      host.appendChild(bottomBand);
      bottomBandEl = bottomBand;
      renderBand(bottomBand, 0, bottomWorldStart, bottomBandH);
    } else {
      renderBand(host, 0, 0, m.maxWorldH);
    }
  }

  let resizeRaf = 0;
  function scheduleResizeRender() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      render(false);
    });
  }

  window.addEventListener('resize', scheduleResizeRender, { passive: true });
  if (typeof ResizeObserver !== 'undefined') {
    const roViewport = new ResizeObserver(scheduleResizeRender);
    if (runway) roViewport.observe(runway);
    if (slides[2]) {
      const roS3 = new ResizeObserver(() => applyShift());
      roS3.observe(slides[2]);
    }
  }
  render(true);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => render(true));
  }

  return {
    sync: () => render(false),
    syncAnchors: () => applyShift()
  };
}
