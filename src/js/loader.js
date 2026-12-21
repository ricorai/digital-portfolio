// Portfolio Loading Screen — Walker v5 (5'5" / 165 cm build, icon-size, fade in & out)
export function initSiteLoader({ reduced } = {}) {
  const loader = document.getElementById('siteLoader');
  const canvas = document.getElementById('siteLoaderCanvas');
  if (!loader || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    loader.remove();
    return;
  }

  const TWO_PI = Math.PI * 2;
  const startTime = performance.now();
  const minVisibleMs = reduced && reduced.matches ? 450 : 1100;
  const maxWaitMs = 4500;
  const fadeOutMs = 600;

  let rafId = 0;
  let stopped = false;
  let dismissing = false;
  let loadFired = document.readyState === 'complete';

  const state = {
    phase: 0.0,
    baseCycleSec: 1.48,
    simTime: 0,
    lastTs: 0
  };

  // --- Damped Secondary Spring Physics ---
  const springs = {
    packY: { x: 0, v: 0 },
    packX: { x: 0, v: 0 },
    packRot: { x: 0, v: 0 },
    hemLag: { x: 0, v: 0 },
    hemSway: { x: 0, v: 0 },
    ventFlare: { x: 0, v: 0 },
    lean: { x: 0, v: 0 },
    cushionY: { x: 0, v: 0 }
  };

  const headKin = {
    initialized: false,
    prevX: 0, prevY: 0, prevVx: 0, prevVy: 0,
    prevYaw: 0, prevRoll: 0, ax: 0, ay: 0, angVel: 0
  };

  const HAIR_DEFS = [
    { layer: 0, rx: -17.8, ry: 0.4,  len1: 8.8,  len2: 8.2,  baseW: 6.4, ang1: -0.14, ang2: 0.22,  bend: 0.8,  k1: 102, k2: 64, d1: 7.6, d2: 5.6, breeze: 0.72, lag: 0.14 },
    { layer: 0, rx: -11.8, ry: 1.6,  len1: 10.6, len2: 10.6, baseW: 7.2, ang1: -0.06, ang2: 0.18,  bend: 0.7,  k1: 88,  k2: 52, d1: 7.0, d2: 5.1, breeze: 0.88, lag: 0.34 },
    { layer: 0, rx: -5.2,  ry: 2.2,  len1: 11.8, len2: 11.8, baseW: 7.8, ang1: 0.02,  ang2: 0.10,  bend: 0.9,  k1: 80,  k2: 46, d1: 6.6, d2: 4.8, breeze: 0.96, lag: 0.52 },
    { layer: 0, rx: 1.6,   ry: 2.3,  len1: 12.2, len2: 12.2, baseW: 7.8, ang1: 0.03,  ang2: -0.10, bend: -0.8, k1: 76,  k2: 44, d1: 6.4, d2: 4.6, breeze: 1.02, lag: 0.66 },
    { layer: 0, rx: 8.2,   ry: 1.9,  len1: 11.0, len2: 10.8, baseW: 7.2, ang1: 0.08,  ang2: -0.14, bend: -0.8, k1: 84,  k2: 50, d1: 6.8, d2: 5.0, breeze: 0.92, lag: 0.44 },
    { layer: 0, rx: 14.2,  ry: 1.2,  len1: 9.6,  len2: 9.4,  baseW: 6.6, ang1: 0.12,  ang2: -0.18, bend: -0.7, k1: 94,  k2: 58, d1: 7.4, d2: 5.4, breeze: 0.80, lag: 0.24 },
    { layer: 0, rx: 18.6,  ry: 0.2,  len1: 8.2,  len2: 7.4,  baseW: 5.8, ang1: 0.16,  ang2: -0.20, bend: -0.6, k1: 106, k2: 66, d1: 7.8, d2: 5.8, breeze: 0.68, lag: 0.08 },

    { layer: 1, rx: -19.6, ry: -0.2, len1: 8.2,  len2: 8.6,  baseW: 6.6, ang1: -0.20, ang2: 0.24,  bend: 1.0,  k1: 92,  k2: 54, d1: 7.0, d2: 5.0, breeze: 0.84, lag: 0.20 },
    { layer: 1, rx: -14.2, ry: 0.9,  len1: 10.2, len2: 10.6, baseW: 7.4, ang1: -0.10, ang2: 0.22,  bend: 1.1,  k1: 78,  k2: 45, d1: 6.4, d2: 4.5, breeze: 0.98, lag: 0.42, sheen: 0.58 },
    { layer: 1, rx: -8.2,  ry: 1.5,  len1: 11.4, len2: 12.2, baseW: 8.0, ang1: -0.04, ang2: 0.14,  bend: 0.9,  k1: 70,  k2: 40, d1: 5.9, d2: 4.2, breeze: 1.08, lag: 0.64 },
    { layer: 1, rx: -2.0,  ry: 1.8,  len1: 12.0, len2: 13.0, baseW: 8.4, ang1: 0.02,  ang2: -0.06, bend: -0.9, k1: 66,  k2: 36, d1: 5.6, d2: 4.0, breeze: 1.16, lag: 0.82, sheen: 0.82 },
    { layer: 1, rx: 4.4,   ry: 1.6,  len1: 11.2, len2: 11.8, baseW: 7.8, ang1: 0.06,  ang2: -0.14, bend: -1.0, k1: 72,  k2: 42, d1: 6.0, d2: 4.3, breeze: 1.04, lag: 0.56 },
    { layer: 1, rx: 10.6,  ry: 1.2,  len1: 10.6, len2: 10.8, baseW: 7.4, ang1: 0.09,  ang2: -0.18, bend: -0.9, k1: 76,  k2: 44, d1: 6.3, d2: 4.5, breeze: 0.96, lag: 0.36, sheen: 0.52 },
    { layer: 1, rx: 16.0,  ry: 0.5,  len1: 9.4,  len2: 9.2,  baseW: 6.6, ang1: 0.14,  ang2: -0.16, bend: -0.8, k1: 86,  k2: 50, d1: 6.8, d2: 4.8, breeze: 0.88, lag: 0.18 },
    { layer: 1, rx: 20.0,  ry: -0.4, len1: 7.6,  len2: 7.4,  baseW: 5.8, ang1: 0.22,  ang2: -0.22, bend: -0.9, k1: 96,  k2: 56, d1: 7.2, d2: 5.2, breeze: 0.78, lag: 0.05 },

    { layer: 2, rx: -22.2, ry: -2.0, len1: 5.6,  len2: 5.2,  baseW: 3.4, ang1: -0.24, ang2: 0.32,  bend: 0.5,  k1: 120, k2: 80, d1: 8.6, d2: 6.6, breeze: 0.54, lag: 0.15 },
    { layer: 2, rx: 22.0,  ry: -2.2, len1: 5.2,  len2: 4.8,  baseW: 3.2, ang1: 0.25,  ang2: -0.30, bend: -0.5, k1: 126, k2: 84, d1: 8.8, d2: 6.8, breeze: 0.50, lag: 0.48 },

    { layer: 3, rx: -18.8, ry: 3.0,  len1: 6.2,  len2: 6.4,  baseW: 0.80, ang1: -0.26, ang2: 0.34,  bend: 0.9,  k1: 54,  k2: 28, d1: 4.9, d2: 3.7, breeze: 1.45, lag: 0.28 },
    { layer: 3, rx: -10.8, ry: 9.2,  len1: 5.8,  len2: 6.0,  baseW: 0.75, ang1: -0.08, ang2: 0.26,  bend: 0.75, k1: 50,  k2: 26, d1: 4.7, d2: 3.5, breeze: 1.55, lag: 0.72 },
    { layer: 3, rx: 18.4,  ry: 2.6,  len1: 6.0,  len2: 6.2,  baseW: 0.78, ang1: 0.24,  ang2: -0.32, bend: -0.85, k1: 56,  k2: 29, d1: 5.0, d2: 3.8, breeze: 1.42, lag: 0.56 }
  ];

  const hairChains = HAIR_DEFS.map(() => ({ a1: 0, v1: 0, a2: 0, v2: 0, lift: 0, vl: 0 }));

  const PAL = {
    ink: '#12151C', inkSoft: '#222834',
    cap: '#232833', capShadow: '#171B23', capRim: '#939DAE', capSeam: '#353C4B', capStrap: '#2B323F', buckle: '#C4CCD7',
    hair: '#1E232D', hairShadow: '#13171E', hairDeep: '#0F131A', hairRim: '#5A6475', hairSheen: '#768296',
    skin: '#EBE2DB', skinShadow: '#CBBFB5', skinLine: '#7C7067',
    jacket: '#252A35', jacketShadow: '#171B23', jacketPanel: '#2C3340', jacketSeam: '#151921', jacketRim: '#9BA5B6', jacketRimSoft: '#5A6577',
    pack: '#1B2029', packShadow: '#12151C', packPocket: '#242A36', packRim: '#8C96A8', packZip: '#AEB7C5', strap: '#151921', strapRim: '#6A7487',
    pants: '#455061', pantsShadow: '#2E3745', pantsRim: '#8A98AE', pantsLine: '#212834',
    shoe: '#171B22', shoeUpper: '#262C37', shoeShadow: '#101319', shoeRim: '#6C7687', shoeSole: '#DFE3E9', shoeTread: '#38404E',
    shadowRgb: '18, 21, 28'
  };

  // Natural 5'5" (165 cm) anime build (~6.43 heads tall)
  const RIG = {
    hipY: 168,
    shoulderY: 256,
    hemY: 160,
    waistY: 201,
    headY: 296,
    shoulderW: 34.0,
    waistW: 25.0,
    hemW: 32.0,
    hipX: 16.2,
    armAttachX: 30.0,
    L_THIGH: 75,
    L_CALF: 75,
    ANKLE_GROUND_H: 18,
    L_UPPER_ARM: 52,
    L_FORE_ARM: 48
  };

  const viewW = 180;
  const viewH = 180;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function stepSpring(s, target, k, damp, dt) {
    s.v += (target - s.x) * k * dt;
    s.v *= Math.exp(-damp * dt);
    s.x += s.v * dt;
  }

  function stepHairChains(dt, headX, headY, headYaw, headTilt, heelStrike, simTime) {
    const safeDt = clamp(dt || 0.016, 0.001, 0.04);
    if (!headKin.initialized) {
      headKin.initialized = true;
      headKin.prevX = headX; headKin.prevY = headY;
      headKin.prevYaw = headYaw; headKin.prevRoll = headTilt;
      headKin.prevVx = 0; headKin.prevVy = 0;
      headKin.ax = 0; headKin.ay = 0; headKin.angVel = 0;
    } else {
      const vx = clamp((headX - headKin.prevX) / safeDt, -140, 140);
      const vy = clamp((headY - headKin.prevY) / safeDt, -140, 140);
      headKin.ax = lerp(headKin.ax, clamp((vx - headKin.prevVx) / safeDt, -900, 900), 0.45);
      headKin.ay = lerp(headKin.ay, clamp((vy - headKin.prevVy) / safeDt, -900, 900), 0.45);
      headKin.angVel = lerp(headKin.angVel, clamp((headYaw - headKin.prevYaw) / safeDt, -4, 4), 0.4);
      headKin.prevX = headX; headKin.prevY = headY;
      headKin.prevVx = vx; headKin.prevVy = vy;
      headKin.prevYaw = headYaw; headKin.prevRoll = headTilt;
    }

    const baseBreeze = Math.sin(simTime * 1.15) * 0.028 + Math.sin(simTime * 2.35 + 1.1) * 0.013 + Math.sin(simTime * 0.47 + 2.4) * 0.016;
    const lateralDrive = -headKin.ax * 0.00105 - headKin.angVel * 0.14 - headTilt * 0.95;
    const liftDrive = clamp(-headKin.ay * 0.0052 + heelStrike * 0.72, -3.0, 3.8);

    for (let i = 0; i < HAIR_DEFS.length; i++) {
      const d = HAIR_DEFS[i];
      const c = hairChains[i];
      const clusterBreeze = (baseBreeze + Math.sin(simTime * 1.85 + d.lag * 6.283 + i * 0.41) * 0.020) * d.breeze;

      const target1 = clamp(lateralDrive * (0.72 + d.lag * 0.25) + clusterBreeze * 0.72, -0.26, 0.26);
      c.v1 += (target1 - c.a1) * d.k1 * safeDt;
      c.v1 *= Math.exp(-d.d1 * safeDt);
      c.a1 = clamp(c.a1 + c.v1 * safeDt, -0.32, 0.32);

      const followWhip = (target1 - c.a1) * 0.55 - c.v1 * 0.048;
      const target2 = clamp(c.a1 * 0.58 + followWhip + lateralDrive * (0.48 + d.lag * 0.34) + clusterBreeze * 1.32, -0.44, 0.44);
      c.v2 += (target2 - c.a2) * d.k2 * safeDt;
      c.v2 *= Math.exp(-d.d2 * safeDt);
      c.a2 = clamp(c.a2 + c.v2 * safeDt, -0.48, 0.48);

      const liftTarget = liftDrive * (0.35 + d.breeze * 0.45);
      c.vl += (liftTarget - c.lift) * (d.k1 * 0.95) * safeDt;
      c.vl *= Math.exp(-(d.d1 + 1.2) * safeDt);
      c.lift = clamp(c.lift + c.vl * safeDt, -2.2, 2.8);
    }
  }

  function solveLeg(phi, sideSign, hipX, hipY, hipYaw) {
    const p = ((phi % TWO_PI) + TWO_PI) % TWO_PI;
    const hipSwing = Math.cos(p) * 0.38;
    const landingCushion = 0.11 * Math.pow(Math.max(0, Math.sin(p * 1.15 + 0.12)), 2.0) * (p < Math.PI ? 1 : 0);
    const swingBell = Math.sin(clamp((p - 0.86 * Math.PI) / (1.12 * Math.PI), 0, 1) * Math.PI);
    const pushOffFlex = 0.20 * Math.exp(-Math.pow((p - Math.PI) / 0.44, 2));
    const kneeFlex = clamp(landingCushion + pushOffFlex + 0.72 * Math.pow(swingBell, 1.38), 0.025, 0.92);

    const thighAng = hipSwing;
    const shinAng = hipSwing - kneeFlex;
    const yawZ = -Math.sin(hipYaw) * sideSign * 6.5;
    const yawX = Math.cos(hipYaw) * hipX - hipX;
    const kneeZ = Math.sin(thighAng) * RIG.L_THIGH + yawZ;
    const kneeY_rel = -Math.cos(thighAng) * RIG.L_THIGH;
    const ankleZ = kneeZ + Math.sin(shinAng) * RIG.L_CALF;
    const ankleY_rel = kneeY_rel - Math.cos(shinAng) * RIG.L_CALF;
    const rawAnkleY = hipY + ankleY_rel;
    const groundOffset = rawAnkleY < RIG.ANKLE_GROUND_H ? (RIG.ANKLE_GROUND_H - rawAnkleY) : 0;

    const heelLiftWave = Math.sin(clamp((p - 0.66 * Math.PI) / (0.96 * Math.PI), 0, 1) * Math.PI);
    const heelLift = clamp(Math.pow(heelLiftWave, 1.2) * 0.96 + (p > 1.58 * Math.PI ? smoothstep(1.58 * Math.PI, 1.98 * Math.PI, p) * 0.12 : 0), 0, 1);
    const footClearance = Math.max(0, rawAnkleY - RIG.ANKLE_GROUND_H);

    const persp = (z) => 1 / (1 + z * 0.0017);
    const sHip = persp(yawZ), sKnee = persp(kneeZ), sAnkle = persp(ankleZ);
    const ankleScreenX = (hipX * 0.80 + sideSign * 1.1) * sAnkle;
    const liftVisual = Math.max(footClearance * 0.68, heelLift * 16);

    return {
      side: sideSign, hipZ: yawZ, kneeZ, ankleZ, kneeFlex, heelLift, sHip, sKnee, sAnkle,
      hip: { x: (hipX + yawX) * sHip, y: -hipY * sHip },
      knee: { x: (hipX * 0.92 + sideSign * 1.4) * sKnee, y: -(hipY + kneeY_rel + groundOffset * 0.25) * sKnee },
      ankle: { x: ankleScreenX, y: -(RIG.ANKLE_GROUND_H - 1.5 + liftVisual + (ankleZ < 0 ? -ankleZ * 0.032 : 0)) * sAnkle },
      shadow: { x: ankleScreenX, y: -(ankleZ * 0.12), lift: liftVisual }
    };
  }

  function solveArm(phi, sideSign, shoulderX, shoulderY, shoulderYaw) {
    const p = ((phi % TWO_PI) + TWO_PI) % TWO_PI;
    const upperSwing = Math.cos(p) * 0.34;
    const elbowBend = 0.20 + Math.max(0, Math.cos(p - 0.38)) * 0.38;
    const yawZ = -Math.sin(shoulderYaw) * sideSign * 6.5;
    const yawX = Math.cos(shoulderYaw) * shoulderX - shoulderX;
    const elbowZ = yawZ + Math.sin(upperSwing) * RIG.L_UPPER_ARM;
    const elbowY_rel = -Math.cos(upperSwing) * RIG.L_UPPER_ARM;
    const foreAng = upperSwing + elbowBend * 0.90;
    const wristZ = elbowZ + Math.sin(foreAng) * RIG.L_FORE_ARM;
    const wristY_rel = elbowY_rel - Math.cos(foreAng) * RIG.L_FORE_ARM;
    const persp = (z) => 1 / (1 + z * 0.0017);
    const sSh = persp(yawZ), sEl = persp(elbowZ), sWr = persp(wristZ);
    const armOutX = sideSign * (9.5 + Math.max(0, -upperSwing) * 4.5);

    return {
      side: sideSign, shoulderZ: yawZ, elbowZ, wristZ, upperSwing, sSh, sEl, sWr,
      shoulder: { x: (shoulderX + yawX) * sSh, y: -shoulderY * sSh },
      elbow: { x: (shoulderX + armOutX * 0.80) * sEl, y: -(shoulderY + elbowY_rel) * sEl },
      wrist: { x: (shoulderX + armOutX * 0.98 - sideSign * 2.5 * Math.max(0, upperSwing)) * sWr, y: -(shoulderY + wristY_rel) * sWr }
    };
  }

  function drawRoundedRectPath(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function frameNormal(p0, p1) {
    const dx = p1.x - p0.x, dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return { nx: dy / len, ny: -dx / len, tx: dx / len, ty: dy / len, len };
  }
  function ptAlong(p0, p1, t, nrm, offset) {
    return { x: lerp(p0.x, p1.x, t) + nrm.nx * offset, y: lerp(p0.y, p1.y, t) + nrm.ny * offset };
  }

  function drawGroundShadow(leftLeg, rightLeg, bob) {
    const bodySpread = 52 + Math.max(0, -bob) * 0.7;
    const bodyAlpha = clamp(0.11 - bob * 0.002, 0.06, 0.13);
    const grad = ctx.createRadialGradient(0, 4, 5, 0, 4, bodySpread);
    grad.addColorStop(0, `rgba(${PAL.shadowRgb}, ${bodyAlpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${PAL.shadowRgb}, ${(bodyAlpha * 0.36).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${PAL.shadowRgb}, 0)`);
    ctx.save(); ctx.scale(1, 0.22); ctx.beginPath(); ctx.arc(0, 16, bodySpread, 0, TWO_PI); ctx.fillStyle = grad; ctx.fill(); ctx.restore();

    [leftLeg, rightLeg].forEach((leg) => {
      const liftRatio = clamp(leg.shadow.lift / 40, 0, 1);
      const r = lerp(20, 30, liftRatio), alpha = lerp(0.20, 0.045, liftRatio);
      ctx.save(); ctx.translate(leg.shadow.x, leg.shadow.y + 3); ctx.scale(1, 0.28);
      const g = ctx.createRadialGradient(0, 0, 1.5, 0, 0, r);
      g.addColorStop(0, `rgba(${PAL.shadowRgb}, ${alpha.toFixed(3)})`);
      g.addColorStop(0.6, `rgba(${PAL.shadowRgb}, ${(alpha * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${PAL.shadowRgb}, 0)`);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TWO_PI); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    });
  }

  function drawSneaker(leg) {
    const { sAnkle: s, ankle: { x, y }, side, heelLift: lift } = leg;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(side * 0.032);
    const w = 18.8, cuffH = 14.5, heelH = 11.5;

    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -cuffH);
    ctx.quadraticCurveTo(0, -cuffH - 2.8, w * 0.42, -cuffH);
    ctx.bezierCurveTo(w * 0.47, -cuffH * 0.3, w * 0.50, 1, w * 0.46, heelH);
    ctx.lineTo(-w * 0.46, heelH);
    ctx.bezierCurveTo(-w * 0.50, 1, -w * 0.47, -cuffH * 0.3, -w * 0.42, -cuffH);
    ctx.closePath();
    ctx.fillStyle = PAL.shoe; ctx.fill();

    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-w * 0.6, -cuffH - 4); ctx.lineTo(-w * 0.06, -cuffH - 4);
    ctx.quadraticCurveTo(-w * 0.14, 0, -w * 0.02, heelH + 2); ctx.lineTo(-w * 0.6, heelH + 2); ctx.closePath();
    ctx.fillStyle = PAL.shoeShadow; ctx.fill();

    ctx.beginPath(); ctx.moveTo(-w * 0.38, -cuffH + 2); ctx.quadraticCurveTo(0, -cuffH - 0.5, w * 0.38, -cuffH + 2);
    ctx.lineTo(w * 0.40, -1.5); ctx.quadraticCurveTo(0, 0.5, -w * 0.40, -1.5); ctx.closePath();
    ctx.fillStyle = PAL.shoeUpper; ctx.fill(); ctx.restore();

    ctx.beginPath(); ctx.moveTo(-2.1, -cuffH - 1.5); ctx.lineTo(-2.1, heelH - 1);
    ctx.moveTo(2.1, -cuffH - 1.5); ctx.lineTo(2.1, heelH - 1);
    ctx.strokeStyle = '#3A4252'; ctx.lineWidth = 0.9; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(-2.0, -cuffH - 1.2); ctx.quadraticCurveTo(0, -cuffH - 5.2, 2.0, -cuffH - 1.2);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.6; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(w * 0.39, -cuffH + 2); ctx.quadraticCurveTo(w * 0.48, 2, w * 0.43, heelH - 2);
    ctx.strokeStyle = PAL.shoeRim; ctx.lineWidth = 1.15; ctx.lineCap = 'round'; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -cuffH);
    ctx.quadraticCurveTo(0, -cuffH - 2.8, w * 0.42, -cuffH);
    ctx.bezierCurveTo(w * 0.47, -cuffH * 0.3, w * 0.50, 1, w * 0.46, heelH);
    ctx.lineTo(-w * 0.46, heelH);
    ctx.bezierCurveTo(-w * 0.50, 1, -w * 0.47, -cuffH * 0.3, -w * 0.42, -cuffH);
    ctx.closePath();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.55; ctx.stroke();

    if (lift > 0.08) {
      const soleDrop = 4.2 + lift * 12.5, soleW = w * (0.94 + lift * 0.05);
      ctx.beginPath(); ctx.moveTo(-soleW * 0.49, heelH - 0.5); ctx.quadraticCurveTo(0, heelH - 2.8, soleW * 0.49, heelH - 0.5);
      ctx.lineTo(soleW * 0.45, heelH + soleDrop); ctx.quadraticCurveTo(0, heelH + soleDrop + 4.2, -soleW * 0.45, heelH + soleDrop);
      ctx.closePath(); ctx.fillStyle = PAL.shoeSole; ctx.fill();

      if (lift > 0.22) {
        ctx.save(); ctx.globalAlpha = smoothstep(0.22, 0.58, lift);
        ctx.beginPath(); ctx.moveTo(-soleW * 0.34, heelH + 2.2); ctx.quadraticCurveTo(0, heelH + 0.6, soleW * 0.34, heelH + 2.2);
        ctx.lineTo(soleW * 0.30, heelH + soleDrop - 1.6); ctx.quadraticCurveTo(0, heelH + soleDrop + 1.8, -soleW * 0.30, heelH + soleDrop - 1.6);
        ctx.closePath(); ctx.fillStyle = PAL.shoeTread; ctx.fill();
        ctx.strokeStyle = '#202630'; ctx.lineWidth = 1.0;
        for (let i = 1; i <= 3; i++) {
          const ty = heelH + 2 + (soleDrop - 2) * (i / 3.9);
          ctx.beginPath(); ctx.moveTo(-soleW * 0.25, ty); ctx.lineTo(0, ty + 1.4); ctx.lineTo(soleW * 0.25, ty); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(-soleW * 0.49, heelH - 0.5); ctx.lineTo(-soleW * 0.45, heelH + soleDrop);
      ctx.quadraticCurveTo(0, heelH + soleDrop + 4.2, soleW * 0.45, heelH + soleDrop); ctx.lineTo(soleW * 0.49, heelH - 0.5);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.35; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-w * 0.49, heelH - 0.5); ctx.lineTo(w * 0.49, heelH - 0.5);
      ctx.lineTo(w * 0.46, heelH + 4.6); ctx.quadraticCurveTo(0, heelH + 6.0, -w * 0.46, heelH + 4.6);
      ctx.closePath(); ctx.fillStyle = PAL.shoeSole; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.3; ctx.stroke();
    }
    ctx.restore();
  }

  function drawLeg(leg) {
    const { hip, knee, ankle, sHip, sKnee, sAnkle, kneeFlex, side } = leg;
    const farShade = leg.ankleZ > 8 ? clamp((leg.ankleZ - 8) / 56, 0, 1) * 0.20 : 0;
    const nt = frameNormal(hip, knee), nc = frameNormal(knee, ankle);
    const leftSide = side < 0;

    const rH_L = (leftSide ? 15.8 : 14.2) * sHip, rH_R = (leftSide ? 14.2 : 15.8) * sHip;
    const rMT_L = (leftSide ? 13.8 : 12.2) * sKnee, rMT_R = (leftSide ? 12.2 : 13.8) * sKnee;
    const rK_L = (leftSide ? 9.8 : 9.4) * sKnee, rK_R = (leftSide ? 9.4 : 9.8) * sKnee;
    const rC_L = (leftSide ? 11.4 : 10.6) * sKnee, rC_R = (leftSide ? 10.6 : 11.4) * sKnee;
    const rAnkle = 7.4 * sAnkle;

    const pH_L = { x: hip.x - nt.nx * rH_L, y: hip.y - nt.ny * rH_L };
    const pH_R = { x: hip.x + nt.nx * rH_R, y: hip.y + nt.ny * rH_R };
    const pMT_L = ptAlong(hip, knee, 0.45, nt, -rMT_L);
    const pMT_R = ptAlong(hip, knee, 0.45, nt, rMT_R);
    const pK_L = { x: knee.x - nc.nx * rK_L, y: knee.y - nc.ny * rK_L };
    const pK_R = { x: knee.x + nc.nx * rK_R, y: knee.y + nc.ny * rK_R };
    const pC_L = ptAlong(knee, ankle, 0.32, nc, -rC_L);
    const pC_R = ptAlong(knee, ankle, 0.32, nc, rC_R);
    const pA_L = { x: ankle.x - nc.nx * rAnkle, y: ankle.y - nc.ny * rAnkle };
    const pA_R = { x: ankle.x + nc.nx * rAnkle, y: ankle.y + nc.ny * rAnkle };

    const traceLeg = () => {
      ctx.beginPath(); ctx.moveTo(pH_L.x, pH_L.y);
      ctx.quadraticCurveTo(pMT_L.x, pMT_L.y, pK_L.x, pK_L.y);
      ctx.bezierCurveTo(pC_L.x, pC_L.y, pC_L.x * 0.65 + pA_L.x * 0.35, lerp(pC_L.y, pA_L.y, 0.55), pA_L.x, pA_L.y);
      ctx.lineTo(pA_R.x, pA_R.y);
      ctx.bezierCurveTo(pC_R.x * 0.65 + pA_R.x * 0.35, lerp(pC_R.y, pA_R.y, 0.55), pC_R.x, pC_R.y, pK_R.x, pK_R.y);
      ctx.quadraticCurveTo(pMT_R.x, pMT_R.y, pH_R.x, pH_R.y);
      ctx.closePath();
    };

    traceLeg(); ctx.fillStyle = PAL.pants; ctx.fill();
    ctx.save(); traceLeg(); ctx.clip();

    ctx.beginPath(); ctx.moveTo(pH_L.x - 10, pH_L.y); ctx.lineTo(lerp(pH_L.x, pH_R.x, 0.38), pH_L.y);
    ctx.quadraticCurveTo(lerp(pMT_L.x, pMT_R.x, 0.32), pMT_L.y, lerp(pK_L.x, pK_R.x, 0.36), pK_L.y);
    ctx.quadraticCurveTo(lerp(pC_L.x, pC_R.x, 0.34), pC_L.y, lerp(pA_L.x, pA_R.x, 0.42), pA_L.y);
    ctx.lineTo(pA_L.x - 10, pA_L.y); ctx.closePath(); ctx.fillStyle = PAL.pantsShadow; ctx.fill();

    ctx.beginPath(); ctx.moveTo(hip.x - 28, hip.y - 6); ctx.lineTo(hip.x + 28, hip.y - 6);
    ctx.lineTo(hip.x + 28, hip.y + 15); ctx.quadraticCurveTo(hip.x, hip.y + 20, hip.x - 28, hip.y + 15);
    ctx.closePath(); ctx.fillStyle = 'rgba(20, 25, 34, 0.22)'; ctx.fill();

    if (farShade > 0.01) {
      ctx.fillStyle = `rgba(18, 22, 30, ${farShade.toFixed(3)})`;
      ctx.fillRect(hip.x - 45, hip.y - 25, 90, 230);
    }

    ctx.beginPath(); ctx.moveTo(pH_R.x - 1.2, pH_R.y + 10);
    ctx.quadraticCurveTo(pMT_R.x - 1.2, pMT_R.y, pK_R.x - 1.2, pK_R.y);
    ctx.quadraticCurveTo(pC_R.x - 1.2, pC_R.y, pA_R.x - 1.2, pA_R.y - 14);
    ctx.strokeStyle = PAL.pantsRim; ctx.lineWidth = 1.15; ctx.lineCap = 'round'; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(lerp(pH_L.x, pH_R.x, 0.56), hip.y + 14);
    ctx.lineTo(lerp(pK_L.x, pK_R.x, 0.54), knee.y); ctx.lineTo(lerp(pA_L.x, pA_R.x, 0.52), ankle.y - 13 * sAnkle);
    ctx.strokeStyle = 'rgba(138, 152, 174, 0.22)'; ctx.lineWidth = 0.9; ctx.stroke();

    const kw = 6.8 * sKnee;
    ctx.strokeStyle = `rgba(33, 40, 52, ${clamp(0.28 + kneeFlex * 0.62, 0.28, 0.85).toFixed(3)})`;
    ctx.lineWidth = 1.15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(knee.x - kw, knee.y + 1.5);
    ctx.quadraticCurveTo(knee.x, knee.y - 2.6 * (0.55 + kneeFlex), knee.x + kw * 0.9, knee.y + 1.2); ctx.stroke();

    if (kneeFlex > 0.16) {
      ctx.lineWidth = 0.85; ctx.beginPath(); ctx.moveTo(knee.x - kw * 0.65, knee.y + 5.8);
      ctx.quadraticCurveTo(knee.x, knee.y + 3.2, knee.x + kw * 0.55, knee.y + 5.4); ctx.stroke();
    }

    ctx.strokeStyle = PAL.pantsLine; ctx.lineWidth = 1.0; ctx.beginPath();
    ctx.moveTo(ankle.x - 6.8 * sAnkle, ankle.y - 15.5 * sAnkle);
    ctx.quadraticCurveTo(ankle.x, ankle.y - 13.0 * sAnkle, ankle.x + 6.5 * sAnkle, ankle.y - 15.2 * sAnkle); ctx.stroke();
    ctx.restore();

    traceLeg(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.65; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    drawSneaker(leg);
  }

  function drawHand(arm) {
    const s = arm.side, tIn = -s;
    const traceHand = () => {
      ctx.beginPath(); ctx.moveTo(-tIn * 3.4, -2.0);
      ctx.quadraticCurveTo(-tIn * 4.5, 6.2, -tIn * 3.5, 11.8);
      ctx.quadraticCurveTo(-tIn * 2.9, 14.5, -tIn * 1.7, 14.2);
      ctx.quadraticCurveTo(-tIn * 0.9, 16.5, 0.2 * tIn, 16.0);
      ctx.quadraticCurveTo(tIn * 1.4, 16.6, tIn * 2.3, 14.3);
      ctx.quadraticCurveTo(tIn * 3.3, 14.0, tIn * 3.3, 10.6);
      ctx.quadraticCurveTo(tIn * 5.0, 9.0, tIn * 4.5, 5.6);
      ctx.quadraticCurveTo(tIn * 4.0, 2.8, tIn * 3.2, -2.0);
      ctx.closePath();
    };
    ctx.save(); ctx.translate(arm.wrist.x, arm.wrist.y); ctx.scale(arm.sWr, arm.sWr); ctx.rotate(s * 0.05 - arm.upperSwing * 0.16);
    traceHand(); ctx.fillStyle = PAL.skin; ctx.fill();
    ctx.save(); traceHand(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(tIn * 1.1, -3); ctx.lineTo(tIn * 6.5, -3); ctx.lineTo(tIn * 6.5, 19);
    ctx.lineTo(tIn * 0.6, 19); ctx.quadraticCurveTo(tIn * 1.8, 8, tIn * 1.1, -3); ctx.closePath();
    ctx.fillStyle = PAL.skinShadow; ctx.fill(); ctx.restore();
    traceHand(); ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 1.15; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-tIn * 1.7, 10.2); ctx.lineTo(-tIn * 1.7, 14.0);
    ctx.moveTo(0.2 * tIn, 10.4); ctx.lineTo(0.2 * tIn, 15.6);
    ctx.moveTo(tIn * 1.9, 10.0); ctx.lineTo(tIn * 2.1, 14.0);
    ctx.strokeStyle = PAL.skinLine; ctx.lineWidth = 0.7; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  }

  function drawArm(arm) {
    const { shoulder, elbow, wrist, sSh, sEl, sWr, side } = arm;
    const nu = frameNormal(shoulder, elbow), nf = frameNormal(elbow, wrist);
    const rSh = 9.4 * sSh, rEl = 8.4 * sEl, rWr = 6.3 * sWr;
    const pS_L = { x: shoulder.x - nu.nx * rSh, y: shoulder.y - nu.ny * rSh };
    const pS_R = { x: shoulder.x + nu.nx * rSh, y: shoulder.y + nu.ny * rSh };
    const pE_L = { x: elbow.x - nf.nx * rEl, y: elbow.y - nf.ny * rEl };
    const pE_R = { x: elbow.x + nf.nx * rEl, y: elbow.y + nf.ny * rEl };
    const pW_L = { x: wrist.x - nf.nx * rWr, y: wrist.y - nf.ny * rWr };
    const pW_R = { x: wrist.x + nf.nx * rWr, y: wrist.y + nf.ny * rWr };
    const capPeak = { x: shoulder.x - nu.tx * (rSh * 0.92), y: shoulder.y - nu.ty * (rSh * 0.92) };

    const traceSleeve = () => {
      ctx.beginPath(); ctx.moveTo(pS_L.x, pS_L.y);
      ctx.quadraticCurveTo(lerp(pS_L.x, pE_L.x, 0.5) - nu.nx * 0.5, lerp(pS_L.y, pE_L.y, 0.5), pE_L.x, pE_L.y);
      ctx.lineTo(pW_L.x, pW_L.y); ctx.lineTo(pW_R.x, pW_R.y); ctx.lineTo(pE_R.x, pE_R.y);
      ctx.quadraticCurveTo(lerp(pS_R.x, pE_R.x, 0.5) + nu.nx * 0.5, lerp(pS_R.y, pE_R.y, 0.5), pS_R.x, pS_R.y);
      ctx.quadraticCurveTo(capPeak.x + nu.nx * rSh * 0.25, capPeak.y - 1.5, capPeak.x, capPeak.y);
      ctx.quadraticCurveTo(capPeak.x - nu.nx * rSh * 0.25, capPeak.y - 1.5, pS_L.x, pS_L.y);
      ctx.closePath();
    };

    drawHand(arm);
    traceSleeve(); ctx.fillStyle = PAL.jacket; ctx.fill();
    ctx.save(); traceSleeve(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(pS_L.x - 6, pS_L.y - 8);
    ctx.lineTo(lerp(pS_L.x, pS_R.x, 0.42), lerp(pS_L.y, pS_R.y, 0.42) - 8);
    ctx.lineTo(lerp(pE_L.x, pE_R.x, 0.36), lerp(pE_L.y, pE_R.y, 0.36));
    ctx.lineTo(lerp(pW_L.x, pW_R.x, 0.42), lerp(pW_L.y, pW_R.y, 0.42));
    ctx.lineTo(pW_L.x - 6, pW_L.y); ctx.closePath(); ctx.fillStyle = PAL.jacketShadow; ctx.fill();
    ctx.beginPath(); ctx.moveTo(pS_R.x - 1.0, pS_R.y + 3); ctx.lineTo(pE_R.x - 1.0, pE_R.y); ctx.lineTo(pW_R.x - 1.0, pW_R.y - 2);
    ctx.strokeStyle = PAL.jacketRim; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(elbow.x - 4.8 * side, elbow.y - 0.5);
    ctx.quadraticCurveTo(elbow.x, elbow.y + 2.0, elbow.x + 4.0 * side, elbow.y - 1.0);
    ctx.strokeStyle = PAL.jacketSeam; ctx.lineWidth = 1.0; ctx.stroke();
    ctx.restore();

    traceSleeve(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.translate(wrist.x, wrist.y); ctx.scale(sWr, sWr);
    ctx.beginPath(); ctx.ellipse(0, 0, 6.4, 2.6, 0, 0, TWO_PI);
    ctx.fillStyle = PAL.jacketShadow; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.15; ctx.stroke();
    ctx.restore();
  }

  function drawPelvisBase(hipY, hipRoll, hipYaw) {
    ctx.save(); ctx.translate(0, -hipY); ctx.rotate(hipRoll);
    const twist = Math.sin(hipYaw) * 3.0;
    ctx.beginPath();
    ctx.moveTo(-29.5 + twist * 0.35, -10); ctx.lineTo(29.5 + twist * 0.35, -10);
    ctx.lineTo(29.0, 14); ctx.quadraticCurveTo(10, 19, 0, 12); ctx.quadraticCurveTo(-10, 19, -29.0, 14);
    ctx.closePath(); ctx.fillStyle = PAL.pants; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 12); ctx.strokeStyle = PAL.pantsShadow; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.restore();
  }

  function drawJacket(torso) {
    const { shoulderY, hemY, waistY, shoulderW, waistW, hemW, shoulderRoll, hipRoll, yaw, hemLag: hDrop, hemSway: hSway, ventFlare } = torso;
    const shiftX = Math.sin(yaw) * 2.5;
    const collarL = { x: -12.5 + shiftX * 0.4, y: -shoulderY - 9 };
    const collarR = { x: 12.5 + shiftX * 0.4, y: -shoulderY - 9 };
    const shL = { x: -shoulderW + shiftX, y: -shoulderY + 3.5 - Math.sin(shoulderRoll) * shoulderW };
    const shR = { x: shoulderW + shiftX, y: -shoulderY + 3.5 + Math.sin(shoulderRoll) * shoulderW };
    const hemL = { x: -hemW + hSway, y: -hemY + hDrop - Math.sin(hipRoll) * hemW * 0.42 };
    const hemR = { x: hemW + hSway, y: -hemY + hDrop + Math.sin(hipRoll) * hemW * 0.42 };

    const traceJacket = () => {
      ctx.beginPath(); ctx.moveTo(collarL.x, collarL.y);
      ctx.quadraticCurveTo(lerp(collarL.x, shL.x, 0.58), shL.y - 7.5, shL.x, shL.y + 3);
      ctx.bezierCurveTo(shL.x + 2, -lerp(shoulderY, waistY, 0.45), -waistW + hSway * 0.25, -waistY + 6, hemL.x, hemL.y);
      ctx.quadraticCurveTo(hSway * 0.72 - 14, -hemY + hDrop + 4.5, hSway * 0.85, -hemY + hDrop + 1.8);
      ctx.quadraticCurveTo(hSway * 0.72 + 14, -hemY + hDrop + 4.5, hemR.x, hemR.y);
      ctx.bezierCurveTo(waistW + hSway * 0.25, -waistY + 6, shR.x - 2, -lerp(shoulderY, waistY, 0.45), shR.x, shR.y + 3);
      ctx.quadraticCurveTo(lerp(collarR.x, shR.x, 0.58), shR.y - 7.5, collarR.x, collarR.y);
      ctx.closePath();
    };

    traceJacket(); ctx.fillStyle = PAL.jacket; ctx.fill();
    ctx.save(); traceJacket(); ctx.clip();

    ctx.beginPath(); ctx.moveTo(-shoulderW - 12, -shoulderY - 12); ctx.lineTo(-10 + shiftX * 0.3, -shoulderY - 12);
    ctx.quadraticCurveTo(-18, -waistY, -9 + hSway * 0.7, -hemY + hDrop + 12); ctx.lineTo(-hemW - 18, -hemY + hDrop + 12);
    ctx.closePath(); ctx.fillStyle = PAL.jacketShadow; ctx.fill();

    ctx.beginPath(); ctx.moveTo(shL.x - 4, shL.y + 18); ctx.quadraticCurveTo(shiftX * 0.5, -shoulderY + 28, shR.x + 4, shR.y + 18);
    ctx.lineTo(shR.x + 4, shR.y - 12); ctx.lineTo(shL.x - 4, shL.y - 12); ctx.closePath(); ctx.fillStyle = PAL.jacketPanel; ctx.fill();

    ctx.beginPath(); ctx.moveTo(shL.x + 2, shL.y + 20); ctx.quadraticCurveTo(shiftX * 0.5, -shoulderY + 29, shR.x - 2, shR.y + 20);
    ctx.strokeStyle = PAL.jacketRimSoft; ctx.lineWidth = 1.0; ctx.stroke();

    ctx.strokeStyle = PAL.jacketSeam; ctx.lineWidth = 0.9; ctx.beginPath();
    ctx.moveTo(-waistW * 0.65, -waistY - 4); ctx.quadraticCurveTo(-hemW * 0.58 + hSway * 0.5, lerp(-waistY, -hemY, 0.6), hemL.x + 9, hemL.y - 4);
    ctx.moveTo(waistW * 0.65, -waistY - 4); ctx.quadraticCurveTo(hemW * 0.58 + hSway * 0.5, lerp(-waistY, -hemY, 0.6), hemR.x - 9, hemR.y - 4); ctx.stroke();

    ctx.beginPath(); ctx.moveTo(collarR.x + 1, collarR.y + 1);
    ctx.quadraticCurveTo(lerp(collarR.x, shR.x, 0.58), shR.y - 7, shR.x - 0.8, shR.y + 3);
    ctx.bezierCurveTo(shR.x - 3, -lerp(shoulderY, waistY, 0.45), waistW - 1.2 + hSway * 0.25, -waistY + 6, hemR.x - 1.2, hemR.y - 2);
    ctx.strokeStyle = PAL.jacketRim; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(collarL.x - 1, collarL.y + 1);
    ctx.quadraticCurveTo(lerp(collarL.x, shL.x, 0.58), shL.y - 7, shL.x + 0.8, shL.y + 3);
    ctx.strokeStyle = PAL.jacketRimSoft; ctx.lineWidth = 1.1; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(hemL.x + 1, hemL.y - 5.5); ctx.quadraticCurveTo(hSway * 0.85, -hemY + hDrop - 1.5, hemR.x - 1, hemR.y - 5.5);
    ctx.strokeStyle = PAL.jacketRimSoft; ctx.lineWidth = 0.95; ctx.stroke();

    const ventSpread = clamp(Math.abs(ventFlare) * 2.2, 0.6, 3.2);
    ctx.beginPath(); ctx.moveTo(shiftX * 0.3, -shoulderY - 5); ctx.quadraticCurveTo(hSway * 0.28, -waistY, hSway * 0.85, -hemY + hDrop - 18);
    ctx.strokeStyle = PAL.jacketSeam; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hSway * 0.85, -hemY + hDrop - 18);
    ctx.lineTo(hSway * 0.85 - ventSpread, -hemY + hDrop + 3); ctx.lineTo(hSway * 0.85 + ventSpread, -hemY + hDrop + 3);
    ctx.closePath(); ctx.fillStyle = PAL.pantsShadow; ctx.fill();
    ctx.restore();

    traceJacket(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14.5 + shiftX * 0.3, -shoulderY - 4);
    ctx.quadraticCurveTo(-13.8 + shiftX * 0.3, -shoulderY - 15.5, -8.5 + shiftX * 0.3, -shoulderY - 16.5);
    ctx.lineTo(8.5 + shiftX * 0.3, -shoulderY - 16.5);
    ctx.quadraticCurveTo(13.8 + shiftX * 0.3, -shoulderY - 15.5, 14.5 + shiftX * 0.3, -shoulderY - 4);
    ctx.quadraticCurveTo(shiftX * 0.3, -shoulderY + 2, -14.5 + shiftX * 0.3, -shoulderY - 4);
    ctx.closePath(); ctx.fillStyle = PAL.jacketShadow; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(-8.5 + shiftX * 0.3, -shoulderY - 15.8); ctx.lineTo(8.5 + shiftX * 0.3, -shoulderY - 15.8);
    ctx.strokeStyle = PAL.jacketRim; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.stroke();
  }

  function drawBackpack(torso, packLagX, packLagY, packRot) {
    const { shoulderY, shoulderW, shoulderRoll } = torso;
    [-1, 1].forEach((side) => {
      const topX = side * 17.5, topY = -shoulderY - 5.5 + side * Math.sin(shoulderRoll) * 12;
      const outerX = side * (shoulderW - 6.5), midY = -shoulderY + 28;
      ctx.save(); ctx.beginPath(); ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(outerX + side * 2.5, -shoulderY + 10, outerX - side * 4.5, midY);
      ctx.strokeStyle = PAL.strap; ctx.lineWidth = 7.2; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(topX + side * 2.6, topY + 0.6);
      ctx.quadraticCurveTo(outerX + side * 5.2, -shoulderY + 10, outerX - side * 1.6, midY - 1);
      ctx.strokeStyle = PAL.strapRim; ctx.lineWidth = 1.05; ctx.stroke(); ctx.restore();
    });

    const pw = 50, ph = 66;
    ctx.save(); ctx.translate(packLagX, -shoulderY + 38 + packLagY); ctx.rotate(packRot);
    ctx.save(); ctx.translate(0, 5); drawRoundedRectPath(-pw / 2 - 1.5, -ph / 2, pw + 3, ph + 1, 13);
    ctx.fillStyle = 'rgba(10, 13, 18, 0.34)'; ctx.fill(); ctx.restore();

    ctx.beginPath(); ctx.moveTo(-8, -ph / 2 + 1.5); ctx.quadraticCurveTo(0, -ph / 2 - 9.5, 8, -ph / 2 + 1.5);
    ctx.strokeStyle = PAL.pack; ctx.lineWidth = 4.0; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = PAL.packRim; ctx.lineWidth = 0.9; ctx.stroke();

    drawRoundedRectPath(-pw / 2, -ph / 2, pw, ph, 12); ctx.fillStyle = PAL.pack; ctx.fill();
    ctx.save(); drawRoundedRectPath(-pw / 2, -ph / 2, pw, ph, 12); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-pw / 2, -ph / 2); ctx.lineTo(-pw * 0.14, -ph / 2);
    ctx.quadraticCurveTo(-pw * 0.22, 0, -pw * 0.08, ph / 2); ctx.lineTo(-pw / 2, ph / 2);
    ctx.closePath(); ctx.fillStyle = PAL.packShadow; ctx.fill();

    ctx.beginPath(); ctx.moveTo(-pw / 2 + 1.5, -ph / 2 + 19); ctx.quadraticCurveTo(0, -ph / 2 + 25, pw / 2 - 1.5, -ph / 2 + 19);
    ctx.strokeStyle = PAL.packZip; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = PAL.buckle; ctx.fillRect(5.2, -ph / 2 + 21, 2.6, 5.2);

    drawRoundedRectPath(-pw / 2 + 6, 0, pw - 12, ph / 2 - 5.5, 7.5);
    ctx.fillStyle = PAL.packPocket; ctx.fill(); ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 1.0; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(-pw / 2 + 8.5, 7); ctx.quadraticCurveTo(0, 9.5, pw / 2 - 8.5, 7);
    ctx.strokeStyle = PAL.packRim; ctx.lineWidth = 1.0; ctx.stroke();
    ctx.fillStyle = PAL.buckle; ctx.fillRect(-8.5, 7.8, 2.4, 4.8);

    ctx.beginPath(); ctx.moveTo(-pw / 2 + 10, -ph / 2 + 1.4); ctx.lineTo(pw / 2 - 10, -ph / 2 + 1.4);
    ctx.quadraticCurveTo(pw / 2 - 1.6, -ph / 2 + 1.4, pw / 2 - 1.6, -ph / 2 + 10); ctx.lineTo(pw / 2 - 1.6, ph / 2 - 12);
    ctx.strokeStyle = PAL.packRim; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();

    drawRoundedRectPath(-pw / 2, -ph / 2, pw, ph, 12); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.restore();
  }

  function computeHairStrandPts(def, chain, yawShift) {
    const rx = def.rx + yawShift, ry = def.ry;
    const theta1 = def.ang1 + chain.a1, theta2 = theta1 + def.ang2 + chain.a2;
    const mx = rx + Math.sin(theta1) * def.len1, my = ry + Math.cos(theta1) * def.len1 + chain.lift * 0.42;
    const tx = mx + Math.sin(theta2) * def.len2, ty = my + Math.cos(theta2) * def.len2 + chain.lift * 0.95;
    return { rx, ry, mx, my, tx, ty, n1x: Math.cos(theta1), n1y: -Math.sin(theta1), n2x: Math.cos(theta2), n2y: -Math.sin(theta2) };
  }

  function traceTaperedHairLock(def, pts) {
    const hw0 = def.baseW * 0.54, hw1 = def.baseW * 0.34, bend = def.bend;
    const l0x = pts.rx - pts.n1x * hw0, l0y = pts.ry - pts.n1y * hw0;
    const r0x = pts.rx + pts.n1x * hw0, r0y = pts.ry + pts.n1y * hw0;
    const l1x = pts.mx - pts.n1x * hw1 + pts.n1x * bend * 0.42, l1y = pts.my - pts.n1y * hw1 + pts.n1y * bend * 0.42;
    const r1x = pts.mx + pts.n1x * hw1 + pts.n1x * bend * 0.42, r1y = pts.my + pts.n1y * hw1 + pts.n1y * bend * 0.42;
    const cpxL = lerp(l1x, pts.tx, 0.48) - pts.n2x * (hw1 * 0.55 - bend * 0.28);
    const cpyL = lerp(l1y, pts.ty, 0.48) - pts.n2y * (hw1 * 0.55 - bend * 0.28);
    const cpxR = lerp(r1x, pts.tx, 0.48) + pts.n2x * (hw1 * 0.55 + bend * 0.28);
    const cpyR = lerp(r1y, pts.ty, 0.48) + pts.n2y * (hw1 * 0.55 + bend * 0.28);

    ctx.beginPath(); ctx.moveTo(l0x, l0y);
    ctx.quadraticCurveTo(l1x, l1y, cpxL, cpyL);
    ctx.quadraticCurveTo(lerp(cpxL, pts.tx, 0.52), lerp(cpyL, pts.ty, 0.52), pts.tx, pts.ty);
    ctx.quadraticCurveTo(lerp(cpxR, pts.tx, 0.52), lerp(cpyR, pts.ty, 0.52), cpxR, cpyR);
    ctx.quadraticCurveTo(r1x, r1y, r0x, r0y); ctx.closePath();
  }

  function drawHairLayer(layerIndex, yawShift) {
    for (let i = 0; i < HAIR_DEFS.length; i++) {
      const def = HAIR_DEFS[i];
      if (def.layer !== layerIndex) continue;
      const pts = computeHairStrandPts(def, hairChains[i], yawShift);

      if (layerIndex === 3) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(pts.rx, pts.ry);
        ctx.bezierCurveTo(
          pts.mx + pts.n1x * def.bend * 0.7, pts.my + pts.n1y * def.bend * 0.7,
          lerp(pts.mx, pts.tx, 0.58) + pts.n2x * def.bend * 0.55, lerp(pts.my, pts.ty, 0.58) + pts.n2y * def.bend * 0.55,
          pts.tx, pts.ty
        );
        ctx.strokeStyle = PAL.hair; ctx.globalAlpha = 0.78; ctx.lineWidth = def.baseW; ctx.lineCap = 'round'; ctx.stroke();
        ctx.restore(); continue;
      }

      traceTaperedHairLock(def, pts);
      if (layerIndex === 0) {
        ctx.fillStyle = PAL.hairDeep; ctx.fill();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.15; ctx.lineJoin = 'round'; ctx.stroke();
      } else {
        ctx.fillStyle = PAL.hair; ctx.fill();
        ctx.save(); traceTaperedHairLock(def, pts); ctx.clip();
        ctx.beginPath();
        const sw = def.baseW * 0.62;
        ctx.moveTo(pts.rx - pts.n1x * sw, pts.ry - 2);
        ctx.lineTo(pts.rx + pts.n1x * (def.rx < -2 ? sw * 0.18 : -sw * 0.22), pts.ry - 2);
        ctx.quadraticCurveTo(pts.mx - pts.n1x * 0.6, pts.my, pts.tx, pts.ty + 2);
        ctx.lineTo(pts.tx - pts.n2x * sw, pts.ty + 2);
        ctx.closePath(); ctx.fillStyle = PAL.hairShadow; ctx.fill();

        if (layerIndex === 1 && def.sheen) {
          ctx.beginPath();
          ctx.moveTo(lerp(pts.rx, pts.mx, 0.30) + pts.n1x * (def.baseW * 0.10), lerp(pts.ry, pts.my, 0.30) + pts.n1y * (def.baseW * 0.10));
          ctx.quadraticCurveTo(pts.mx + pts.n1x * (def.bend * 0.30 + 0.35), pts.my, lerp(pts.mx, pts.tx, 0.18) + pts.n2x * (def.baseW * 0.06), lerp(pts.my, pts.ty, 0.18) + pts.n2y * (def.baseW * 0.06));
          ctx.strokeStyle = def.sheen > 0.7 ? PAL.hairSheen : PAL.hairRim;
          ctx.globalAlpha = 0.42 + def.sheen * 0.28;
          ctx.lineWidth = def.sheen > 0.7 ? 1.0 : 0.85; ctx.lineCap = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
        }
        ctx.restore();
        traceTaperedHairLock(def, pts); ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = layerIndex === 2 ? 1.05 : 1.15; ctx.lineJoin = 'round'; ctx.stroke();
      }
    }
  }

  function drawHeadAndCap(head) {
    const { x, y, tilt, yaw } = head;
    const hairYawShift = Math.sin(yaw) * 1.1;
    const refChain = hairChains[10] || { a1: 0, a2: 0 };
    const cutoutShift = refChain.a1 * 3.8 + refChain.a2 * 2.2;

    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);

    ctx.beginPath(); ctx.moveTo(-7.6, 10); ctx.quadraticCurveTo(-7.5, 20, -8.6, 29);
    ctx.quadraticCurveTo(0, 32, 8.6, 29); ctx.quadraticCurveTo(7.5, 20, 7.6, 10);
    ctx.closePath(); ctx.fillStyle = PAL.skin; ctx.fill();

    ctx.save(); ctx.clip(); ctx.beginPath(); ctx.moveTo(-10, 9); ctx.lineTo(10, 9); ctx.lineTo(10, 22);
    ctx.quadraticCurveTo(2 + cutoutShift * 0.4, 27, -10, 22.5); ctx.closePath(); ctx.fillStyle = PAL.skinShadow; ctx.fill(); ctx.restore();

    ctx.beginPath(); ctx.moveTo(-7.6, 12); ctx.quadraticCurveTo(-7.5, 20, -8.6, 29);
    ctx.moveTo(7.6, 12); ctx.quadraticCurveTo(7.5, 20, 8.6, 29);
    ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 1.25; ctx.stroke();

    drawHairLayer(0, hairYawShift * 0.65);

    const earShift = Math.sin(yaw) * 1.8;
    [-1, 1].forEach((side) => {
      ctx.beginPath(); ctx.ellipse(side * 22.8 + earShift * 0.3, 1.5, 3.6, 6.2, side * 0.14, 0, TWO_PI);
      ctx.fillStyle = PAL.skin; ctx.fill(); ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 1.1; ctx.stroke();
    });

    ctx.beginPath(); ctx.moveTo(-21.6 + hairYawShift * 0.4, -2.5);
    ctx.quadraticCurveTo(-19.5, 6.5, -13.8, 10.5); ctx.quadraticCurveTo(0, 14.5, 13.8, 10.5);
    ctx.quadraticCurveTo(19.5, 6.5, 21.6 + hairYawShift * 0.4, -2.5);
    ctx.closePath(); ctx.fillStyle = PAL.hairShadow; ctx.fill();

    drawHairLayer(1, hairYawShift);
    drawHairLayer(3, hairYawShift);

    [-1, 1].forEach((side) => {
      ctx.beginPath(); ctx.moveTo(side * 24.4, -4.5);
      ctx.quadraticCurveTo(side * 27.2, -0.8, side * 23.0, 2.2); ctx.quadraticCurveTo(side * 21.5, -1.6, side * 21.8, -5.2);
      ctx.closePath(); ctx.fillStyle = PAL.capShadow; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.1; ctx.stroke();
    });

    const traceCrown = () => {
      ctx.beginPath(); ctx.moveTo(-24.0, -2.5);
      ctx.bezierCurveTo(-24.8, -24.5, -12.6, -33.2, 0, -33.2);
      ctx.bezierCurveTo(12.6, -33.2, 24.8, -24.5, 24.0, -2.5);
      ctx.quadraticCurveTo(0, 3.2, -24.0, -2.5); ctx.closePath();
    };
    traceCrown(); ctx.fillStyle = PAL.cap; ctx.fill();
    ctx.save(); traceCrown(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-26, -35); ctx.lineTo(-4, -35); ctx.quadraticCurveTo(-12, -16, -6, 6);
    ctx.lineTo(-26, 6); ctx.closePath(); ctx.fillStyle = PAL.capShadow; ctx.fill();

    ctx.strokeStyle = PAL.capSeam; ctx.lineWidth = 0.95; ctx.beginPath();
    ctx.moveTo(0, -32.5); ctx.quadraticCurveTo(-12.5, -20, -14.2, -2);
    ctx.moveTo(0, -32.5); ctx.quadraticCurveTo(12.5, -20, 14.2, -2);
    ctx.moveTo(0, -32.5); ctx.lineTo(0, -13); ctx.stroke();

    ctx.beginPath(); ctx.moveTo(-12, -28); ctx.quadraticCurveTo(12, -33.2, 22.2, -14);
    ctx.strokeStyle = PAL.capRim; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();

    traceCrown(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.75; ctx.stroke();
    drawHairLayer(2, hairYawShift * 0.45);

    ctx.beginPath(); ctx.ellipse(0, -33.2, 3.6, 1.9, 0, 0, TWO_PI);
    ctx.fillStyle = PAL.capShadow; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.1; ctx.stroke();

    const traceCutout = () => { ctx.beginPath(); ctx.arc(0, -0.4, 10.6, Math.PI * 1.04, Math.PI * 1.96, false); ctx.closePath(); };
    traceCutout(); ctx.fillStyle = PAL.hairDeep; ctx.fill();
    ctx.save(); traceCutout(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(11, -12); ctx.lineTo(11, -1.5);
    ctx.quadraticCurveTo(6.2 + cutoutShift * 0.35, 0.2, 4.4 + cutoutShift * 0.4, -3.6);
    ctx.quadraticCurveTo(1.2 + cutoutShift * 0.5, 0.8, -1.2 + cutoutShift * 0.45, -2.8);
    ctx.quadraticCurveTo(-5.0 + cutoutShift * 0.3, 0.4, -8.2 + cutoutShift * 0.25, -4.0);
    ctx.lineTo(-11, -1.8); ctx.closePath(); ctx.fillStyle = PAL.hair; ctx.fill();

    ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(-2.5, -12);
    ctx.quadraticCurveTo(-5.5, -6, -3.2 + cutoutShift * 0.2, 0.5); ctx.lineTo(-11, 0.5);
    ctx.closePath(); ctx.fillStyle = PAL.hairShadow; ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3.4, -7.8); ctx.quadraticCurveTo(-2.8 + cutoutShift * 0.2, -5.0, -2.0 + cutoutShift * 0.32, -3.1);
    ctx.moveTo(2.2, -8.2); ctx.quadraticCurveTo(2.8 + cutoutShift * 0.22, -5.4, 2.0 + cutoutShift * 0.35, -3.0);
    ctx.moveTo(5.8, -6.8); ctx.quadraticCurveTo(6.2 + cutoutShift * 0.18, -4.8, 5.4 + cutoutShift * 0.28, -3.2);
    ctx.strokeStyle = PAL.hairSheen; ctx.globalAlpha = 0.65; ctx.lineWidth = 0.85; ctx.lineCap = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.restore();

    traceCutout(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.15; ctx.stroke();
    drawRoundedRectPath(-11.0, -4.4, 22.0, 4.6, 2.2); ctx.fillStyle = PAL.capStrap; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.0; ctx.stroke();
    drawRoundedRectPath(1.4, -5.0, 4.6, 5.8, 1.2); ctx.fillStyle = PAL.buckle; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = PAL.capStrap; ctx.fillRect(2.8, -3.5, 1.8, 2.8);
    ctx.restore();
  }

  function renderFrame(dt) {
    const p = state.phase;
    const bobBase = -Math.cos(2 * p) * 4.6;
    const hipRoll = Math.sin(p) * 0.042;
    const hipYaw = Math.cos(p) * 0.095;
    const shoulderRoll = -hipRoll * 0.82;
    const shoulderYaw = -hipYaw * 1.12;
    const lateralSway = Math.sin(p) * 3.2;

    const heelStrikeTarget = Math.max(0, Math.cos(2 * p - 0.38)) * 2.6;
    const safeDt = clamp(dt || 0.016, 0.001, 0.05);
    stepSpring(springs.cushionY, heelStrikeTarget, 140, 12.5, safeDt);
    stepSpring(springs.packY, -bobBase * 0.55 + heelStrikeTarget * 0.6, 110, 9.5, safeDt);
    stepSpring(springs.packX, -lateralSway * 0.65 + Math.sin(p - 0.5) * 2.5, 82, 7.6, safeDt);
    stepSpring(springs.packRot, -hipRoll * 0.72 + Math.cos(p - 0.4) * 0.018, 92, 8.2, safeDt);
    stepSpring(springs.hemLag, -bobBase * 0.32 + heelStrikeTarget * 0.4, 125, 10.5, safeDt);
    stepSpring(springs.hemSway, -lateralSway * 0.70 + Math.sin(p - 0.55) * 2.8, 92, 8.0, safeDt);
    stepSpring(springs.ventFlare, Math.sin(p - 0.45), 95, 7.5, safeDt);
    stepSpring(springs.lean, Math.sin(p) * 0.016, 80, 9.0, safeDt);

    const bob = bobBase - springs.cushionY.x * 0.48;
    const hipY = RIG.hipY + bob, shoulderY = RIG.shoulderY + bob, waistY = RIG.waistY + bob, hemY = RIG.hemY + bob;
    const headX = lateralSway * 0.86, headY = -(RIG.headY + bob * 0.78);
    const headTilt = shoulderRoll * 0.28, headYaw = shoulderYaw * 0.24;
    stepHairChains(safeDt, headX, headY, headYaw, headTilt, heelStrikeTarget, state.simTime);

    const leftLeg = solveLeg(p, -1, -RIG.hipX, hipY, hipYaw);
    const rightLeg = solveLeg(p + Math.PI, 1, RIG.hipX, hipY, hipYaw);
    const leftArm = solveArm(p + Math.PI, -1, -RIG.armAttachX + 2.5, shoulderY - 12, shoulderYaw);
    const rightArm = solveArm(p, 1, RIG.armAttachX - 2.5, shoulderY - 12, shoulderYaw);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    // Icon-sized scale matching the approved preview box (~145-150px tall inside 180px canvas)
    const scale = 0.44;
    const originX = viewW * 0.5 + lateralSway * scale;
    const originY = viewH * 0.5 + 166 * scale;

    ctx.save();
    ctx.translate(originX, originY);
    ctx.scale(scale, scale);

    ctx.save(); ctx.translate(-lateralSway * 0.5, 0); drawGroundShadow(leftLeg, rightLeg, bob); ctx.restore();
    ctx.rotate(springs.lean.x);

    const arms = [leftArm, rightArm].sort((a, b) => b.wristZ - a.wristZ);
    const legs = [leftLeg, rightLeg].sort((a, b) => b.ankleZ - a.ankleZ);
    arms.filter((a) => a.wristZ >= 0).forEach(drawArm);
    legs.forEach(drawLeg);
    drawPelvisBase(hipY, hipRoll, hipYaw);
    drawJacket({
      shoulderY, waistY, hemY,
      shoulderW: RIG.shoulderW, waistW: RIG.waistW, hemW: RIG.hemW,
      shoulderRoll, hipRoll, yaw: shoulderYaw,
      hemLag: springs.hemLag.x, hemSway: springs.hemSway.x, ventFlare: springs.ventFlare.x
    });
    arms.filter((a) => a.wristZ < 0).forEach(drawArm);
    drawHeadAndCap({ x: -lateralSway * 0.14, y: headY, tilt: headTilt, yaw: headYaw });
    drawBackpack({ shoulderY, shoulderW: RIG.shoulderW, shoulderRoll }, springs.packX.x, springs.packY.x, springs.packRot.x);
    ctx.restore();
  }

  function dismiss() {
    if (dismissing) return;
    dismissing = true;
    loader.classList.add('is-fading-out');
    window.setTimeout(() => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      loader.remove();
    }, fadeOutMs);
  }

  function maybeDismiss() {
    if (dismissing || !loadFired) return;
    const elapsed = performance.now() - startTime;
    const remaining = Math.max(0, minVisibleMs - elapsed);
    if (remaining === 0) dismiss();
    else window.setTimeout(dismiss, remaining);
  }

  function tick(ts) {
    if (stopped) return;
    if (!state.lastTs) state.lastTs = ts;
    const dt = clamp((ts - state.lastTs) / 1000, 0.001, 0.06);
    state.lastTs = ts;
    state.simTime += dt;
    state.phase = (state.phase + (TWO_PI / state.baseCycleSec) * dt) % TWO_PI;
    renderFrame(dt);
    rafId = requestAnimationFrame(tick);
  }

  // Trigger smooth canvas fade-in immediately on first painted frame
  renderFrame(0.016);
  requestAnimationFrame(() => {
    loader.classList.add('is-ready');
  });
  rafId = requestAnimationFrame(tick);

  if (!loadFired) {
    window.addEventListener('load', () => {
      loadFired = true;
      maybeDismiss();
    }, { once: true });
  } else {
    maybeDismiss();
  }

  // Safety fallback so slow assets never trap the visitor
  window.setTimeout(dismiss, maxWaitMs);
}
