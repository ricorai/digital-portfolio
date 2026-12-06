/* ==========================================================================
   Adaptive Topographic Wallpaper (Whisper Site-Ready, 14 Deterministic Strata)
   GPU-composited <canvas> slices (<=4096px) + sticky-pinned Slide 04 runway.
   ========================================================================== */

const VIEW_W = 1440;
const REF_STOPS = [0, 900, 1800, 2700, 5723, 8018, 8918, 9818];

// 11 Light Parchment Strata (01 -> 06) + 3 Nightfall Slate Strata (07) = 14 total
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

const NIGHT_STRATA_SPECS = [
  {
    id: 'n12', x0: -260, y0: 9380, x1: 1700, y1: 8740, dir: 1, band: 580,
    a1: 38, f1: 2.2, p1: 0.5, a2: 16, f2: 4.4, p2: 1.8, a3: 7, f3: 6.8, p3: 0.7,
    fan: 0.12, step: 9.5, stroke: '#384A5E', crestStroke: '#43576E', fadeTail: false,
    stops: ['#2E3E50', '#293849', '#253241']
  },
  {
    id: 'n13', x0: -260, y0: 8980, x1: 1700, y1: 9600, dir: 1, band: 600,
    a1: 42, f1: 2.5, p1: 1.4, a2: 17, f2: 4.9, p2: 0.4, a3: 8, f3: 7.4, p3: 1.9,
    fan: 0.13, step: 9.5, stroke: '#2F3F52', crestStroke: '#384A5E', fadeTail: false,
    stops: ['#2A394B', '#253241', '#1E2936']
  },
  {
    id: 'n14', x0: -260, y0: 9880, x1: 1700, y1: 9220, dir: 1, band: 720,
    a1: 36, f1: 2.1, p1: 2.1, a2: 15, f2: 4.3, p2: 1.1, a3: 7, f3: 6.9, p3: 0.3,
    fan: 0.11, step: 9, stroke: '#384A5E', crestStroke: '#465B73', fadeTail: false,
    stops: ['#2F3F52', '#283647', '#253241']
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
  if (!host) {
    host = document.createElement('div');
    host.id = 'canvasBg';
    host.className = 'canvas-bg';
    host.setAttribute('aria-hidden', 'true');
    deckWrap.insertBefore(host, deckWrap.firstChild);
  }

  host.innerHTML = '';

  const topSeg = document.createElement('div');
  topSeg.className = 'canvas-bg-seg canvas-bg-seg--top';
  const topFixed = document.createElement('div');
  topFixed.className = 'canvas-bg-top-fixed';
  const topExp = document.createElement('div');
  topExp.className = 'canvas-bg-top-exp';
  const topExpInner = document.createElement('div');
  topExpInner.className = 'canvas-bg-top-exp-inner';
  topExp.appendChild(topExpInner);

  const runwaySeg = document.createElement('div');
  runwaySeg.className = 'canvas-bg-runway';
  const pinEl = document.createElement('div');
  pinEl.className = 'canvas-bg-pin';
  runwaySeg.appendChild(pinEl);

  const bottomSeg = document.createElement('div');
  bottomSeg.className = 'canvas-bg-seg canvas-bg-seg--bottom';

  host.append(topSeg, runwaySeg, bottomSeg);

  const slides = [];
  for (let i = 1; i <= 7; i++) {
    slides.push(document.getElementById(`slide-0${i}`));
  }

  const scratchA = document.createElement('canvas');
  const scratchB = document.createElement('canvas');

  let lastBakeSig = '';
  let bakedS3Top = 1800;
  let bakedS3MaxH = 1470;
  let bakedBottomStartWorldY = 3270 + 900;
  let bakedWorldH = 9818;
  let bakedDuskReactiveWorldTop = 8018;
  let cachedS6DocTop = 8018;
  let cachedS7DocTop = 8918;

  let bandEls = {
    s01: null,
    s02: null,
    s03: null,
    s05: null,
    s06: null,
    s07: null,
    nightReactive: null
  };

  function getDocOffset(el) {
    if (!el) return 0;
    if (el.offsetParent === deckWrap) return el.offsetTop;
    return Math.round(el.getBoundingClientRect().top - deckWrap.getBoundingClientRect().top);
  }

  function measureMaxS3Height(s3) {
    if (!s3) return 900;
    const stage = s3.querySelector('.exp-stage');
    const acc = document.getElementById('expAccordion');
    if (!stage || !acc) return s3.offsetHeight;
    const s3Rect = s3.getBoundingClientRect();
    const accRect = acc.getBoundingClientRect();
    const padBot = parseFloat(getComputedStyle(stage).paddingBottom) || 0;
    let unexpanded = 0;
    const rows = acc.querySelectorAll('.exp-row');
    for (let i = 0; i < rows.length; i++) {
      const panel = rows[i].querySelector('.exp-panel');
      const inner = rows[i].querySelector('.exp-panel-inner');
      if (!panel || !inner) continue;
      const innerH = Math.ceil(Math.max(inner.scrollHeight, inner.getBoundingClientRect().height, inner.offsetHeight));
      unexpanded += Math.max(0, innerH - panel.offsetHeight);
    }
    const naturalExpanded = Math.ceil((accRect.bottom - s3Rect.top) + padBot + unexpanded);
    return Math.max(s3.offsetHeight, naturalExpanded);
  }

  function measureLiveAnchors() {
    const hostW = Math.max(1, Math.round(host.clientWidth || deckWrap.clientWidth || window.innerWidth || 1440));
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const boxes = [];
    for (let i = 0; i < 7; i++) {
      const s = slides[i];
      const top = s ? Math.round(getDocOffset(s)) : Math.round((REF_STOPS[i] / 9818) * 9818);
      const h = s ? Math.round(s.offsetHeight) : (REF_STOPS[i + 1] - REF_STOPS[i]);
      boxes.push({ top, h });
    }
    const s7End = boxes[6].top + boxes[6].h;
    const docH = Math.max(1, Math.round(Math.max(deckWrap.scrollHeight || 0, s7End)));
    const stageH = Math.max(1, Math.round(pinEl.offsetHeight || window.innerHeight || 900));
    const s3MaxH = measureMaxS3Height(slides[2]);
    const s5Top = boxes[4].top;
    const bottomH = Math.max(1, docH - s5Top);

    return {
      hostW,
      dpr,
      docH,
      boxes,
      stageH,
      s3MaxH,
      s5Top,
      bottomH
    };
  }

  function createBand(cls, top, height) {
    const el = document.createElement('div');
    el.className = `sec-band ${cls}`;
    el.setAttribute('aria-hidden', 'true');
    if (top !== null) el.style.top = `${top}px`;
    if (height !== null) el.style.height = `${height}px`;
    return el;
  }

  function renderSlice(container, segTopWorldY, worldY0, sliceH, state) {
    if (sliceH <= 0) return;
    const { hostW, dpr, worldH, scaleX, baseStops, lightFadeStart, lightFadeEnd, nightFadeStart, nightFadeEnd, valleyCurves, lightStrata, nightStrata } = state;
    const physW = Math.max(1, Math.round(hostW * dpr));
    const physH = Math.max(1, Math.round(sliceH * dpr));

    const canvas = document.createElement('canvas');
    canvas.className = 'canvas-bg-slice';
    canvas.width = physW;
    canvas.height = physH;
    canvas.style.top = `${worldY0 - segTopWorldY}px`;
    canvas.style.height = `${sliceH}px`;
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const worldY1 = worldY0 + sliceH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);

    // 1. Continuous sky-to-nightfall background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, worldH);
    for (const [offset, color] of baseStops) {
      bgGrad.addColorStop(offset, color);
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, worldY0, hostW, sliceH);

    // 2. Valley field + 11 light strata with parchment mask fade
    if (worldY0 < lightFadeEnd) {
      const needsMask = worldY1 > lightFadeStart;

      scratchA.width = physW;
      scratchA.height = physH;
      const ctxA = scratchA.getContext('2d');
      ctxA.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);
      drawStrataList(ctxA, lightStrata, worldY0, worldY1, scaleX);

      if (!needsMask) {
        drawValleyLines(ctx, valleyCurves, worldY0, worldY1, scaleX);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 0.64;
        ctx.drawImage(scratchA, 0, 0);
        ctx.restore();
      } else {
        scratchB.width = physW;
        scratchB.height = physH;
        const ctxB = scratchB.getContext('2d');
        ctxB.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);
        drawValleyLines(ctxB, valleyCurves, worldY0, worldY1, scaleX);

        ctxB.save();
        ctxB.setTransform(1, 0, 0, 1, 0, 0);
        ctxB.globalAlpha = 0.64;
        ctxB.drawImage(scratchA, 0, 0);

        ctxB.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);
        ctxB.globalAlpha = 1;
        ctxB.globalCompositeOperation = 'destination-in';
        const mGrad = ctxB.createLinearGradient(0, lightFadeStart, 0, lightFadeEnd);
        mGrad.addColorStop(0, 'rgba(255,255,255,1)');
        mGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctxB.fillStyle = mGrad;
        ctxB.fillRect(0, worldY0, hostW, sliceH);
        ctxB.restore();

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(scratchB, 0, 0);
        ctx.restore();
      }
    }

    // 3. Nightfall 3 slate strata with nightfall mask fade
    if (worldY1 > nightFadeStart) {
      const needsMask = worldY0 < nightFadeEnd;
      if (!needsMask) {
        drawStrataList(ctx, nightStrata, worldY0, worldY1, scaleX);
      } else {
        scratchA.width = physW;
        scratchA.height = physH;
        const ctxA = scratchA.getContext('2d');
        ctxA.setTransform(dpr, 0, 0, dpr, 0, -worldY0 * dpr);
        drawStrataList(ctxA, nightStrata, worldY0, worldY1, scaleX);

        ctxA.save();
        ctxA.globalCompositeOperation = 'destination-in';
        const nGrad = ctxA.createLinearGradient(0, nightFadeStart, 0, nightFadeEnd);
        nGrad.addColorStop(0, 'rgba(255,255,255,0)');
        nGrad.addColorStop(1, 'rgba(255,255,255,1)');
        ctxA.fillStyle = nGrad;
        ctxA.fillRect(0, worldY0, hostW, sliceH);
        ctxA.restore();

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(scratchA, 0, 0);
        ctx.restore();
      }
    }
  }

  function renderSegmentSlices(container, segStartWorldY, segEndWorldY, maxSliceCssH, state) {
    let y = segStartWorldY;
    while (y < segEndWorldY) {
      const nextY = Math.min(segEndWorldY, y + maxSliceCssH);
      renderSlice(container, segStartWorldY, y, nextY - y, state);
      y = nextY;
    }
  }

  function getBakeSig(m) {
    return `${m.hostW}|${m.dpr}|${m.stageH}|${m.boxes[0].h}|${m.boxes[1].h}|${m.boxes[2].top}|${m.s3MaxH}|${m.boxes[4].h}|${m.boxes[5].h}|${m.bottomH}`;
  }

  function applyAnchors(m) {
    const s3Top = m.boxes[2].top;
    const s4Top = m.boxes[3].top;
    const s5Top = m.boxes[4].top;
    const s6Top = m.boxes[5].top;
    const s7Top = m.boxes[6].top;

    cachedS6DocTop = s6Top;
    cachedS7DocTop = s7Top;

    topSeg.style.top = '0px';
    topSeg.style.height = `${Math.max(0, s4Top)}px`;

    topFixed.style.top = '0px';
    topFixed.style.height = `${Math.max(0, bakedS3Top)}px`;

    const liveS3Span = Math.max(0, s4Top - s3Top);
    topExp.style.top = `${s3Top}px`;
    topExp.style.height = `${liveS3Span}px`;
    const scaleY = liveS3Span / Math.max(1, bakedS3MaxH);
    topExpInner.style.transform = `scaleY(${scaleY.toFixed(6)})`;

    if (bandEls.s01) {
      bandEls.s01.style.top = `${m.boxes[0].top}px`;
      bandEls.s01.style.height = `${m.boxes[0].h}px`;
    }
    if (bandEls.s02) {
      bandEls.s02.style.top = `${m.boxes[1].top}px`;
      bandEls.s02.style.height = `${m.boxes[1].h}px`;
    }
    if (bandEls.s03) {
      bandEls.s03.style.top = `${s3Top}px`;
      bandEls.s03.style.height = `${Math.max(m.boxes[2].h, liveS3Span)}px`;
    }

    const midH = Math.max(m.boxes[3].h, s5Top - s4Top);
    runwaySeg.style.top = `${s4Top}px`;
    runwaySeg.style.height = `${midH}px`;

    const bottomDocH = Math.max(0, m.docH - s5Top);
    bottomSeg.style.top = `${s5Top}px`;
    bottomSeg.style.height = `${bottomDocH}px`;

    if (bandEls.nightReactive) {
      bandEls.nightReactive.style.top = `${Math.max(0, bakedDuskReactiveWorldTop - bakedBottomStartWorldY)}px`;
      bandEls.nightReactive.style.height = `${Math.max(1, bakedWorldH - bakedDuskReactiveWorldTop)}px`;
    }
    if (bandEls.s05) {
      bandEls.s05.style.top = '0px';
      bandEls.s05.style.height = `${Math.max(m.boxes[4].h, s6Top - s5Top)}px`;
    }
    if (bandEls.s06) {
      bandEls.s06.style.top = `${Math.max(0, s6Top - s5Top)}px`;
      bandEls.s06.style.height = `${Math.max(m.boxes[5].h, s7Top - s6Top)}px`;
    }
    if (bandEls.s07) {
      bandEls.s07.style.top = `${Math.max(0, s7Top - s5Top)}px`;
      bandEls.s07.style.height = `${Math.max(m.boxes[6].h, m.docH - s7Top)}px`;
    }

    updateNightfallScroll();
  }

  function render(mInput) {
    const m = mInput || measureLiveAnchors();
    const sig = getBakeSig(m);
    if (sig === lastBakeSig) {
      applyAnchors(m);
      return;
    }
    lastBakeSig = sig;

    const s3Top = m.boxes[2].top;
    const s3MaxEnd = s3Top + m.s3MaxH;
    const bottomWorldStart = s3MaxEnd + m.stageH;
    const s5Top = m.s5Top;
    const s6WorldTop = bottomWorldStart + Math.max(1, m.boxes[5].top - s5Top);
    const s7WorldTop = bottomWorldStart + Math.max(2, m.boxes[6].top - s5Top);
    const worldH = Math.max(s7WorldTop + Math.max(1, m.boxes[6].h), bottomWorldStart + m.bottomH);
    const s7H = Math.max(1, worldH - s7WorldTop);

    bakedS3Top = s3Top;
    bakedS3MaxH = Math.max(1, m.s3MaxH);
    bakedBottomStartWorldY = bottomWorldStart;
    bakedWorldH = worldH;

    const liveWorldStops = [
      0,
      Math.max(1, m.boxes[1].top),
      Math.max(2, s3Top),
      Math.max(3, s3MaxEnd),
      bottomWorldStart,
      s6WorldTop,
      s7WorldTop,
      worldH
    ];

    const duskStart = Math.max(s6WorldTop, s7WorldTop - 920);
    const duskSpan = Math.max(160, s7WorldTop - duskStart);
    const stopRatio = (y) => Math.max(0, Math.min(1, y / worldH));
    bakedDuskReactiveWorldTop = Math.max(s6WorldTop, Math.round(s7WorldTop - 700));

    const baseStops = [
      [0, '#F2F3EB'],
      [stopRatio(duskStart), '#F2F3EB'],
      [stopRatio(duskStart + duskSpan * 0.45), '#ECEEE5'],
      [stopRatio(duskStart + duskSpan * 0.76), '#D4D8D2'],
      [stopRatio(s7WorldTop - 2), '#6B7A85'],
      [stopRatio(s7WorldTop + Math.min(s7H * 0.24, 216)), '#2E3C4D'],
      [stopRatio(s7WorldTop + Math.min(s7H * 0.48, 432)), '#253241'],
      [1, '#253241']
    ];

    const lightFadeStart = duskStart + duskSpan * 0.31;
    const lightFadeEnd = Math.max(lightFadeStart + 1, s7WorldTop + s7H * 0.04);
    const nightFadeStart = duskStart + duskSpan * 0.53;
    const nightFadeEnd = Math.max(nightFadeStart + 1, s7WorldTop + s7H * 0.07);

    const mapY = makeYMapper(liveWorldStops);
    const lightStrata = STRATA_SPECS.map((s) => prepareStratum(s, false, mapY, liveWorldStops));
    const nightStrata = NIGHT_STRATA_SPECS.map((s) => prepareStratum(s, true, mapY, liveWorldStops));
    const valleyCurves = buildValleyCurves(Math.ceil(s7WorldTop + 260));

    const state = {
      hostW: m.hostW,
      dpr: m.dpr,
      worldH,
      scaleX: m.hostW / VIEW_W,
      baseStops,
      lightFadeStart,
      lightFadeEnd,
      nightFadeStart,
      nightFadeEnd,
      valleyCurves,
      lightStrata,
      nightStrata
    };

    const maxSliceCssH = Math.min(2048, Math.floor(4096 / m.dpr));

    topFixed.innerHTML = '';
    topExpInner.innerHTML = '';
    topSeg.innerHTML = '';
    pinEl.innerHTML = '';
    bottomSeg.innerHTML = '';

    // Segment 1: Top (Slides 01..02 fixed + Slide 03 pre-baked expanded)
    if (s3Top > 0) {
      renderSegmentSlices(topFixed, 0, s3Top, maxSliceCssH, state);
    }
    topExpInner.style.height = `${bakedS3MaxH}px`;
    renderSegmentSlices(topExpInner, s3Top, s3MaxEnd, maxSliceCssH, state);

    bandEls.s01 = createBand('sec-01', m.boxes[0].top, m.boxes[0].h);
    bandEls.s02 = createBand('sec-02', m.boxes[1].top, m.boxes[1].h);
    bandEls.s03 = createBand('sec-03', s3Top, m.boxes[2].h);
    topSeg.append(topFixed, topExp, bandEls.s01, bandEls.s02, bandEls.s03);

    // Segment 2: Sticky-pinned Slide 04 backdrop stage
    renderSegmentSlices(pinEl, s3MaxEnd, bottomWorldStart, maxSliceCssH, state);
    pinEl.appendChild(createBand('sec-04-stage', null, null));

    // Segment 3: Bottom (Slides 05 -> 07)
    renderSegmentSlices(bottomSeg, bottomWorldStart, worldH, maxSliceCssH, state);

    bandEls.nightReactive = document.createElement('div');
    bandEls.nightReactive.className = 'nightfall-reactive';
    bandEls.nightReactive.setAttribute('aria-hidden', 'true');
    bandEls.s05 = createBand('sec-05', 0, m.boxes[4].h);
    bandEls.s06 = createBand('sec-06', m.boxes[5].top - s5Top, m.boxes[5].h);
    bandEls.s07 = createBand('sec-07', m.boxes[6].top - s5Top, m.boxes[6].h);
    bottomSeg.append(bandEls.nightReactive, bandEls.s05, bandEls.s06, bandEls.s07);

    applyAnchors(m);
  }

  function syncAnchors() {
    const m = measureLiveAnchors();
    if (getBakeSig(m) !== lastBakeSig) {
      render(m);
    } else {
      applyAnchors(m);
    }
  }

  function updateNightfallScroll() {
    const start = Math.max(0, cachedS6DocTop - 420);
    const end = Math.max(start + 1, cachedS7DocTop);
    const p = Math.max(0, Math.min(1, (window.scrollY + window.innerHeight * 0.45 - start) / (end - start)));
    host.style.setProperty('--night-shift', p.toFixed(3));
  }

  let anchorRaf = 0;
  function scheduleSyncAnchors() {
    if (anchorRaf) return;
    anchorRaf = requestAnimationFrame(() => {
      anchorRaf = 0;
      syncAnchors();
    });
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(syncAnchors);
    ro.observe(deckWrap);
    slides.forEach((s) => {
      if (s) ro.observe(s);
    });
  }

  window.addEventListener('resize', scheduleSyncAnchors, { passive: true });
  window.addEventListener('scroll', syncAnchors, { passive: true });
  deckWrap.addEventListener('transitionend', syncAnchors, { passive: true });
  window.addEventListener('load', syncAnchors, { passive: true });

  render();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncAnchors).catch(() => {});
  }

  return { sync: render, syncAnchors };
}
