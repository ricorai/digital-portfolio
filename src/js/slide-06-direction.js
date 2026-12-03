// Slide 06 - Direction: Unified 3D-Projected SVG Butterfly Engine
// Confined strictly to #slide-06 with IntersectionObserver RAF pausing.

const SVG_NS = 'http://www.w3.org/2000/svg';
const INK = '#253241';
const WING_PAPER = '#F2F3EB';
const DEG = Math.PI / 180;
const FOCAL = 680;

const ANATOMY = {
  landingLineY: 5,
  headSize: 0.96,
  antennaLength: 0.50,
  wingsSize: 1.06,
  legsLength: 16,
  bodySize: 1.00
};

const RIG_SCALE = 0.184;
const STROKE_SCALE = 0.29;
const PERCH_FEET_OFFSET = (ANATOMY.legsLength - ANATOMY.landingLineY) * RIG_SCALE;

const BASE_TILT = -16 * DEG;
const FX0 = Math.cos(BASE_TILT);
const FY0 = Math.sin(BASE_TILT);
const UX0 = FY0;
const UY0 = -FX0;

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function wrapAngle(rad) {
  while (rad > Math.PI) rad -= Math.PI * 2;
  while (rad < -Math.PI) rad += Math.PI * 2;
  return rad;
}

function lerpAngle(a, b, t) {
  return wrapAngle(a + wrapAngle(b - a) * t);
}

function sampleUVCubics(start, cubics, stepsPerSeg = 12) {
  const pts = [];
  let u0 = start[0];
  let v0 = start[1];
  pts.push({ u: u0, v: v0 });
  for (const [u1, v1, u2, v2, u3, v3] of cubics) {
    for (let i = 1; i <= stepsPerSeg; i++) {
      const t = i / stepsPerSeg;
      const mt = 1 - t;
      const mt2 = mt * mt;
      const t2 = t * t;
      pts.push({
        u: mt2 * mt * u0 + 3 * mt2 * t * u1 + 3 * mt * t2 * u2 + t2 * t * u3,
        v: mt2 * mt * v0 + 3 * mt2 * t * v1 + 3 * mt * t2 * v2 + t2 * t * v3
      });
    }
    u0 = u3;
    v0 = v3;
  }
  return pts;
}

function makeUVSpot(cu, cv, r, steps = 10) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({ u: cu + Math.cos(a) * r * 0.92, v: cv + Math.sin(a) * r * 1.12 });
  }
  return pts;
}

const WING_SHAPES = {
  foreFill: {
    pts: sampleUVCubics([4, 0], [
      [8, 30, 6, 74, -4, 102],
      [-9, 107, -18, 104, -25, 92],
      [-34, 76, -42, 50, -39, 26],
      [-37, 17, -22, 9, -2, 1]
    ], 14)
  },
  foreMarginBand: sampleUVCubics([1.5, 86], [
    [0.5, 94, -1.5, 99.5, -4, 102],
    [-9, 107, -18, 104, -25, 92],
    [-34, 76, -42, 50, -39, 26],
    [-38.2, 20, -37.2, 18, -36, 17],
    [-34, 18, -32.2, 19, -31, 20],
    [-32.5, 44, -27, 68, -19, 83],
    [-13, 91, -5, 91, 1.5, 86]
  ], 10),
  foreSpots: [
    makeUVSpot(-5.5, 97.0, 1.9),
    makeUVSpot(-13.5, 97.0, 1.8),
    makeUVSpot(-21.5, 90.0, 1.7),
    makeUVSpot(-27.5, 78.5, 1.6),
    makeUVSpot(-32.5, 64.0, 1.5),
    makeUVSpot(-35.5, 48.0, 1.45),
    makeUVSpot(-35.5, 32.5, 1.35),
    makeUVSpot(-33.8, 22.0, 1.2)
  ],
  foreVeins: [
    { pts: sampleUVCubics([2, 4], [[5, 28, 4, 46, 2, 56], [-4, 54, -8, 52, -11, 50], [-14, 41, -16, 35, -16, 31], [-12, 20, -7, 11, -2, 4]], 9), w: 1.55, op: 0.96 },
    { pts: sampleUVCubics([4, 12], [[6.5, 34, 6, 55, 3, 76]], 8), w: 1.05, op: 0.72 },
    { pts: sampleUVCubics([2, 56], [[0, 68, -1.5, 80, -3.5, 90]], 8), w: 1.35, op: 0.94 },
    { pts: sampleUVCubics([-2, 54], [[-6, 68, -10, 80, -14, 90]], 8), w: 1.35, op: 0.94 },
    { pts: sampleUVCubics([-6, 52], [[-13, 63, -19, 72, -24, 80]], 8), w: 1.30, op: 0.90 },
    { pts: sampleUVCubics([-10, 48], [[-19, 54, -26, 59, -32, 62]], 8), w: 1.30, op: 0.92 },
    { pts: sampleUVCubics([-13, 40], [[-22, 42, -29, 43, -35, 44]], 8), w: 1.25, op: 0.88 },
    { pts: sampleUVCubics([-15, 31], [[-22, 29, -29, 28, -34, 27]], 8), w: 1.20, op: 0.84 },
    { pts: sampleUVCubics([-4, 14], [[-14, 15, -23, 16, -32, 18]], 8), w: 1.15, op: 0.76 }
  ],
  hindFill: {
    pts: sampleUVCubics([-2, 0], [
      [-14, 24, -26, 40, -38, 48],
      [-48, 57, -56, 57, -61, 52],
      [-68, 52, -73, 46, -73, 39],
      [-79, 34, -79, 25, -74, 20],
      [-74, 12, -67, 7, -58, 6],
      [-40, 3, -20, 0.5, -2, 0]
    ], 12)
  },
  hindMarginBand: sampleUVCubics([-38, 48], [
    [-48, 57, -56, 57, -61, 52],
    [-68, 52, -73, 46, -73, 39],
    [-79, 34, -79, 25, -74, 20],
    [-74, 12, -67, 7, -58, 6],
    [-55, 5.5, -52, 5.2, -50, 5],
    [-51.5, 7.5, -52.5, 9, -53, 10.5],
    [-64, 13, -67, 20, -67, 23],
    [-71, 27, -70, 34, -66, 38],
    [-65, 44, -60, 48, -56, 47],
    [-51, 51, -44, 50, -38, 48]
  ], 9),
  hindSpots: [
    makeUVSpot(-51.5, 52.5, 1.5),
    makeUVSpot(-66.5, 45.5, 1.55),
    makeUVSpot(-73.5, 29.0, 1.55),
    makeUVSpot(-66.5, 12.5, 1.45)
  ],
  hindVeins: [
    { pts: sampleUVCubics([-6, 4], [[-13, 14, -20, 21, -26, 24], [-31, 25, -34, 24, -37, 21], [-37, 17, -34, 14, -28, 10], [-20, 6, -12, 4, -6, 4]], 8), w: 1.45, op: 0.94 },
    { pts: sampleUVCubics([-26, 24], [[-35, 34, -42, 42, -48, 49]], 8), w: 1.30, op: 0.92 },
    { pts: sampleUVCubics([-33, 24], [[-44, 34, -54, 41, -61, 46]], 8), w: 1.30, op: 0.92 },
    { pts: sampleUVCubics([-37, 21], [[-49, 27, -60, 31, -69, 34]], 8), w: 1.25, op: 0.90 },
    { pts: sampleUVCubics([-35, 15], [[-47, 17, -58, 19, -68, 20]], 8), w: 1.20, op: 0.86 },
    { pts: sampleUVCubics([-27, 10], [[-39, 10, -49, 10, -58, 9.5]], 8), w: 1.15, op: 0.80 },
    { pts: sampleUVCubics([-15, 4], [[-27, 4, -37, 4.5, -49, 5.5]], 8), w: 1.05, op: 0.72 }
  ]
};

