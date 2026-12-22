/* ==========================================================================
   Unified Trail Component
   Single shared continuous SVG path (`d`) from the bottom of Slide 04's 12/12
   wheel continuously down through 01 RYOS and the Slide 05 Projects curve.
   Exact choreography (14 stops, 0..13):
     0..11 -> wheel spins 01..12, diamond visible & static (diamond: 1, grey: 0, dark: 0)
     12    -> wheel parked on 12/12, grey base trail spawns (diamond: 1, grey: 1, dark: 0)
     13    -> wheel parked on 12/12, dark slate stem spawns (diamond: 1, grey: 1, dark: stemFrac)
     >end  -> #253241 dark slate fill follows smoothly along Slide 05,
              reversing symmetrically with velocity-scaled easing.
   ========================================================================== */

export function initUnifiedTrail({
  reduced,
  getWheelBottomAnchorInStage,
  getToolsRunwayEndY,
  getToolsRunwayStep,
  getToolsCount,
  getProjectAnchors,
  onProgressUpdate
} = {}) {
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');
  const getRunwayEndY = getToolsRunwayEndY || (() => 0);
  const getStep = getToolsRunwayStep || (() => 0);
  const getTotalTools = getToolsCount || (() => 12);

  const stageEl = document.getElementById('projectsTrailStage');
  const svgEl = document.getElementById('unifiedTrailSvg');
  const trailGrey = document.getElementById('trailGrey');
  const trailDark = document.getElementById('trailDark');
  const toolsStemGrey = document.getElementById('toolsStemGrey');
  const toolsStemDark = document.getElementById('toolsStemDark');
  const startDiamond = document.getElementById('startDiamond');
  const projectsTrailEnd = document.getElementById('projectsTrailEnd');

  if (!stageEl || !svgEl || !trailGrey || !trailDark) {
    return {
      rebuild: () => {},
      sync: () => {},
      getMetrics: () => ({})
    };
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
    const width = el.offsetWidth || 0;
    const height = el.offsetHeight || 0;
    return {
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height
    };
  }

  function catmullRomSegments(pts, verticalStartTangent) {
    if (pts.length < 2) return [];
    const segs = [];
    const t = 0.21;

    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];

      let cp1x, cp1y;
      if (i === 0 && verticalStartTangent) {
        cp1x = p1.x;
        cp1y = p1.y + (p2.y - p1.y) * 0.62;
      } else {
        cp1x = p1.x + (p2.x - p0.x) * t;
        cp1y = p1.y + (p2.y - p0.y) * t;
      }

      const cp2x = p2.x - (p3.x - p1.x) * t;
      let cp2y = p2.y - (p3.y - p1.y) * t;

      const loY = Math.min(p1.y, p2.y);
      const hiY = Math.max(p1.y, p2.y);
      const margin = Math.min(4, (hiY - loY) * 0.25);
      cp1y = Math.max(loY + margin, Math.min(hiY - margin, cp1y));
      cp2y = Math.max(loY + margin, Math.min(hiY - margin, cp2y));

      segs.push([p1, { x: cp1x, y: cp1y }, { x: cp2x, y: cp2y }, p2]);
    }
    return segs;
  }

  function innerArcTangent(A, B) {
    const dcx = (B.cx - A.cx) * A.dir;
    const dcy = B.cy - A.cy;
    const R = A.r + B.r;
    const D = Math.hypot(dcx, dcy) || 1;
    const ratio = Math.max(-0.999, Math.min(0.999, R / D));
    const phi = Math.atan2(dcy, dcx) - Math.acos(ratio);
    const pExit = { x: A.cx + A.dir * A.r * Math.cos(phi), y: A.cy + A.r * Math.sin(phi) };
    const pEnter = { x: B.cx + B.dir * B.r * Math.cos(phi), y: B.cy - B.r * Math.sin(phi) };
    const t = { tx: -A.dir * Math.sin(phi), ty: Math.cos(phi) };
    return { phi, pExit, pEnter, t };
  }

  function connectArcToArc(A, B) {
    const { phi, pExit, pEnter, t } = innerArcTangent(A, B);
    const hA = (4 / 3) * Math.tan(phi / 4) * A.r;
    const hB = (4 / 3) * Math.tan(phi / 4) * B.r;
    const L = Math.hypot(pEnter.x - pExit.x, pEnter.y - pExit.y);
    return [
      [
        { x: A.cx + A.dir * A.r, y: A.cy },
        { x: A.cx + A.dir * A.r, y: A.cy + hA },
        { x: pExit.x - t.tx * hA, y: pExit.y - t.ty * hA },
        pExit
      ],
      [
        pExit,
        { x: pExit.x + t.tx * (L / 3), y: pExit.y + t.ty * (L / 3) },
        { x: pEnter.x - t.tx * (L / 3), y: pEnter.y - t.ty * (L / 3) },
        pEnter
      ],
      [
        pEnter,
        { x: pEnter.x + t.tx * hB, y: pEnter.y + t.ty * hB },
        { x: B.cx + B.dir * B.r, y: B.cy - hB },
        { x: B.cx + B.dir * B.r, y: B.cy }
      ]
    ];
  }

  function segsToCurveCommands(segs) {
    return segs.map((s) =>
      `C ${s[1].x.toFixed(2)} ${s[1].y.toFixed(2)}, ${s[2].x.toFixed(2)} ${s[2].y.toFixed(2)}, ${s[3].x.toFixed(2)} ${s[3].y.toFixed(2)}`
    ).join(' ');
  }

  // Geometry state
  let unifiedD = '';
  let totalLen = 0;
  let startX = 0;
  let startY = 0;
  let endX = 0;
  let endY = 1000;
  let projTriggerY = [];
  let samples = [];
  let stemSvgLen = 30;
  let stemStageLen = 30;
  let exitStageLen = 681;

  // Choreographed animation state (clamped 0..1)
  let targetDiamond = 1;
  let targetGrey = 0;
  let targetDark = 0;
  let diamondAnim = 1;
  let greyAnim = 0;
  let darkAnim = 0;
  let rafId = null;
  let lastFrameTs = 0;
  let scrollSpeed = 0; // smoothed px/ms

  function lenAtY(targetY) {
    const n = samples.length;
    if (n === 0) return 0;
    if (targetY <= samples[0].y) return 0;
    if (targetY >= samples[n - 1].y) return totalLen;

    let lo = 0;
    let hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].y <= targetY) lo = mid;
      else hi = mid;
    }
    const a = samples[lo];
    const b = samples[hi];
    const dy = b.y - a.y;
    const frac = dy > 0.001 ? (targetY - a.y) / dy : 0;
    return a.s + frac * (b.s - a.s);
  }

  function yAtLen(targetLen) {
    const n = samples.length;
    if (n === 0) return startY;
    if (targetLen <= 0) return samples[0].y;
    if (targetLen >= totalLen) return samples[n - 1].y;

    let lo = 0;
    let hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].s <= targetLen) lo = mid;
      else hi = mid;
    }
    const a = samples[lo];
    const b = samples[hi];
    const ds = b.s - a.s;
    const frac = ds > 0.001 ? (targetLen - a.s) / ds : 0;
    return a.y + frac * (b.y - a.y);
  }

  function rebuild() {
    const anchors = getProjectAnchors ? getProjectAnchors() : null;
    if (!anchors || !anchors.projRows || anchors.projRows.length === 0) return;
    const { projRows, projItems } = anchors;

    const deckWrap = document.querySelector('.deck-wrap') || document.body;
    const stagePos = getOffsetInAncestor(stageEl, deckWrap);
    const stageW = stageEl.clientWidth || stageEl.offsetWidth;
    const stageH = stageEl.clientHeight || stageEl.offsetHeight;
    const isMobile = window.innerWidth <= 900;

    svgEl.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
    svgEl.setAttribute('width', String(stageW));
    svgEl.setAttribute('height', String(stageH));

    const anchor = getWheelBottomAnchorInStage
      ? getWheelBottomAnchorInStage(stageEl, stageEl)
      : { dx: stageW * 0.5, dy: -24, wheelCenter: null };

    const dx = anchor.dx;
    const dy = anchor.dy;

    const boxes = projItems.map((el, idx) => {
      const b = getOffsetInAncestor(el, stageEl);
      const rb = getOffsetInAncestor(projRows[idx], stageEl);
      return {
        left: b.left,
        right: b.right,
        top: b.top,
        bottom: b.bottom,
        midY: b.top + b.height * 0.5,
        rowY: rb.top + rb.height * (isMobile ? 0.44 : 0.5)
      };
    });

    projTriggerY = boxes.map((b) => b.rowY);

    const firstRowY = projTriggerY[0];
    const lastRowY = projTriggerY[projTriggerY.length - 1];
    const dropLen = isMobile
      ? Math.min(44, Math.max(24, (firstRowY - dy) * 0.16))
      : Math.min(68, Math.max(36, (firstRowY - dy) * 0.36));
    const y1 = dy + dropLen;

    let curveD = '';
    let nextEndX = 0;
    let nextEndY = lastRowY;

    if (isMobile) {
      const railX = 42;
      const headingEl = stageEl.querySelector('#projects-heading') || stageEl.querySelector('.projects-head-split');
      const headingTopY = headingEl ? getOffsetInAncestor(headingEl, stageEl).top : firstRowY;
      const gutterEntryY = Math.max(y1 + 110, Math.min(firstRowY - 24, headingTopY + 12));
      const mSpan = Math.max(140, gutterEntryY - y1);
      const rMobile = Math.min(72, Math.max(48, mSpan * 0.38));
      const cStart = { cx: dx - rMobile, cy: y1, r: rMobile, dir: +1 };
      const cLane0 = { cx: railX + rMobile, cy: gutterEntryY, r: rMobile, dir: -1 };
      const entrySegs = connectArcToArc(cStart, cLane0);

      nextEndX = railX;
      nextEndY = Math.min(stageH - 64, Math.max(lastRowY + 76, boxes[boxes.length - 1].bottom + 46));
      curveD = ` ${segsToCurveCommands(entrySegs)} L ${railX.toFixed(2)} ${nextEndY.toFixed(2)}`;
    } else {
      const gapH = (i) => boxes[i + 1].top - boxes[i].bottom;
      const gapY = (i, frac) => boxes[i].bottom + gapH(i) * frac;
      const padT = (i) => i === 0 ? 6 : Math.min(10, Math.max(3, gapH(i - 1) * 0.22));
      const padB = (i) => i >= boxes.length - 1 ? 12 : Math.min(12, Math.max(4, gapH(i) * 0.22));

      const r01X3d4 = Math.min(stageW - 28, Math.max(dx + 12, stageW * 0.785, boxes[0].right + 42));
      const p02X = Math.max(stageW * 0.46, boxes[1].right + 44);
      const p03X = Math.min(stageW * 0.49, boxes[2].left - 44);
      const p05X = Math.min(stageW * 0.47, boxes[4].left - 44);
      const p06X = Math.max(stageW * 0.46, boxes[5].right + 46);
      const p07X = Math.min(stageW * 0.49, boxes[6].left - 44);
      const p09X = Math.min(stageW * 0.52, boxes[8].left - 44);
      const p10X = Math.max(stageW * 0.45, boxes[9].right + 46);

      const dirHead = document.querySelector('#slide-06 .dir-head');
      const dirTitle = document.getElementById('dir-heading');
      const dirSubtitle = document.querySelector('#slide-06 .dir-subtitle');
      let targetEndX = stageW * 0.555;
      let targetEndY = stageH + 135;
      if (dirHead && dirTitle && dirSubtitle) {
        const titleOff = getOffsetInAncestor(dirTitle, deckWrap);
        const subOff = getOffsetInAncestor(dirSubtitle, deckWrap);
        const headOff = getOffsetInAncestor(dirHead, deckWrap);
        const titleRight = (titleOff.left + titleOff.width) - stagePos.left;
        const subLeft = subOff.left - stagePos.left;
        const gapSpan = subLeft - titleRight;
        if (gapSpan > 160) {
          targetEndX = Math.min(subLeft - 130, Math.max(titleRight + 90, titleRight + gapSpan * 0.52));
        }
        targetEndY = ((headOff.top + headOff.bottom) * 0.5) - stagePos.top - 4;
      }
      nextEndX = targetEndX;
      nextEndY = targetEndY;

      const loop1X = gapH(1) >= 48 ? stageW * 0.27 : Math.max(boxes[1].right + 34, stageW * 0.42);
      const loop1Y = gapH(1) >= 48 ? Math.max(gapY(1, 0.85), boxes[1].bottom + 76) : gapY(1, 0.50);
      const loop5X = gapH(5) >= 48 ? stageW * 0.28 : Math.max(boxes[5].right + 36, stageW * 0.43);
      const rightSwing3X = Math.min(stageW - 36, Math.max(stageW * 0.78, boxes[3].right + 140));
      const rightSwing7X = Math.min(stageW - 36, Math.max(stageW * 0.78, boxes[7].right + 140));
      const p10TurnY = boxes[9].bottom + 66;
      const midApproachX = Math.min(nextEndX - 42, Math.max(stageW * 0.46, (boxes[9].right + nextEndX) * 0.5));

      const waypoints = [
        { x: dx, y: y1 },
        { x: r01X3d4, y: boxes[0].top - padT(0) },
        { x: r01X3d4, y: boxes[0].bottom + padB(0) },
        ...(gapH(1) >= 48
          ? [
              { x: p02X, y: boxes[1].midY },
              { x: loop1X, y: loop1Y },
              { x: p03X, y: boxes[2].bottom + padB(2) }
            ]
          : [
              { x: p02X, y: boxes[1].midY },
              { x: loop1X, y: loop1Y },
              { x: p03X, y: boxes[2].midY },
              { x: p03X + 8, y: boxes[2].bottom + padB(2) }
            ]),
        { x: rightSwing3X, y: Math.max(boxes[2].bottom + 26, boxes[3].midY) },
        { x: Math.min(stageW * 0.48, boxes[4].left - 44), y: gapY(3, 0.56) },
        { x: p05X, y: boxes[4].midY },
        { x: p06X, y: boxes[5].midY },
        ...(gapH(5) >= 48
          ? [
              { x: p06X - 10, y: boxes[5].bottom + padB(5) },
              { x: loop5X, y: gapY(5, 0.50) }
            ]
          : [
              { x: loop5X, y: gapY(5, 0.50) }
            ]),
        { x: p07X, y: boxes[6].midY },
        { x: p07X + 10, y: boxes[6].bottom + Math.max(18, padB(6)) },
        { x: rightSwing7X, y: Math.max(boxes[6].bottom + 28, boxes[7].midY + 8) },
        { x: Math.min(stageW * 0.54, boxes[8].left - 44), y: gapY(7, 0.60) },
        { x: p09X, y: boxes[8].midY },
        { x: p10X + 22, y: boxes[9].midY },
        { x: p10X, y: boxes[9].bottom + 26 },
        { x: Math.max(stageW * 0.27, boxes[9].left + 110), y: p10TurnY },
        { x: midApproachX, y: Math.min(nextEndY - 64, p10TurnY + (nextEndY - p10TurnY) * 0.46) },
        { x: nextEndX, y: nextEndY }
      ];

      const tailSegs = catmullRomSegments(waypoints, true).slice(4);
      // Land vertically onto top center of #projectsTrailEnd with zero overshoot hook
      const finalSeg = tailSegs[tailSegs.length - 1];
      if (finalSeg) {
        finalSeg[2] = {
          x: nextEndX,
          y: nextEndY - Math.max(24, (nextEndY - finalSeg[0].y) * 0.52)
        };
      }
      const p02 = { x: p02X, y: boxes[1].midY };
      const loop1 = tailSegs[0][0];
      const lDepX = tailSegs[0][1].x - loop1.x;
      const lDepY = tailSegs[0][1].y - loop1.y;
      const lDepMag = Math.hypot(lDepX, lDepY) || 1;
      const lUnitX = lDepX / lDepMag;
      const lUnitY = Math.max(0.25, lDepY / lDepMag);

      // Smooth C1 entry from vertical wheel exit (dx, y1) past 01 -> 02 -> loop1
      const entryGuideY = Math.max(boxes[0].bottom + 6, p02.y - 120);
      const inDx = p02.x - dx;
      const inDy = Math.max(40, p02.y - entryGuideY);
      const inMag = Math.hypot(inDx, inDy) || 1;
      const tX = inDx / inMag;
      const tY = inDy / inMag;

      const directLen = Math.hypot(p02.x - dx, p02.y - y1);
      const turnSpanY = Math.max(36, loop1.y - p02.y);
      const hIn = Math.min(inMag * 0.85, directLen * 0.34);
      const hOut = Math.min((turnSpanY * 0.46) / Math.max(0.35, tY), Math.hypot(loop1.x - p02.x, turnSpanY) * 0.38);
      const hLoop = Math.min((turnSpanY * 0.38) / lUnitY, lDepMag);

      const segs = [
        [
          { x: dx, y: y1 },
          { x: dx, y: y1 + Math.min(directLen * 0.58, 340) },
          { x: p02.x - tX * hIn, y: p02.y - tY * hIn },
          p02
        ],
        [
          p02,
          { x: p02.x + tX * hOut, y: p02.y + tY * hOut },
          { x: loop1.x - lUnitX * hLoop, y: loop1.y - lUnitY * hLoop },
          loop1
        ],
        ...tailSegs
      ];

      curveD = ` ${segsToCurveCommands(segs)}`;
    }

    if (projectsTrailEnd) {
      projectsTrailEnd.style.left = `${(nextEndX - 32).toFixed(1)}px`;
      projectsTrailEnd.style.top = `${(nextEndY - 12).toFixed(1)}px`;
    }

    // Single continuous SVG path starting at the exact center of the 12 o'clock
    // #toolsActiveDiamond, running continuously behind the wheel (no cutout mask)
    // and out between wedges 10/09 into the Projects curve.
    const wheelScale = anchor.wheelCenter ? anchor.wheelCenter.outerR / 316 : (isMobile ? 0.58 : 1);
    const topX = anchor.wheelCenter ? anchor.wheelCenter.x : dx;
    const topY = anchor.wheelCenter ? anchor.wheelCenter.y - 365 * wheelScale : dy;
    stemSvgLen = 29;
    stemStageLen = Math.max(1, stemSvgLen * wheelScale);
    exitStageLen = Math.max(stemStageLen, (365 + 316) * wheelScale);

    // Match screen-space stroke width inside the scaled #toolsWheelSvg viewBox
    if (toolsStemGrey && toolsStemDark) {
      const targetPx = isMobile ? 6 : 8;
      const svgStrokeW = (targetPx / Math.max(0.25, wheelScale)).toFixed(2);
      const stemDash = `${stemSvgLen.toFixed(2)} ${stemSvgLen.toFixed(2)}`;
      toolsStemGrey.style.strokeWidth = `${svgStrokeW}px`;
      toolsStemDark.style.strokeWidth = `${svgStrokeW}px`;
      toolsStemGrey.style.strokeDasharray = stemDash;
      toolsStemDark.style.strokeDasharray = stemDash;
    }

    unifiedD = `M ${topX.toFixed(2)} ${topY.toFixed(2)} L ${dx.toFixed(2)} ${dy.toFixed(2)} L ${dx.toFixed(2)} ${y1.toFixed(2)}${curveD}`;
    trailGrey.setAttribute('d', unifiedD);
    trailDark.setAttribute('d', unifiedD);

    startX = topX;
    startY = topY;
    endX = nextEndX;
    endY = nextEndY;
    totalLen = trailGrey.getTotalLength();

    const dashValue = `${totalLen.toFixed(2)} ${totalLen.toFixed(2)}`;
    trailGrey.style.strokeDasharray = dashValue;
    trailDark.style.strokeDasharray = dashValue;

    const N = 260;
    samples = new Array(N + 1);
    for (let sIdx = 0; sIdx <= N; sIdx++) {
      const s = (totalLen * sIdx) / N;
      const pt = trailGrey.getPointAtLength(s);
      samples[sIdx] = { s, y: pt.y };
    }

    sync(true);
  }

  function computeTargets() {
    const sy = window.scrollY;
    const stemFrac = totalLen > 0 ? Math.max(0.008, Math.min(1, stemStageLen / totalLen)) : 0.02;

    if (window.innerWidth <= 900) {
      const slide04El = document.getElementById('slide-04');
      const vh = Math.max(1, window.innerHeight || 844);
      const stageTopDoc = stageEl.getBoundingClientRect().top + sy;
      const slide04TopDoc = slide04El ? (slide04El.getBoundingClientRect().top + sy) : (stageTopDoc - 660);
      const greyRevealScrollY = slide04TopDoc - vh * 0.45;
      const darkFollowScrollY = slide04TopDoc - vh * 0.12;

      if (sy < greyRevealScrollY) {
        targetDiamond = 1;
        targetGrey = 0;
        targetDark = 0;
        return;
      }

      targetDiamond = 1;
      targetGrey = 1;

      if (sy < darkFollowScrollY) {
        targetDark = 0;
        return;
      }

      const tipY = Math.max(startY, Math.min(endY, (sy + vh * 0.68) - stageTopDoc));
      const lenFrac = totalLen > 0 ? Math.max(0, Math.min(1, lenAtY(tipY) / totalLen)) : 0;
      targetDark = Math.max(stemFrac, lenFrac);
      return;
    }

    const runwayEndY = getRunwayEndY();
    const totalTools = getTotalTools();
    const step = getStep();

    // Choreographed separation (Wheel vs. Diamond+Trail):
    //   step 0..11 (tools 01..12)            -> diamond visible & static, grey: 0, dark: 0
    //   step 12 (imaginary tick 13)          -> wheel parked on 12/12, grey spawns 0 -> 1
    //   step 13 (imaginary tick 14 / endY)   -> wheel parked on 12/12, dark spawns top stem
    //   scrollY > runwayEndY + 2             -> dark follows scroll continuously down Slide 05
    if (sy > runwayEndY + 2) {
      const stageTopDoc = stageEl.getBoundingClientRect().top + sy;
      const endDocY = stageTopDoc + endY;
      const slide05EndScrollY = Math.max(runwayEndY + 1, endDocY - window.innerHeight * 0.88);
      const activeRange = Math.max(1, slide05EndScrollY - runwayEndY);
      const progress = Math.max(0, Math.min(1, (sy - runwayEndY) / activeRange));
      const tipY = startY + progress * (endY - startY);
      const lenFrac = totalLen > 0 ? Math.max(0, Math.min(1, lenAtY(tipY) / totalLen)) : progress;

      targetDiamond = 1;
      targetGrey = 1;
      targetDark = Math.max(stemFrac, lenFrac);
      return;
    }

    if (step >= totalTools + 1) {
      targetDiamond = 1;
      targetGrey = 1;
      targetDark = stemFrac;
      return;
    }

    if (step >= totalTools) {
      targetDiamond = 1;
      targetGrey = 1;
      targetDark = 0;
      return;
    }

    targetDiamond = 1;
    targetGrey = 0;
    targetDark = 0;
  }

  function greyProgressToLen(gp) {
    if (totalLen <= 0) return 0;
    const p = Math.max(0, Math.min(1, gp));
    const exitLen = Math.min(totalLen, exitStageLen);
    const stemLen = Math.min(exitLen, stemStageLen);

    if (p <= 0.22) {
      return (p / 0.22) * stemLen;
    }
    if (p <= 0.50) {
      return stemLen + ((p - 0.22) / 0.28) * (exitLen - stemLen);
    }
    return exitLen + ((p - 0.50) / 0.50) * (totalLen - exitLen);
  }

  function lenToGreyProgress(len) {
    if (totalLen <= 0) return 0;
    const clampedLen = Math.max(0, Math.min(totalLen, len));
    const exitLen = Math.min(totalLen, exitStageLen);
    const stemLen = Math.min(exitLen, stemStageLen);

    if (clampedLen <= stemLen) {
      return stemLen > 0 ? (clampedLen / stemLen) * 0.22 : 0.22;
    }
    if (clampedLen <= exitLen) {
      const span = exitLen - stemLen;
      return span > 0 ? 0.22 + ((clampedLen - stemLen) / span) * 0.28 : 0.50;
    }
    const span = totalLen - exitLen;
    return span > 0 ? 0.50 + ((clampedLen - exitLen) / span) * 0.50 : 1;
  }

  function applyVisuals() {
    if (totalLen <= 0) return;

    // Strict ordering invariants:
    // 1. Dark fill length never passes drawn grey track length
    // 2. Diamond remains visible whenever either trail has any drawn length
    const rawDarkLen = Math.max(0, Math.min(totalLen, darkAnim * totalLen));
    const minGreyProgress = lenToGreyProgress(rawDarkLen);
    const greyProgress = Math.max(0, Math.min(1, Math.max(greyAnim, minGreyProgress)));
    const drawnGreyLen = greyProgressToLen(greyProgress);
    const darkProgress = Math.max(0, Math.min(1, Math.min(rawDarkLen, drawnGreyLen) / totalLen));
    const diamondProgress = Math.max(0, Math.min(1, greyProgress > 0.004 ? 1 : diamondAnim));

    // Grey base track (piecewise stem -> behind wheel -> Slide 05 curve)
    trailGrey.style.strokeDashoffset = (totalLen - drawnGreyLen).toFixed(2);
    trailGrey.style.opacity = greyProgress > 0.002 ? '1' : '0';

    // Dark slate fill
    trailDark.style.strokeDashoffset = (totalLen * (1 - darkProgress)).toFixed(2);
    trailDark.style.opacity = darkProgress > 0.002 ? '1' : '0';

    // Above-wedge 12 o'clock stem (mirrors exact leading s=0..stemStageLen slice
    // above #activeWedgeShadow and underneath #toolsActiveDiamond)
    if (toolsStemGrey && toolsStemDark) {
      const stemGreyP = Math.max(0, Math.min(1, greyProgress / 0.22));
      const stemDarkP = Math.max(0, Math.min(1, (darkProgress * totalLen) / stemStageLen));
      toolsStemGrey.style.strokeDashoffset = (stemSvgLen * (1 - stemGreyP)).toFixed(2);
      toolsStemGrey.style.opacity = stemGreyP > 0.002 ? '1' : '0';
      toolsStemDark.style.strokeDashoffset = (stemSvgLen * (1 - stemDarkP)).toFixed(2);
      toolsStemDark.style.opacity = stemDarkP > 0.002 ? '1' : '0';
    }

    // Start diamond (legacy fallback only; single visible diamond lives in #toolsActiveDiamond)
    if (startDiamond) {
      const scale = 0.35 + 0.65 * diamondProgress;
      startDiamond.style.opacity = diamondProgress.toFixed(3);
      startDiamond.style.transform = `scale(${scale.toFixed(3)})`;
    }

    // Light project rows & barricade from the dark fill tip along the exact shared path
    const tipY = darkProgress > 0.002 ? yAtLen(darkProgress * totalLen) : startY;
    const isActive = darkProgress > 0.002;
    if (onProgressUpdate) {
      onProgressUpdate({
        isActive,
        tipY,
        darkProgress,
        greyProgress,
        diamondProgress,
        projTriggerY,
        endY
      });
    }
    if (projectsTrailEnd) {
      projectsTrailEnd.classList.toggle('is-lit', isActive && tipY >= endY - 5);
    }
  }

  function animate(now) {
    const ts = typeof now === 'number' ? now : performance.now();
    const dtSec = lastFrameTs ? Math.min(0.05, Math.max(0.004, (ts - lastFrameTs) / 1000)) : 1 / 60;
    lastFrameTs = ts;

    scrollSpeed *= Math.pow(0.08, dtSec);
    const speedMult = 1 + Math.min(3.5, scrollSpeed * 1.0); // 1.0x calm -> 4.5x flick
    const expLerp = (baseRate, mult, dt) => 1 - Math.pow(1 - baseRate, (dt * 60) * mult);

    let settled = true;

    // Diamond responds crisply (always visible alongside wheel)
    const dDiff = targetDiamond - diamondAnim;
    if (Math.abs(dDiff) > 0.003) {
      diamondAnim += dDiff * expLerp(0.28, speedMult, dtSec);
      settled = false;
    } else {
      diamondAnim = targetDiamond;
    }

    // Grey advances and retracts symmetrically with fixed-duration linear stepping
    // (~0.80 s calm, up to 2.5x fast flick) through the exact same piecewise stages:
    //   0.00 <-> 0.22 (stem), 0.22 <-> 0.50 (behind wheel), 0.50 <-> 1.00 (Slide 05 curve).
    const stemFrac = totalLen > 0 ? Math.max(0.008, Math.min(1, stemStageLen / totalLen)) : 0.02;
    const targetDarkLen = targetDark * totalLen;
    const stemGate = Math.max(0.015, stemFrac + 0.002);
    const canMoveGrey = targetGrey >= greyAnim || darkAnim <= stemGate;
    if (canMoveGrey) {
      const gDiff = targetGrey - greyAnim;
      if (Math.abs(gDiff) > 0.0005) {
        const urgentAdvance = targetDarkLen > greyProgressToLen(greyAnim);
        const greySpeedScale = Math.min(2.5, urgentAdvance ? Math.max(speedMult, 2.5) : speedMult);
        const greyStep = (dtSec / 0.80) * greySpeedScale;
        greyAnim = gDiff > 0
          ? Math.min(targetGrey, greyAnim + greyStep)
          : Math.max(targetGrey, greyAnim - greyStep);
        if (Math.abs(targetGrey - greyAnim) > 0.0005) {
          settled = false;
        } else {
          greyAnim = targetGrey;
        }
      } else {
        greyAnim = targetGrey;
      }
    } else {
      settled = false;
    }

    // Dark follows smoothly forward after grey leads; retracts cleanly into stem without lingering
    const requiredGreyForDark = Math.min(1, lenToGreyProgress(targetDarkLen) + 0.08);
    const canMoveDark = targetDark <= darkAnim || greyAnim >= requiredGreyForDark;
    if (canMoveDark) {
      const kDiff = targetDark - darkAnim;
      if (Math.abs(kDiff) > 0.002) {
        const darkMult = targetDark < darkAnim ? Math.max(speedMult, 2.2) : speedMult;
        darkAnim += kDiff * expLerp(0.14, darkMult, dtSec);
        settled = false;
      } else {
        darkAnim = targetDark;
      }
    } else {
      settled = false;
    }

    applyVisuals();

    if (!settled) {
      rafId = requestAnimationFrame(animate);
    } else {
      rafId = null;
      lastFrameTs = 0;
    }
  }

  function sync(immediate = false) {
    computeTargets();
    if (immediate || reducedQuery.matches) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastFrameTs = 0;
      }
      diamondAnim = targetDiamond;
      greyAnim = targetGrey;
      darkAnim = targetDark;
      applyVisuals();
      return;
    }
    if (!rafId) {
      rafId = requestAnimationFrame(animate);
    }
  }

  let lastScrollY = window.scrollY;
  let lastScrollTs = performance.now();
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const sy = window.scrollY;
    const dtMs = Math.max(8, Math.min(120, now - lastScrollTs));
    const instSpeed = Math.abs(sy - lastScrollY) / dtMs;
    scrollSpeed = Math.max(instSpeed, scrollSpeed * 0.72);
    lastScrollY = sy;
    lastScrollTs = now;
    sync(false);
  }, { passive: true });
  window.addEventListener('resize', rebuild);

  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => rebuild());
    ro.observe(stageEl);
  }

  rebuild();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      rebuild();
    });
  }

  const getMetrics = () => ({
    dx: startX,
    dy: startY,
    endX,
    endY,
    totalLen,
    stemStageLen,
    exitStageLen: Math.min(totalLen, exitStageLen),
    diamondAnim,
    greyAnim,
    darkAnim,
    drawnGreyLen: greyProgressToLen(Math.max(0, Math.min(1, Math.max(greyAnim, lenToGreyProgress(Math.max(0, Math.min(totalLen, darkAnim * totalLen))))))),
    targetDiamond,
    targetGrey,
    targetDark,
    pathD: unifiedD,
    greyDashoffset: parseFloat(trailGrey.style.strokeDashoffset || '0'),
    darkDashoffset: parseFloat(trailDark.style.strokeDashoffset || '0'),
    barricadeLit: Boolean(projectsTrailEnd && projectsTrailEnd.classList.contains('is-lit'))
  });

  window.__unifiedTrail = {
    rebuild,
    sync,
    getPathD: () => unifiedD,
    getTotalLength: () => totalLen,
    getMetrics
  };

  return {
    rebuild,
    sync,
    getMetrics
  };
}
