/* ==========================================================================
   Adaptive Topographic Wallpaper (Whisper Site-Ready, 14 Deterministic Strata)
   Anchors seamlessly to live DOM section heights & #slide-07 nightfall onset.
   ========================================================================== */

const NS = 'http://www.w3.org/2000/svg';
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

function svgEl(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  if (attrs) {
    for (const k in attrs) node.setAttribute(k, attrs[k]);
  }
  if (parent) parent.appendChild(node);
  return node;
}

function catmullRomPath(pts, closed) {
  const n = pts.length;
  if (n < 2) return '';
  let d = `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  if (closed) d += ' Z';
  return d;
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

export function initCanvasBg() {
  const deckWrap = document.querySelector('.deck-wrap');
  if (!deckWrap) return { sync: () => {} };

  let host = document.getElementById('canvasBg');
  if (!host) {
    host = document.createElement('div');
    host.id = 'canvasBg';
    host.className = 'canvas-bg';
    host.setAttribute('aria-hidden', 'true');
    deckWrap.insertBefore(host, deckWrap.firstChild);
  }

  host.innerHTML = '';

  const svg = svgEl('svg', {
    id: 'canvasBgSvg',
    class: 'canvas-bg-svg',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true'
  }, host);

  const defs = svgEl('defs', { id: 'canvasBgDefs' }, svg);
  const nightfallGrad = svgEl('linearGradient', { id: 'nightfallGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  const waveFadeLight = svgEl('linearGradient', { id: 'waveFadeLight', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  const parchmentMask = svgEl('mask', { id: 'parchmentMask' }, defs);
  const parchmentMaskRect = svgEl('rect', { width: VIEW_W, height: 9818, fill: 'url(#waveFadeLight)' }, parchmentMask);

  const nightFadeMaskGrad = svgEl('linearGradient', { id: 'nightFadeMaskGrad', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
  const nightfallStrataMask = svgEl('mask', { id: 'nightfallStrataMask' }, defs);
  const nightMaskRect = svgEl('rect', { width: VIEW_W, height: 9818, fill: 'url(#nightFadeMaskGrad)' }, nightfallStrataMask);

  const baseRect = svgEl('rect', { width: VIEW_W, height: 9818, fill: 'url(#nightfallGrad)' }, svg);
  const valleyField = svgEl('g', { id: 'valleyField', mask: 'url(#parchmentMask)' }, svg);
  const lightLayer = svgEl('g', { id: 'lightStrata', class: 'strata-layer', mask: 'url(#parchmentMask)' }, svg);
  const nightLayer = svgEl('g', { id: 'nightStrata', mask: 'url(#nightfallStrataMask)' }, svg);

  const nightReactive = document.createElement('div');
  nightReactive.className = 'nightfall-reactive';
  nightReactive.setAttribute('aria-hidden', 'true');
  host.appendChild(nightReactive);

  const secBands = [];
  for (let i = 1; i <= 7; i++) {
    const band = document.createElement('div');
    band.className = `sec-band sec-0${i}`;
    band.setAttribute('aria-hidden', 'true');
    host.appendChild(band);
    secBands.push(band);
  }

  const slides = [];
  for (let i = 1; i <= 7; i++) {
    slides.push(document.getElementById(`slide-0${i}`));
  }

  let lastSig = '';
  let cachedS6Top = 8018;
  let cachedS7Top = 8918;
  let layoutRaf = 0;
  let scrollRaf = 0;

  function measureLiveLayout() {
    const docH = Math.max(
      1,
      Math.round(deckWrap.scrollHeight || document.documentElement.scrollHeight || 9818)
    );
    const liveStops = [0];
    const boxes = [];

    for (let i = 0; i < 7; i++) {
      const s = slides[i];
      const top = s ? Math.round(s.offsetTop) : Math.round((REF_STOPS[i] / 9818) * docH);
      const h = s ? Math.round(s.offsetHeight) : Math.round(((REF_STOPS[i + 1] - REF_STOPS[i]) / 9818) * docH);
      boxes.push({ top, h });
      if (i > 0) {
        liveStops.push(Math.max(liveStops[i - 1] + 1, top));
      }
    }

    const s7 = boxes[6];
    const bottomH = Math.max(liveStops[6] + 1, Math.max(docH, s7.top + s7.h));
    liveStops.push(bottomH);

    return { docH: bottomH, liveStops, boxes };
  }

  function updateGradientStops(docH, boxes) {
    const s6 = boxes[5];
    const s7 = boxes[6];
    const s6Top = s6.top;
    const s7Top = s7.top;
    const s7H = Math.max(1, s7.h);
    const duskStart = Math.max(s6Top, s7Top - 920);
    const duskSpan = Math.max(160, s7Top - duskStart);
    const pct = (y) => `${Math.max(0, Math.min(100, (y / docH) * 100)).toFixed(2)}%`;

    nightfallGrad.innerHTML = '';
    const nStops = [
      ['0%', '#F2F3EB'],
      [pct(duskStart), '#F2F3EB'],
      [pct(duskStart + duskSpan * 0.45), '#ECEEE5'],
      [pct(duskStart + duskSpan * 0.76), '#D4D8D2'],
      [pct(s7Top - 2), '#6B7A85'],
      [pct(s7Top + Math.min(s7H * 0.24, 216)), '#2E3C4D'],
      [pct(s7Top + Math.min(s7H * 0.48, 432)), '#253241'],
      ['100%', '#253241']
    ];
    for (const [offset, color] of nStops) {
      svgEl('stop', { offset, 'stop-color': color }, nightfallGrad);
    }

    waveFadeLight.innerHTML = '';
    svgEl('stop', { offset: '0%', 'stop-color': '#FFFFFF', 'stop-opacity': '1' }, waveFadeLight);
    svgEl('stop', { offset: pct(duskStart + duskSpan * 0.31), 'stop-color': '#FFFFFF', 'stop-opacity': '1' }, waveFadeLight);
    svgEl('stop', { offset: pct(s7Top + s7H * 0.04), 'stop-color': '#FFFFFF', 'stop-opacity': '0' }, waveFadeLight);

    nightFadeMaskGrad.innerHTML = '';
    svgEl('stop', { offset: pct(duskStart + duskSpan * 0.53), 'stop-color': '#FFFFFF', 'stop-opacity': '0' }, nightFadeMaskGrad);
    svgEl('stop', { offset: pct(s7Top + s7H * 0.07), 'stop-color': '#FFFFFF', 'stop-opacity': '1' }, nightFadeMaskGrad);
    svgEl('stop', { offset: '100%', 'stop-color': '#FFFFFF', 'stop-opacity': '1' }, nightFadeMaskGrad);
  }

  function clearDynamicDefs() {
    const keep = new Set(['nightfallGrad', 'waveFadeLight', 'parchmentMask', 'nightFadeMaskGrad', 'nightfallStrataMask']);
    Array.from(defs.children).forEach((child) => {
      if (!keep.has(child.id)) defs.removeChild(child);
    });
  }

  function renderStratum(rawSpec, targetGroup, isNight, mapY, liveStops) {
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
    let polyPts;
    if (spec.lobe) {
      polyPts = ridgePts.concat([[spec.x1, spec.y1], [spec.x0, spec.y0]]);
    } else {
      const backPts = buildStratumPoints(spec, spec.band, 28).reverse();
      polyPts = ridgePts.concat(backPts);
    }
    const polyD = catmullRomPath(polyPts, true);
    const ridgeD = catmullRomPath(ridgePts, false);

    const dx = spec.x1 - spec.x0;
    const dy = spec.y1 - spec.y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * spec.dir;
    const ny = (dx / len) * spec.dir;
    const mx = (spec.x0 + spec.x1) * 0.5;
    const my = (spec.y0 + spec.y1) * 0.5;
    const span = spec.lobe ? spec.lobe : spec.band * 0.92;
    const gradId = `grad_${spec.id}`;
    const clipId = `clip_${spec.id}`;

    const grad = svgEl('linearGradient', {
      id: gradId,
      gradientUnits: 'userSpaceOnUse',
      x1: mx.toFixed(1),
      y1: my.toFixed(1),
      x2: (mx + nx * span).toFixed(1),
      y2: (my + ny * span).toFixed(1)
    }, defs);
    svgEl('stop', { offset: '0%', 'stop-color': spec.stops[0], 'stop-opacity': '1' }, grad);
    svgEl('stop', { offset: '50%', 'stop-color': spec.stops[1], 'stop-opacity': spec.fadeTail ? '0.68' : '1' }, grad);
    svgEl('stop', { offset: '100%', 'stop-color': spec.stops[2], 'stop-opacity': spec.fadeTail ? '0' : '1' }, grad);

    const cp = svgEl('clipPath', { id: clipId }, defs);
    svgEl('path', { d: polyD }, cp);

    const g = svgEl('g', { 'data-stratum': spec.id }, targetGroup);
    svgEl('path', { d: polyD, fill: `url(#${gradId})` }, g);

    const clipG = svgEl('g', { 'clip-path': `url(#${clipId})` }, g);
    let linesA = '';
    let linesB = '';
    const totalDist = spec.lobe ? spec.lobe : spec.band;
    const count = Math.floor(totalDist / Math.max(4, spec.step));
    for (let k = 1; k < count; k++) {
      const dist = spec.lobe ? -(k * spec.step) : (k * spec.step);
      const lPts = buildStratumPoints(spec, dist, 28);
      const lD = catmullRomPath(lPts, false) + ' ';
      if (k % 2 === 1) linesA += lD;
      else linesB += lD;
    }

    if (isNight) {
      svgEl('path', { class: 'night-strata-line', stroke: spec.stroke, d: (linesA + linesB).trim() }, clipG);
      svgEl('path', { class: 'night-strata-line', stroke: spec.crestStroke, d: ridgeD }, g);
    } else {
      svgEl('path', { class: 'strata-line-a', stroke: spec.stroke, d: linesA.trim() }, clipG);
      svgEl('path', { class: 'strata-line-b', stroke: spec.stroke, d: linesB.trim() }, clipG);
      svgEl('path', { class: 'strata-crest-hi', d: ridgeD }, clipG);
      svgEl('path', { class: 'strata-crest', stroke: spec.stroke, d: ridgeD }, g);
    }
  }

  function render() {
    layoutRaf = 0;
    const { docH, liveStops, boxes } = measureLiveLayout();
    const sig = `${docH}|${boxes.map((b) => `${b.top},${b.h}`).join(';')}`;
    if (sig === lastSig) return;
    lastSig = sig;

    cachedS6Top = boxes[5].top;
    cachedS7Top = boxes[6].top;

    svg.setAttribute('viewBox', `0 0 ${VIEW_W} ${docH}`);
    baseRect.setAttribute('height', String(docH));
    parchmentMaskRect.setAttribute('height', String(docH));
    nightMaskRect.setAttribute('height', String(docH));

    updateGradientStops(docH, boxes);

    clearDynamicDefs();
    valleyField.innerHTML = '';
    lightLayer.innerHTML = '';
    nightLayer.innerHTML = '';

    const valleyMaxY = Math.ceil(cachedS7Top + 260);
    let valleyD = '';
    for (let yBase = -260; yBase <= valleyMaxY; yBase += 42) {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const x = -120 + 1680 * t;
        const y = yBase - 320 * t +
          Math.sin(t * Math.PI * 2.3 + yBase * 0.0022) * 34 +
          Math.cos(t * Math.PI * 4.6 + yBase * 0.0014) * 14;
        pts.push([x, y]);
      }
      valleyD += catmullRomPath(pts, false) + ' ';
    }
    svgEl('path', { class: 'valley-lines', d: valleyD.trim() }, valleyField);

    const mapY = makeYMapper(liveStops);
    STRATA_SPECS.forEach((spec) => renderStratum(spec, lightLayer, false, mapY, liveStops));
    NIGHT_STRATA_SPECS.forEach((spec) => renderStratum(spec, nightLayer, true, mapY, liveStops));

    for (let i = 0; i < 7; i++) {
      secBands[i].style.top = `${boxes[i].top}px`;
      secBands[i].style.height = `${boxes[i].h}px`;
    }

    const reactiveTop = Math.max(boxes[5].top, Math.round(cachedS7Top - 700));
    nightReactive.style.top = `${reactiveTop}px`;
    nightReactive.style.height = `${Math.max(1, docH - reactiveTop)}px`;

    updateNightfallScroll();
  }

  function updateNightfallScroll() {
    scrollRaf = 0;
    const start = Math.max(0, cachedS6Top - 420);
    const end = Math.max(start + 1, cachedS7Top);
    const p = Math.max(0, Math.min(1, (window.scrollY + window.innerHeight * 0.45 - start) / (end - start)));
    host.style.setProperty('--night-shift', p.toFixed(3));
  }

  function scheduleRender() {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(render);
  }

  function scheduleScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(updateNightfallScroll);
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(scheduleRender);
    ro.observe(deckWrap);
    slides.forEach((s) => {
      if (s) ro.observe(s);
    });
  }

  window.addEventListener('resize', scheduleRender, { passive: true });
  window.addEventListener('scroll', scheduleScroll, { passive: true });

  render();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRender).catch(() => {});
  }

  return { sync: render };
}