function toLocalXZ(dx, dy) {
  return {
    x: dx * FX0 + dy * FY0,
    z: dx * UX0 + dy * UY0
  };
}

function ptsToPath(pts, closed = false) {
  let d = `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L${pts[i].x.toFixed(2)},${pts[i].y.toFixed(2)}`;
  }
  if (closed) d += ' Z';
  return d;
}

export function initDirectionSection({ reduced } = {}) {
  const section = document.getElementById('slide-06');
  const wrap = document.getElementById('butterflyWrap');
  const butterflyRoot = document.getElementById('butterflyRoot');

  if (!section || !wrap || !butterflyRoot) {
    return null;
  }

  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedQuery.matches;

  const bs = ANATOMY.bodySize;
  const hs = ANATOMY.headSize;
  const al = ANATOMY.antennaLength;
  const ws = ANATOMY.wingsSize;
  const ll = ANATOMY.legsLength;

  const LEG_SPECS = [
    { along: -6.5 * bs, kneeDx: -10.0, kneeFrac: 0.44, ankleDx: -13.5, footDx: -8.5 },
    { along: 0.5 * bs, kneeDx: -3.5, kneeFrac: 0.48, ankleDx: 1.5, footDx: 6.5 },
    { along: 7.5 * bs, kneeDx: 7.5, kneeFrac: 0.43, ankleDx: 12.0, footDx: 17.0 }
  ].map((spec) => {
    const sx = FX0 * spec.along - UX0 * (4.2 * bs);
    const sy = FY0 * spec.along - UY0 * (4.2 * bs);
    const kneeY = sy + (ll - sy) * spec.kneeFrac;

    const extHip = { x: spec.along, z: -4.2 * bs };
    const extKnee = toLocalXZ(sx + spec.kneeDx, kneeY);
    const extAnkle = toLocalXZ(sx + spec.ankleDx, ll);
    const extFoot = toLocalXZ(sx + spec.footDx, ll);

    const tuckHip = { x: spec.along, z: -4.0 * bs };
    const tuckKnee = { x: spec.along - 3.5, z: -5.4 };
    const tuckAnkle = { x: spec.along - 7.5, z: -4.6 };
    const tuckFoot = { x: spec.along - 11.0, z: -3.8 };

    return { ext: [extHip, extKnee, extAnkle, extFoot], tuck: [tuckHip, tuckKnee, tuckAnkle, tuckFoot] };
  });

  function createWingGroup() {
    const g = el('g');
    const hindPaper = el('path', { fill: WING_PAPER, stroke: 'none' });
    const hindMarginBand = el('path', { fill: INK, stroke: 'none' });
    const hindSpots = WING_SHAPES.hindSpots.map(() =>
      el('path', { fill: WING_PAPER, stroke: 'none' })
    );
    const hindVeins = WING_SHAPES.hindVeins.map((v) =>
      el('path', { stroke: INK, fill: 'none', opacity: v.op })
    );
    const hindOutline = el('path', { stroke: INK, fill: 'none' });

    const forePaper = el('path', { fill: WING_PAPER, stroke: 'none' });
    const foreMarginBand = el('path', { fill: INK, stroke: 'none' });
    const foreSpots = WING_SHAPES.foreSpots.map(() =>
      el('path', { fill: WING_PAPER, stroke: 'none' })
    );
    const foreVeins = WING_SHAPES.foreVeins.map((v) =>
      el('path', { stroke: INK, fill: 'none', opacity: v.op })
    );
    const foreOutline = el('path', { stroke: INK, fill: 'none' });

    [
      hindPaper, hindMarginBand, ...hindSpots, ...hindVeins, hindOutline,
      forePaper, foreMarginBand, ...foreSpots, ...foreVeins, foreOutline
    ].forEach((n) => g.appendChild(n));

    return {
      g,
      hindPaper, hindMarginBand, hindSpots, hindVeins, hindOutline,
      forePaper, foreMarginBand, foreSpots, foreVeins, foreOutline
    };
  }

  function createLegGroup() {
    const g = el('g', { fill: 'none', stroke: INK });
    const paths = LEG_SPECS.map(() => el('path'));
    paths.forEach((p) => g.appendChild(p));
    return { g, paths };
  }

  function createAntennaGroup() {
    const g = el('g', { stroke: INK, fill: 'none' });
    const stem = el('path');
    const club = el('circle', { fill: INK, stroke: 'none' });
    g.appendChild(stem);
    g.appendChild(club);
    return { g, stem, club };
  }

  const bodyGroup = el('g');
  const abdomenPath = el('path', { fill: INK, stroke: INK });
  const thoraxPath = el('path', { fill: INK, stroke: 'none' });
  const thoraxTickA = el('path', { stroke: WING_PAPER, 'stroke-width': (1.15 * bs * STROKE_SCALE).toFixed(2), opacity: '0.68', fill: 'none' });
  const thoraxTickB = el('path', { stroke: WING_PAPER, 'stroke-width': (1.15 * bs * STROKE_SCALE).toFixed(2), opacity: '0.68', fill: 'none' });
  const headCircle = el('circle', { fill: INK, stroke: 'none' });
  const proboscisPath = el('path', { fill: 'none', stroke: INK });
  [abdomenPath, thoraxPath, thoraxTickA, thoraxTickB, headCircle, proboscisPath].forEach((n) => bodyGroup.appendChild(n));

  const wingLeft = createWingGroup();
  const wingRight = createWingGroup();
  const legsLeft = createLegGroup();
  const legsRight = createLegGroup();
  const antLeft = createAntennaGroup();
  const antRight = createAntennaGroup();

  const ABD_STATIONS = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = lerp(-10.5 * bs, -55.0 * bs, t);
    const arch = Math.sin(t * Math.PI);
    const r = (3.1 * (1 - t) + 1.85 * arch + 0.5 * t) * bs;
    ABD_STATIONS.push({ x, y: 0, z: 0, r });
  }

  const THORAX_STATIONS = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const angle = t * Math.PI;
    const x = -Math.cos(angle) * (14.4 * bs);
    const profile = Math.sin(angle);
    THORAX_STATIONS.push({
      x,
      y: 0,
      z: 0,
      ry: 5.3 * bs * profile,
      rz: 6.0 * bs * profile
    });
  }

  function makeTransform(pose) {
    const cr = Math.cos(pose.rollRad);
    const sr = Math.sin(pose.rollRad);
    const cp = Math.cos(pose.pitchRad);
    const sp = Math.sin(pose.pitchRad);
    const cy = Math.cos(pose.yawRad);
    const sy = Math.sin(pose.yawRad);

    return function project(lx, ly, lz) {
      const y1 = ly * cr - lz * sr;
      const z1 = ly * sr + lz * cr;
      const x1 = lx;

      const x2 = x1 * cp - z1 * sp;
      const y2 = y1;
      const z2 = x1 * sp + z1 * cp;

      const wx = x2 * cy - y2 * sy;
      const wy = x2 * sy + y2 * cy;
      const wz = z2;

      const scale = FOCAL / (FOCAL - wy);
      return {
        x: pose.posX + wx * scale * RIG_SCALE,
        y: pose.posY - wz * scale * RIG_SCALE,
        zCam: wy,
        scale,
        wx,
        wy,
        wz
      };
    };
  }

  function renderTubeSilhouette(stations, project, anisotropic = false) {
    const projected = stations.map((s) => ({ s, p: project(s.x, s.y, s.z) }));
    const left = [];
    const right = [];
    let zSum = 0;

    for (let i = 0; i < projected.length; i++) {
      const prev = projected[Math.max(0, i - 1)].p;
      const next = projected[Math.min(projected.length - 1, i + 1)].p;
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;

      const cur = projected[i];
      zSum += cur.p.zCam;
      const r = anisotropic ? Math.max(cur.s.ry, cur.s.rz) : cur.s.r;
      const rScaled = r * cur.p.scale * RIG_SCALE;
      left.push({ x: cur.p.x + nx * rScaled, y: cur.p.y + ny * rScaled });
      right.push({ x: cur.p.x - nx * rScaled, y: cur.p.y - ny * rScaled });
    }

    const ring = left.concat(right.reverse());
    return { d: ptsToPath(ring, true), zCam: zSum / projected.length };
  }

  function projectWing(wingObj, side, thetaRad, project, bodyZ) {
    const cosT = Math.cos(thetaRad);
    const sinT = Math.sin(thetaRad);
    const hingeZ = 3.6 * bs;
    const hingeY = side * 0.85;

    const openFactor = 1.0 - smoothstep(46 * DEG, 84 * DEG, thetaRad);
    const forePro = 15 * DEG * openFactor;
    const hindPro = 7 * DEG * openFactor;
    const cosFP = Math.cos(forePro);
    const sinFP = Math.sin(forePro);
    const cosHP = Math.cos(hindPro);
    const sinHP = Math.sin(hindPro);

    let zAccum = 0;
    let zCount = 0;

    const mapUV = (uvList, cosP, sinP) => uvList.map((pt) => {
      const u = pt.u * cosP + pt.v * sinP;
      const v = -pt.u * sinP + pt.v * cosP;
      const lx = u * ws;
      const ly = hingeY + side * (v * ws * cosT);
      const lz = hingeZ + v * ws * sinT;
      const p = project(lx, ly, lz);
      zAccum += p.zCam;
      zCount++;
      return p;
    });

    const hindFillPts = mapUV(WING_SHAPES.hindFill.pts, cosHP, sinHP);
    const foreFillPts = mapUV(WING_SHAPES.foreFill.pts, cosFP, sinFP);

    const hindFillD = ptsToPath(hindFillPts, true);
    const foreFillD = ptsToPath(foreFillPts, true);

    const zAvg = zAccum / Math.max(1, zCount);
    const nearFactor = smoothstep(-6, 6, zAvg - bodyZ);

    wingObj.g.setAttribute('opacity', '1');

    wingObj.hindPaper.setAttribute('d', hindFillD);
    wingObj.hindPaper.setAttribute('fill', WING_PAPER);
    wingObj.hindMarginBand.setAttribute('d', ptsToPath(mapUV(WING_SHAPES.hindMarginBand, cosHP, sinHP), true));
    WING_SHAPES.hindSpots.forEach((spotPts, idx) => {
      wingObj.hindSpots[idx].setAttribute('d', ptsToPath(mapUV(spotPts, cosHP, sinHP), true));
    });
    WING_SHAPES.hindVeins.forEach((v, idx) => {
      const node = wingObj.hindVeins[idx];
      node.setAttribute('d', ptsToPath(mapUV(v.pts, cosHP, sinHP), false));
      node.setAttribute('stroke-width', (v.w * STROKE_SCALE).toFixed(2));
      const fade = idx > 0 ? lerp(0.58, 1.0, nearFactor) : 1.0;
      node.setAttribute('opacity', (v.op * fade).toFixed(2));
    });
    wingObj.hindOutline.setAttribute('d', hindFillD);
    wingObj.hindOutline.setAttribute('stroke-width', (lerp(1.9, 2.25, nearFactor) * STROKE_SCALE).toFixed(2));

    wingObj.forePaper.setAttribute('d', foreFillD);
    wingObj.forePaper.setAttribute('fill', WING_PAPER);
    wingObj.foreMarginBand.setAttribute('d', ptsToPath(mapUV(WING_SHAPES.foreMarginBand, cosFP, sinFP), true));
    WING_SHAPES.foreSpots.forEach((spotPts, idx) => {
      wingObj.foreSpots[idx].setAttribute('d', ptsToPath(mapUV(spotPts, cosFP, sinFP), true));
    });
    WING_SHAPES.foreVeins.forEach((v, idx) => {
      const node = wingObj.foreVeins[idx];
      node.setAttribute('d', ptsToPath(mapUV(v.pts, cosFP, sinFP), false));
      node.setAttribute('stroke-width', (v.w * STROKE_SCALE).toFixed(2));
      const fade = idx > 1 ? lerp(0.58, 1.0, nearFactor) : 1.0;
      node.setAttribute('opacity', (v.op * fade).toFixed(2));
    });
    wingObj.foreOutline.setAttribute('d', foreFillD);
    wingObj.foreOutline.setAttribute('stroke-width', (lerp(2.0, 2.4, nearFactor) * STROKE_SCALE).toFixed(2));

    return zAvg;
  }

  function projectLegs(legObj, side, tuck, project, bodyZ) {
    let zSum = 0;
    let cnt = 0;

    LEG_SPECS.forEach((spec, idx) => {
      const pts = [];
      for (let j = 0; j < 4; j++) {
        const e = spec.ext[j];
        const t = spec.tuck[j];
        const lx = lerp(e.x, t.x, tuck);
        const lz = lerp(e.z, t.z, tuck);
        const ly = side * (j === 0 ? 1.8 : lerp(3.2, 2.2, tuck));
        const p = project(lx, ly, lz);
        pts.push(p);
        zSum += p.zCam;
        cnt++;
      }
      legObj.paths[idx].setAttribute('d', ptsToPath(pts, false));
    });

    const zAvg = zSum / cnt;
    const nearFactor = smoothstep(-2.5, 2.5, zAvg - bodyZ);
    legObj.g.setAttribute('stroke-opacity', lerp(0.38, 1.0, nearFactor).toFixed(3));
    legObj.g.setAttribute('stroke-width', (lerp(1.75, 2.2, nearFactor) * STROKE_SCALE).toFixed(2));
    return zAvg;
  }

  function projectAntenna(antObj, side, project, headCx, headR, bodyZ) {
    const reach = 46 * al;
    const baseX = headCx + headR * 0.62;
    const baseY = side * 1.4;
    const baseZ = headR * 0.45;

    const curvePts = [];
    const steps = 10;
    let zSum = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lx = baseX + reach * (0.86 * t - 0.08 * t * t);
      const ly = baseY + side * (reach * 0.28 * Math.pow(t, 1.25));
      const lz = baseZ + reach * (0.48 * t + 0.14 * Math.sin(t * Math.PI * 0.7));
      const p = project(lx, ly, lz);
      curvePts.push(p);
      zSum += p.zCam;
    }

    const tip = curvePts[curvePts.length - 1];
    const zAvg = zSum / curvePts.length;
    const nearFactor = smoothstep(-2.0, 2.0, zAvg - bodyZ);

    antObj.stem.setAttribute('d', ptsToPath(curvePts, false));
    antObj.g.setAttribute('stroke-opacity', lerp(0.46, 1.0, nearFactor).toFixed(3));
    antObj.g.setAttribute('stroke-width', (lerp(1.85, 2.15, nearFactor) * STROKE_SCALE).toFixed(2));

    antObj.club.setAttribute('cx', tip.x.toFixed(2));
    antObj.club.setAttribute('cy', tip.y.toFixed(2));
    antObj.club.setAttribute('r', (lerp(1.75, 2.1, nearFactor) * tip.scale * RIG_SCALE * 1.15).toFixed(2));
    antObj.club.setAttribute('fill-opacity', lerp(0.46, 1.0, nearFactor).toFixed(3));

    return zAvg;
  }

  function renderPose(pose) {
    const project = makeTransform(pose);
    const bodyCenter = project(0, 0, 0);
    const bodyZ = bodyCenter.zCam;

    const abd = renderTubeSilhouette(ABD_STATIONS, project, false);
    abdomenPath.setAttribute('d', abd.d);
    abdomenPath.setAttribute('stroke-width', (1.5 * bs * bodyCenter.scale * STROKE_SCALE).toFixed(2));

    const thx = renderTubeSilhouette(THORAX_STATIONS, project, true);
    thoraxPath.setAttribute('d', thx.d);

    const camSide = Math.cos(pose.yawRad) >= 0 ? 1 : -1;
    [-3.5, 4.5].forEach((offset, idx) => {
      const tickPts = [];
      for (let i = -3; i <= 3; i++) {
        const a = (i / 3) * (Math.PI * 0.36);
        tickPts.push(project(offset * bs, camSide * 5.2 * bs * Math.sin(a), 5.6 * bs * Math.cos(a)));
      }
      const node = idx === 0 ? thoraxTickA : thoraxTickB;
      node.setAttribute('d', ptsToPath(tickPts, false));
    });

    const headR = 5.4 * hs;
    const headCx = 13.8 * bs + headR * 0.72;
    const headP = project(headCx, 0, 0);
    headCircle.setAttribute('cx', headP.x.toFixed(2));
    headCircle.setAttribute('cy', headP.y.toFixed(2));
    headCircle.setAttribute('r', (headR * headP.scale * RIG_SCALE).toFixed(2));

    const pStartX = headCx + headR * 0.55;
    const pStartZ = -headR * 0.55;
    const probPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const lx = pStartX + (4.5 * Math.sin(t * Math.PI) - 2.0 * t) * hs;
      const lz = pStartZ - (6.8 * Math.sin(t * Math.PI * 0.72)) * hs;
      probPts.push(project(lx, 0, lz));
    }
    proboscisPath.setAttribute('d', ptsToPath(probPts, false));
    proboscisPath.setAttribute('stroke-width', (1.35 * Math.min(1.25, hs) * headP.scale * STROKE_SCALE).toFixed(2));

    const zWingL = projectWing(wingLeft, -1, pose.thetaL, project, bodyZ);
    const zWingR = projectWing(wingRight, +1, pose.thetaR, project, bodyZ);
    const zLegL = projectLegs(legsLeft, -1, pose.tuck, project, bodyZ);
    const zLegR = projectLegs(legsRight, +1, pose.tuck, project, bodyZ);
    const zAntL = projectAntenna(antLeft, -1, project, headCx, headR, bodyZ);
    const zAntR = projectAntenna(antRight, +1, project, headCx, headR, bodyZ);

    const layers = [
      { node: legsLeft.g, z: zLegL - 1.5 },
      { node: legsRight.g, z: zLegR - 1.5 },
      { node: antLeft.g, z: zAntL },
      { node: antRight.g, z: zAntR },
      { node: wingLeft.g, z: zWingL },
      { node: wingRight.g, z: zWingR },
      { node: bodyGroup, z: bodyZ }
    ];
    layers.sort((a, b) => a.z - b.z);
    for (const item of layers) {
      butterflyRoot.appendChild(item.node);
    }
  }

  function measureLetterTop(elNode, sRect, bounds) {
    const range = document.createRange();
    range.selectNodeContents(elNode);
    const r = range.getBoundingClientRect();
    const capRatio = parseFloat(elNode.dataset.cap || '0.18');
    return {
      x: clamp(r.left - sRect.left + r.width * 0.5, bounds.minX, bounds.maxX),
      y: clamp(r.top - sRect.top + r.height * capRatio, bounds.minY, bounds.maxY)
    };
  }

  function getSectionMetrics() {
    const sRect = section.getBoundingClientRect();
    const bounds = {
      w: sRect.width,
      h: sRect.height,
      minX: 38,
      maxX: Math.max(120, sRect.width - 70),
      minY: 88,
      maxY: Math.max(180, sRect.height - 38)
    };

    const landmarks = [];
    const letters = section.querySelectorAll('.perch-letter[data-perch]');
    letters.forEach((elNode) => {
      const id = elNode.dataset.perch;
      const restHeading = parseFloat(elNode.dataset.heading || '-0.28');
      const pt = measureLetterTop(elNode, sRect, bounds);
      landmarks.push({
        id,
        el: elNode,
        x: pt.x,
        y: pt.y,
        restHeading
      });
    });

    return { bounds, landmarks };
  }

  let metrics = getSectionMetrics();

  const pointer = {
    x: -9999,
    y: -9999,
    inside: false,
    speed: 0,
    stillTime: 0,
    lastMoveTs: performance.now(),
    hoveredPerchId: null,
    hoverRestTime: 0,
    hoverCooldown: 0
  };

  section.addEventListener('pointermove', (e) => {
    const sRect = section.getBoundingClientRect();
    const nx = e.clientX - sRect.left;
    const ny = e.clientY - sRect.top;
    const now = performance.now();
    const dt = Math.max(0.016, (now - pointer.lastMoveTs) / 1000);
    if (pointer.inside) {
      const dist = Math.hypot(nx - pointer.x, ny - pointer.y);
      pointer.speed = dist / dt;
      if (dist > 3) {
        pointer.stillTime = 0;
        if (dist > 14) pointer.hoverRestTime = 0;
      }
    }
    const trigger = e.target && e.target.closest ? e.target.closest('[data-perch-trigger]') : null;
    const nextId = trigger ? trigger.dataset.perchTrigger : null;
    if (nextId !== pointer.hoveredPerchId) {
      pointer.hoveredPerchId = nextId;
      pointer.hoverRestTime = 0;
    }
    pointer.x = nx;
    pointer.y = ny;
    pointer.inside = true;
    pointer.lastMoveTs = now;
  }, { passive: true });

  section.addEventListener('pointerleave', () => {
    pointer.inside = false;
    pointer.speed = 0;
    pointer.stillTime = 0;
    pointer.hoveredPerchId = null;
    pointer.hoverRestTime = 0;
  });

  const startX = clamp(metrics.bounds.w * 0.44, metrics.bounds.minX + 40, metrics.bounds.maxX - 40);
  const startY = clamp(metrics.bounds.h * 0.27, metrics.bounds.minY + 20, metrics.bounds.maxY - 60);

  const bf = {
    x: startX,
    y: startY,
    vx: 54,
    vy: 16,
    heading: Math.atan2(16, 54),
    prevHeading: Math.atan2(16, 54),
    turnOmega: 0,
    facing: 1,
    state: 'cruise',
    stateTimer: 1.05,
    wanderTheta: 0.4,
    noiseClock: Math.random() * 100,
    flapPhase: 0,
    flapRate: 7.0,
    yawRad: 24 * DEG,
    rollRad: -44 * DEG,
    pitchRad: 18 * DEG,
    thetaL: 18 * DEG,
    thetaR: 18 * DEG,
    tuck: 1,
    approachStartDist: 140,
    perchElapsed: 0,
    perchDuration: 3.6,
    sunBreathWindows: [],
    sunBreathAmt: 0,
    liftoffTimer: 0,
    liftoffDuration: 0.48,
    liftoffAngle: -0.45,
    burstTimer: 0,
    curiousTimer: 0,
    curiousCooldown: 0,
    shyCooldown: 0,
    perchTarget: null,
    invitedPerch: false,
    lastLandmarkId: null
  };

  function pickNextLandmark() {
    const list = metrics.landmarks;
    if (!list.length) return null;
    const candidates = list.length > 1
      ? list.filter((lm) => lm.id !== bf.lastLandmarkId)
      : list;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function enterCruise(fromLiftoff = false) {
    bf.state = 'cruise';
    bf.perchTarget = null;
    bf.invitedPerch = false;
    bf.sunBreathAmt = 0;
    bf.stateTimer = 2.6 + Math.random() * 2.8;
    if (fromLiftoff) {
      bf.burstTimer = 0.42;
    }
  }

  function enterGlide() {
    bf.state = 'glide';
    bf.invitedPerch = false;
    bf.stateTimer = 0.6 + Math.random() * 0.8;
  }

  function enterApproach(explicitTarget = null, invited = false) {
    const target = explicitTarget || pickNextLandmark();
    if (!target) {
      enterCruise(false);
      return;
    }
    const sRect = section.getBoundingClientRect();
    const pt = measureLetterTop(target.el, sRect, metrics.bounds);
    target.x = pt.x;
    target.y = pt.y;
    bf.state = 'approach';
    bf.perchTarget = target;
    bf.invitedPerch = invited;
    bf.lastLandmarkId = target.id;
    bf.facing = (target.x - bf.x) >= 0 ? 1 : -1;
    bf.approachStartDist = Math.max(95, Math.min(180, Math.hypot(target.x - bf.x, (target.y - PERCH_FEET_OFFSET) - bf.y)));
    bf.sunBreathAmt = 0;
  }

  function enterPerch() {
    bf.state = 'perch';
    bf.vx = 0;
    bf.vy = 0;
    bf.tuck = 0;
    bf.perchElapsed = 0;
    bf.perchDuration = bf.invitedPerch ? 4.2 : 2.8 + Math.random() * 2.4;
    bf.sunBreathAmt = 0;

    const windows = [];
    const firstStart = 0.68 + Math.random() * 0.42;
    const firstDur = 1.35 + Math.random() * 0.25;
    if (firstStart + firstDur < bf.perchDuration - 0.35) {
      windows.push([firstStart, firstDur]);
      const secondStart = firstStart + firstDur + 0.42 + Math.random() * 0.42;
      const secondDur = 1.25 + Math.random() * 0.25;
      if (secondStart + secondDur < bf.perchDuration - 0.3) {
        windows.push([secondStart, secondDur]);
      }
    }
    bf.sunBreathWindows = windows;
  }

  function enterLiftoff(escapeAngle = null) {
    bf.state = 'liftoff';
    bf.liftoffTimer = 0;
    bf.liftoffDuration = escapeAngle !== null ? 0.36 : 0.48;
    bf.sunBreathAmt = 0;
    const baseLaunch = bf.facing === 1
      ? (-0.48 - Math.random() * 0.35)
      : (-Math.PI + 0.48 + Math.random() * 0.35);
    bf.liftoffAngle = escapeAngle !== null ? escapeAngle : baseLaunch;
    bf.heading = bf.liftoffAngle;
    bf.prevHeading = bf.heading;
    bf.flapPhase = 0;
  }

  function renderButterfly() {
    renderPose({
      posX: bf.x,
      posY: bf.y,
      yawRad: bf.yawRad,
      rollRad: bf.rollRad,
      pitchRad: bf.pitchRad,
      thetaL: bf.thetaL,
      thetaR: bf.thetaR,
      tuck: bf.tuck
    });

    wrap.dataset.bfState = bf.state;
    wrap.dataset.bfX = bf.x.toFixed(1);
    wrap.dataset.bfY = bf.y.toFixed(1);
    wrap.dataset.bfFacing = String(bf.facing);
    wrap.dataset.bfYaw = (bf.yawRad / DEG).toFixed(1);
    wrap.dataset.bfRoll = (bf.rollRad / DEG).toFixed(1);
    wrap.dataset.bfPitch = (bf.pitchRad / DEG).toFixed(1);
    wrap.dataset.bfThetaL = (bf.thetaL / DEG).toFixed(1);
    wrap.dataset.bfThetaR = (bf.thetaR / DEG).toFixed(1);
    wrap.dataset.bfTuck = bf.tuck.toFixed(2);
    wrap.dataset.bfSunBreath = bf.sunBreathAmt.toFixed(2);
    if (bf.perchTarget) {
      wrap.dataset.bfLandmark = bf.perchTarget.id;
    } else {
      delete wrap.dataset.bfLandmark;
    }
  }

  function applyCalmReducedPose() {
    metrics = getSectionMetrics();
    const calmSpot = metrics.landmarks.find((l) => l.id === 'q-it') || metrics.landmarks[0];
    if (calmSpot) {
      bf.perchTarget = calmSpot;
      bf.x = calmSpot.x;
      bf.y = calmSpot.y - PERCH_FEET_OFFSET;
      bf.facing = calmSpot.restHeading >= -1.57 && calmSpot.restHeading <= 1.57 ? 1 : -1;
    }
    bf.state = 'perch';
    bf.yawRad = bf.facing === 1 ? 0 : Math.PI;
    bf.rollRad = 0;
    bf.pitchRad = 16 * DEG;
    bf.thetaL = 85.6 * DEG;
    bf.thetaR = 86.4 * DEG;
    bf.tuck = 0;
    bf.sunBreathAmt = 0;
    renderButterfly();
  }

  let isInView = false;
  let rafId = null;
  let lastTs = performance.now();

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startLoop() {
    if (prefersReducedMotion) {
      stopLoop();
      applyCalmReducedPose();
      return;
    }
    if (!isInView || document.hidden || rafId !== null) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = null;
    if (!isInView || document.hidden) return;
    if (prefersReducedMotion) {
      applyCalmReducedPose();
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (pointer.inside) {
      if (now - pointer.lastMoveTs > 120) {
        pointer.speed *= 0.85;
        pointer.stillTime += dt;
      }
      if (pointer.hoveredPerchId && pointer.speed < 20) {
        pointer.hoverRestTime += dt;
      }
    }
    pointer.hoverCooldown = Math.max(0, pointer.hoverCooldown - dt);
    bf.burstTimer = Math.max(0, bf.burstTimer - dt);
    bf.shyCooldown = Math.max(0, bf.shyCooldown - dt);
    bf.curiousCooldown = Math.max(0, bf.curiousCooldown - dt);
    bf.noiseClock += dt;

    if (
      pointer.inside &&
      pointer.hoveredPerchId &&
      pointer.hoverRestTime > 0.8 &&
      pointer.hoverCooldown <= 0 &&
      ((bf.state !== 'perch' && bf.state !== 'approach') || !bf.perchTarget || bf.perchTarget.id !== pointer.hoveredPerchId)
    ) {
      const invitedTarget = metrics.landmarks.find((l) => l.id === pointer.hoveredPerchId);
      if (invitedTarget) {
        enterApproach(invitedTarget, true);
        pointer.hoverCooldown = 1.6;
      }
    }

    if (pointer.inside) {
      const dxP = bf.x - pointer.x;
      const dyP = bf.y - pointer.y;
      const distP = Math.hypot(dxP, dyP);

      const isShyTrigger = bf.invitedPerch
        ? (distP < 95 && pointer.speed > 32)
        : (distP < 100 && (pointer.speed > 26 || distP < 62));

      if (isShyTrigger && bf.shyCooldown <= 0) {
        const escapeAngle = Math.atan2(dyP, dxP) + (Math.random() - 0.5) * 0.45;
        if (bf.state === 'perch') {
          enterLiftoff(escapeAngle);
        } else {
          if (bf.state === 'approach') {
            enterCruise(false);
          }
          bf.vx = lerp(bf.vx, Math.cos(escapeAngle) * 128, 0.72);
          bf.vy = lerp(bf.vy, Math.sin(escapeAngle) * 128, 0.72);
          bf.burstTimer = 0.65;
        }
        bf.shyCooldown = 0.75;
        bf.curiousTimer = 0;
      } else if (
        bf.state !== 'perch' &&
        bf.state !== 'approach' &&
        bf.state !== 'liftoff' &&
        pointer.stillTime > 1.3 &&
        distP > 95 &&
        distP < 270 &&
        bf.curiousCooldown <= 0 &&
        bf.curiousTimer <= 0
      ) {
        bf.curiousTimer = 1.9;
        bf.curiousCooldown = 6.5;
      }
    }

    const b = metrics.bounds;
    bf.prevHeading = bf.heading;

    if (bf.state === 'cruise') {
      const n1 = Math.sin(bf.noiseClock * 0.67 + 1.1);
      const n2 = Math.sin(bf.noiseClock * 1.49 + 3.7) * 0.55;
      const n3 = Math.cos(bf.noiseClock * 2.41 + 0.4) * 0.25;
      bf.wanderTheta += (n1 + n2 + n3) * dt * 2.1;

      const desiredSpeed = bf.burstTimer > 0 ? 112 : 68 + Math.sin(bf.noiseClock * 0.9) * 16;
      let ax = Math.cos(bf.wanderTheta) * 92;
      let ay = Math.sin(bf.wanderTheta) * 92;

      if (bf.curiousTimer > 0 && pointer.inside) {
        bf.curiousTimer -= dt;
        const toPX = pointer.x + 48 * Math.cos(bf.noiseClock * 1.3) - bf.x;
        const toPY = pointer.y + 42 * Math.sin(bf.noiseClock * 1.3) - bf.y;
        const d = Math.hypot(toPX, toPY) || 1;
        ax += (toPX / d) * 115;
        ay += (toPY / d) * 115;
      }

      const margin = 76;
      if (bf.x < b.minX + margin) ax += ((b.minX + margin - bf.x) / margin) * 210;
      if (bf.x > b.maxX - margin) ax -= ((bf.x - (b.maxX - margin)) / margin) * 210;
      if (bf.y < b.minY + margin) ay += ((b.minY + margin - bf.y) / margin) * 210;
      if (bf.y > b.maxY - margin) ay -= ((bf.y - (b.maxY - margin)) / margin) * 210;

      bf.vx += ax * dt;
      bf.vy += ay * dt;

      const spd = Math.hypot(bf.vx, bf.vy) || 1;
      const clampedSpd = lerp(spd, clamp(spd, 44, desiredSpeed), Math.min(1, dt * 4));
      bf.vx = (bf.vx / spd) * clampedSpd;
      bf.vy = (bf.vy / spd) * clampedSpd;

      bf.x += bf.vx * dt;
      bf.y += bf.vy * dt;

      bf.heading = lerpAngle(bf.heading, Math.atan2(bf.vy, bf.vx), Math.min(1, dt * 6.5));
      if (bf.vx > 14) bf.facing = 1;
      else if (bf.vx < -14) bf.facing = -1;

      const rawOmega = wrapAngle(bf.heading - bf.prevHeading) / dt;
      bf.turnOmega = lerp(bf.turnOmega, clamp(rawOmega, -3.5, 3.5), Math.min(1, dt * 8));

      const baseYawDeg = bf.facing === 1 ? 24 : 156;
      const yawLeadDeg = clamp(bf.turnOmega * 6, -14, 14);
      bf.yawRad = lerpAngle(bf.yawRad, (baseYawDeg + yawLeadDeg) * DEG, Math.min(1, dt * 5.8));

      const climbDeg = Math.atan2(-bf.vy, Math.abs(bf.vx) + 32) * (180 / Math.PI);
      bf.pitchRad = lerp(bf.pitchRad, clamp(14 + climbDeg * 0.65, -22, 38) * DEG, Math.min(1, dt * 6));

      const aerialTiltDeg = -42 * Math.cos(bf.yawRad);
      const bankDeg = clamp(bf.turnOmega * 11, -24, 24);
      bf.rollRad = lerp(bf.rollRad, (aerialTiltDeg + bankDeg) * DEG, Math.min(1, dt * 6));

      bf.flapRate = bf.burstTimer > 0 ? 10.6 : 6.6 + Math.sin(bf.noiseClock * 1.7) * 0.8;
      bf.flapPhase += bf.flapRate * Math.PI * 2 * dt;
      const flapWave = Math.sin(bf.flapPhase);
      const asym = 1 + 0.05 * Math.sin(bf.noiseClock * 3.1);
      bf.thetaL = lerp(bf.thetaL, (14 + 40 * flapWave) * DEG, Math.min(1, dt * 18));
      bf.thetaR = lerp(bf.thetaR, (14 + 40 * flapWave * asym) * DEG, Math.min(1, dt * 18));
      bf.tuck = lerp(bf.tuck, 1.0, Math.min(1, dt * 7));

      bf.stateTimer -= dt;
      if (bf.stateTimer <= 0) {
        if (Math.random() < 0.56) {
          enterGlide();
        } else {
          enterApproach();
        }
      }
    } else if (bf.state === 'glide') {
      const driftAngle = bf.heading + Math.sin(bf.noiseClock * 1.1) * 0.14;
      const coastSpeed = Math.max(36, Math.hypot(bf.vx, bf.vy) * (1 - 0.32 * dt));
      bf.vx = Math.cos(driftAngle) * coastSpeed;
      bf.vy = Math.sin(driftAngle) * coastSpeed;

      const margin = 65;
      if (bf.x < b.minX + margin) bf.vx += 130 * dt;
      if (bf.x > b.maxX - margin) bf.vx -= 130 * dt;
      if (bf.y < b.minY + margin) bf.vy += 130 * dt;
      if (bf.y > b.maxY - margin) bf.vy -= 130 * dt;

      bf.x += bf.vx * dt;
      bf.y += bf.vy * dt;
      bf.heading = lerpAngle(bf.heading, Math.atan2(bf.vy, bf.vx), Math.min(1, dt * 4.5));
      if (bf.vx > 14) bf.facing = 1;
      else if (bf.vx < -14) bf.facing = -1;

      const rawOmega = wrapAngle(bf.heading - bf.prevHeading) / dt;
      bf.turnOmega = lerp(bf.turnOmega, clamp(rawOmega, -3.0, 3.0), Math.min(1, dt * 7));

      const baseYawDeg = bf.facing === 1 ? 24 : 156;
      bf.yawRad = lerpAngle(bf.yawRad, (baseYawDeg + clamp(bf.turnOmega * 5, -10, 10)) * DEG, Math.min(1, dt * 5.2));
      const climbDeg = Math.atan2(-bf.vy, Math.abs(bf.vx) + 32) * (180 / Math.PI);
      bf.pitchRad = lerp(bf.pitchRad, clamp(12 + climbDeg * 0.5, -18, 32) * DEG, Math.min(1, dt * 5.5));
      const aerialTiltDeg = -42 * Math.cos(bf.yawRad);
      bf.rollRad = lerp(bf.rollRad, (aerialTiltDeg + clamp(bf.turnOmega * 10, -20, 20)) * DEG, Math.min(1, dt * 5.5));

      const glideDeg = 9 + Math.sin(bf.noiseClock * 3.2) * 3.5;
      bf.thetaL = lerp(bf.thetaL, glideDeg * DEG, Math.min(1, dt * 9));
      bf.thetaR = lerp(bf.thetaR, (glideDeg * 0.96) * DEG, Math.min(1, dt * 9));
      bf.tuck = lerp(bf.tuck, 1.0, Math.min(1, dt * 7));

      bf.stateTimer -= dt;
      if (bf.stateTimer <= 0) {
        if (Math.random() < 0.42) {
          enterApproach();
        } else {
          enterCruise(false);
        }
      }
    } else if (bf.state === 'approach') {
      const target = bf.perchTarget;
      if (!target) {
        enterCruise(false);
      } else {
        const sRect = section.getBoundingClientRect();
        const livePt = measureLetterTop(target.el, sRect, metrics.bounds);
        target.x = livePt.x;
        target.y = livePt.y;

        const aimX = target.x;
        const aimY = target.y - PERCH_FEET_OFFSET;
        const dx = aimX - bf.x;
        const dy = aimY - bf.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 48 && Math.abs(dx) > 10) {
          bf.facing = dx >= 0 ? 1 : -1;
        }

        if (dist < 2.6) {
          bf.x = aimX;
          bf.y = aimY;
          enterPerch();
        } else {
          const slowRadius = 125;
          const targetSpeed = dist < slowRadius
            ? Math.max(16, 96 * Math.pow(dist / slowRadius, 0.78))
            : 96;
          const dvx = (dx / dist) * targetSpeed;
          const dvy = (dy / dist) * targetSpeed;
          bf.vx = lerp(bf.vx, dvx, Math.min(1, dt * 5.8));
          bf.vy = lerp(bf.vy, dvy, Math.min(1, dt * 5.8));
          bf.x += bf.vx * dt;
          bf.y += bf.vy * dt;

          const u = clamp(1 - dist / bf.approachStartDist, 0, 1);
          const orientT = smoothstep(0.14, 0.94, u);
          const targetYawDeg = bf.facing === 1 ? lerp(24, 0, orientT) : lerp(156, 180, orientT);
          const targetRollDeg = bf.facing === 1 ? lerp(-44, 0, orientT) : lerp(44, 0, orientT);
          const flareBell = Math.sin(smoothstep(0.24, 1.0, u) * Math.PI);
          const targetPitchDeg = lerp(18, 16, smoothstep(0.0, 0.92, u)) + 10.0 * flareBell;

          bf.yawRad = lerpAngle(bf.yawRad, targetYawDeg * DEG, Math.min(1, dt * 9));
          bf.rollRad = lerp(bf.rollRad, targetRollDeg * DEG, Math.min(1, dt * 9));
          bf.pitchRad = lerp(bf.pitchRad, targetPitchDeg * DEG, Math.min(1, dt * 9));

          const targetTuck = 1.0 - smoothstep(0.20, 0.84, u);
          bf.tuck = lerp(bf.tuck, targetTuck, Math.min(1, dt * 11));

          const flapFreq = lerp(7.6, 3.6, u);
          bf.flapPhase += flapFreq * Math.PI * 2 * dt;
          const flightFlapDeg = 16 + 38 * Math.sin(bf.flapPhase);
          const foldBlend = smoothstep(0.58, 0.98, u);
          bf.thetaL = lerp(bf.thetaL, lerp(flightFlapDeg, 85.6, foldBlend) * DEG, Math.min(1, dt * 14));
          bf.thetaR = lerp(bf.thetaR, lerp(flightFlapDeg, 86.4, foldBlend) * DEG, Math.min(1, dt * 14));
          bf.heading = lerpAngle(bf.heading, Math.atan2(bf.vy, bf.vx), Math.min(1, dt * 6));
        }
      }
    } else if (bf.state === 'perch') {
      const target = bf.perchTarget;
      if (!target) {
        enterCruise(false);
      } else {
        const sRect = section.getBoundingClientRect();
        const livePt = measureLetterTop(target.el, sRect, metrics.bounds);
        target.x = livePt.x;
        target.y = livePt.y;

        const aimX = target.x;
        const aimY = target.y - PERCH_FEET_OFFSET;
        bf.x = lerp(bf.x, aimX, Math.min(1, dt * 16));
        bf.y = lerp(bf.y, aimY, Math.min(1, dt * 16));

        bf.yawRad = lerpAngle(bf.yawRad, bf.facing === 1 ? 0 : Math.PI, Math.min(1, dt * 12));
        bf.rollRad = lerp(bf.rollRad, 0, Math.min(1, dt * 12));
        bf.tuck = lerp(bf.tuck, 0, Math.min(1, dt * 14));

        bf.perchElapsed += dt;
        let breathAmt = 0;
        for (let i = 0; i < bf.sunBreathWindows.length; i++) {
          const [start, dur] = bf.sunBreathWindows[i];
          if (bf.perchElapsed >= start && bf.perchElapsed <= start + dur) {
            const u = (bf.perchElapsed - start) / dur;
            breathAmt = Math.pow(Math.sin(u * Math.PI), 1.35);
            break;
          }
        }
        bf.sunBreathAmt = breathAmt;

        const restThetaL = (85.6 - 11.5 * breathAmt) * DEG;
        const restThetaR = (86.4 - 6.8 * breathAmt) * DEG;
        bf.thetaL = lerp(bf.thetaL, restThetaL, Math.min(1, dt * 10));
        bf.thetaR = lerp(bf.thetaR, restThetaR, Math.min(1, dt * 10));
        bf.pitchRad = lerp(bf.pitchRad, (16 + 0.45 * breathAmt) * DEG, Math.min(1, dt * 10));

        if (bf.perchElapsed >= bf.perchDuration) {
          enterLiftoff();
        }
      }
    } else if (bf.state === 'liftoff') {
      bf.liftoffTimer += dt;
      const u = clamp(bf.liftoffTimer / bf.liftoffDuration, 0, 1);

      const unfurl = smoothstep(0.0, 0.28, u);
      const downstroke = lerp(86, -34, unfurl);
      const climbBeats = 14 + 42 * Math.sin(u * 18.0 + 1.2);
      const flapDeg = lerp(downstroke, climbBeats, smoothstep(0.24, 0.54, u));
      bf.thetaL = flapDeg * DEG;
      bf.thetaR = flapDeg * 0.97 * DEG;

      bf.tuck = smoothstep(0.08, 0.65, u);
      const orientOut = smoothstep(0.10, 0.90, u);
      const targetYawDeg = bf.facing === 1 ? lerp(0, 24, orientOut) : lerp(180, 156, orientOut);
      const targetRollDeg = bf.facing === 1 ? lerp(0, -44, orientOut) : lerp(0, 44, orientOut);
      bf.yawRad = lerpAngle(bf.yawRad, targetYawDeg * DEG, Math.min(1, dt * 10));
      bf.rollRad = lerp(bf.rollRad, targetRollDeg * DEG, Math.min(1, dt * 10));
      bf.pitchRad = lerp(bf.pitchRad, lerp(16, 24, orientOut) * DEG, Math.min(1, dt * 10));

      const launchSpeed = lerp(24, 82, u);
      bf.vx = Math.cos(bf.liftoffAngle) * launchSpeed;
      bf.vy = Math.sin(bf.liftoffAngle) * launchSpeed;
      bf.x += bf.vx * dt;
      bf.y += bf.vy * dt;
      bf.heading = lerpAngle(bf.heading, bf.liftoffAngle, Math.min(1, dt * 8));

      if (bf.liftoffTimer >= bf.liftoffDuration) {
        enterCruise(true);
      }
    }

    bf.x = clamp(bf.x, 24, b.w - 30);
    bf.y = clamp(bf.y, 68, b.h - 24);

    renderButterfly();
    rafId = requestAnimationFrame(tick);
  }

  const refreshMetrics = () => {
    metrics = getSectionMetrics();
    if (prefersReducedMotion) {
      applyCalmReducedPose();
    }
  };

  window.addEventListener('resize', refreshMetrics);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshMetrics);
  }

  if (reducedQuery.addEventListener) {
    reducedQuery.addEventListener('change', (e) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) {
        stopLoop();
        applyCalmReducedPose();
      } else {
        startLoop();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      isInView = entry.isIntersecting;
      if (isInView) {
        metrics = getSectionMetrics();
        startLoop();
      } else {
        stopLoop();
      }
    }, { threshold: 0.01, rootMargin: '80px 0px' });
    observer.observe(section);
  } else {
    isInView = true;
  }

  if (prefersReducedMotion) {
    applyCalmReducedPose();
  } else {
    renderButterfly();
  }

  return {
    getState: () => ({
      state: bf.state,
      x: bf.x,
      y: bf.y,
      facing: bf.facing,
      yawDeg: bf.yawRad / DEG,
      rollDeg: bf.rollRad / DEG,
      pitchDeg: bf.pitchRad / DEG,
      thetaLDeg: bf.thetaL / DEG,
      thetaRDeg: bf.thetaR / DEG,
      tuck: bf.tuck,
      sunBreathAmt: bf.sunBreathAmt,
      landmark: bf.perchTarget ? bf.perchTarget.id : null,
      rafActive: rafId !== null,
      isInView
    }),
    getLandmarks: () => metrics.landmarks.map((l) => ({ id: l.id, x: l.x, y: l.y }))
  };
}
