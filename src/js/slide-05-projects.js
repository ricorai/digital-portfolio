import { PROJECTS } from '../data/projects.js?v=22';

export function initSlide05Projects({ reduced, getUnpinnedDiamondVertexInStage, getToolsRunwayEndY } = {}) {
  const reducedQuery = reduced || window.matchMedia('(prefers-reduced-motion: reduce)');
  const getRunwayEndY = getToolsRunwayEndY || (() => 0);

  const slide05 = document.getElementById('slide-05');
  const projectsTrailStage = document.getElementById('projectsTrailStage');
  const projectsTrailSvg = document.getElementById('projectsTrailSvg');
  const projectsTrailGhost = document.getElementById('projectsTrailGhost');
  const projectsTrailActive = document.getElementById('projectsTrailActive');
  const projectsTrailMask = document.getElementById('projectsTrailMask');
  const projectsTrailMaskPath = document.getElementById('projectsTrailMaskPath');
  const projectsList = document.getElementById('projectsList');
  const projectsTrailEnd = document.getElementById('projectsTrailEnd');

  const projectModal = document.getElementById('projectModal');
  const projectModalClose = document.getElementById('projectModalClose');
  const projectModalKicker = document.getElementById('projectModalKicker');
  const projectModalTitle = document.getElementById('projectModalTitle');
  const projectModalStatus = document.getElementById('projectModalStatus');
  const projectModalSpecs = document.getElementById('projectModalSpecs');
  const projectModalProblem = document.getElementById('projectModalProblem');
  const projectModalBuilt = document.getElementById('projectModalBuilt');
  const projectModalOutcome = document.getElementById('projectModalOutcome');
  const projectModalActionSlot = document.getElementById('projectModalActionSlot');

  const isProjectModalOpen = () => Boolean(projectModal && projectModal.classList.contains('is-open'));

  if (!slide05 || !projectsTrailStage || !projectsTrailSvg || !projectsTrailGhost || !projectsTrailActive || !projectsTrailMaskPath || !projectsList) {
    return {
      syncProjectsTrail: () => {},
      isProjectModalOpen
    };
  }

  const projRows = [];
  const projItems = [];
  let projTriggerY = [];
  let lastFocusedTrigger = null;

  const trailState = {
    totalLen: 0,
    dx: 0,
    dy: 0,
    dropEndY: 0,
    firstRowY: 0,
    endX: 0,
    endY: 1000,
    samples: [],
    currentTipY: 0,
    targetTipY: 0,
    ghostVisible: false,
    unlocked: false,
    rafId: null
  };

  // Render 10 alternating milestones across 3 editorial pages (4, 4, 2)
  function renderProjects() {
    projectsList.innerHTML = '';
    projRows.length = 0;
    projItems.length = 0;

    const pages = [
      document.createElement('div'),
      document.createElement('div'),
      document.createElement('div')
    ];
    pages.forEach((p, idx) => {
      p.className = `proj-page proj-page--p${idx + 1}`;
      projectsList.appendChild(p);
    });

    PROJECTS.forEach((item, idx) => {
      const pageIdx = Math.floor(idx / 4);
      const isOddItem = idx % 2 === 0; // 01, 03, 05, 07, 09, 11 -> RIGHT; 02, 04, ... -> LEFT

      const row = document.createElement('div');
      row.className = `proj-row ${isOddItem ? 'proj-row--right' : 'proj-row--left'}`;
      row.setAttribute('data-idx', String(idx));

      const statusKey = (item.status || 'BUILT').toLowerCase();
      const metaHtml = item.meta.replace(/\s\/\s/g, ' <span class="proj-meta-sep" aria-hidden="true">/</span> ');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'proj-item';
      btn.setAttribute('data-project-num', item.num);
      btn.setAttribute('aria-label', `${item.title} / ${item.status} / ${item.category} / Open case study`);
      btn.innerHTML =
        `<span class="proj-num">${item.num}</span>` +
        `<span class="proj-body">` +
          `<span class="proj-title-row">` +
            `<span class="proj-title">${item.title}<span class="proj-arrow" aria-hidden="true">&#8599;</span></span>` +
            `<span class="proj-status proj-status--${statusKey}"><span class="proj-status-dot" aria-hidden="true"></span>${item.status}</span>` +
          `</span>` +
          `<span class="proj-meta">${metaHtml}</span>` +
          `<span class="proj-impact">${item.impact}</span>` +
        `</span>`;

      btn.addEventListener('click', () => {
        lastFocusedTrigger = btn;
        openProjectModal(item);
      });

      row.appendChild(btn);
      pages[pageIdx].appendChild(row);
      projRows.push(row);
      projItems.push(btn);
    });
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

  function connectArcToEnd(circle, endPt) {
    const vx = endPt.x - circle.cx;
    const vy = endPt.y - circle.cy;
    const D = Math.hypot(vx, vy) || 1;
    const beta = Math.atan2(vy, vx * circle.dir);
    const ratio = Math.max(-0.99, Math.min(0.99, circle.r / D));
    const phi = beta - Math.acos(ratio);
    const pExit = {
      x: circle.cx + circle.dir * circle.r * Math.cos(phi),
      y: circle.cy + circle.r * Math.sin(phi)
    };
    const t = { tx: -circle.dir * Math.sin(phi), ty: Math.cos(phi) };
    const hArc = (4 / 3) * Math.tan(phi / 4) * circle.r;
    const L = Math.hypot(endPt.x - pExit.x, endPt.y - pExit.y);
    return [
      [
        { x: circle.cx + circle.dir * circle.r, y: circle.cy },
        { x: circle.cx + circle.dir * circle.r, y: circle.cy + hArc },
        { x: pExit.x - t.tx * hArc, y: pExit.y - t.ty * hArc },
        pExit
      ],
      [
        pExit,
        { x: pExit.x + t.tx * (L / 3), y: pExit.y + t.ty * (L / 3) },
        { x: endPt.x - t.tx * (L / 3), y: endPt.y - t.ty * (L / 3) },
        endPt
      ]
    ];
  }

  function segsToCurveCommands(segs) {
    return segs.map((s) =>
      `C ${s[1].x.toFixed(2)} ${s[1].y.toFixed(2)}, ${s[2].x.toFixed(2)} ${s[2].y.toFixed(2)}, ${s[3].x.toFixed(2)} ${s[3].y.toFixed(2)}`
    ).join(' ');
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function buildCalligraphicRibbonPath(centerPathEl, isMobile, startHalfW, dropLen = 68) {
    const L = centerPathEl.getTotalLength();
    if (!(L > 1)) return '';

    const N = 220;
    const ds = L / N;
    const pts = new Array(N + 1);
    for (let i = 0; i <= N; i++) {
      pts[i] = centerPathEl.getPointAtLength((L * i) / N);
    }

    const tangents = new Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const pPrev = pts[Math.max(0, i - 1)];
      const pNext = pts[Math.min(N, i + 1)];
      const vx = pNext.x - pPrev.x;
      const vy = pNext.y - pPrev.y;
      const mag = Math.hypot(vx, vy) || 1;
      tangents[i] = { tx: vx / mag, ty: vy / mag };
    }

    const leftPts = new Array(N + 1);
    const rightPts = new Array(N + 1);
    const wMin = isMobile ? 1.0 : 1.2;
    const wMax = isMobile ? 2.4 : 3.8;
    const wStart = startHalfW > 0 ? startHalfW : (isMobile ? 3.2 : 5.5);
    const wEnd = isMobile ? 0.75 : 0.8;
    const holdEnd = dropLen * 0.85;
    const taperEnd = dropLen + 110;

    for (let i = 0; i <= N; i++) {
      const { tx, ty } = tangents[i];
      const nx = -ty;
      const ny = tx;
      const s = (L * i) / N;
      const t = i / N;

      const vertBias = Math.pow(Math.abs(ty), 1.4);
      let w = wMin + (wMax - wMin) * vertBias;

      if (s <= holdEnd) {
        w = wStart;
      } else if (s < taperEnd) {
        w = wStart + (w - wStart) * smoothstep(holdEnd, taperEnd, s);
      }
      if (t > 0.92) {
        const endEase = 1 - smoothstep(0.92, 1.0, t);
        w = wEnd + (w - wEnd) * endEase;
      }

      // Prevent inner-edge foldover on tight switchback hairpins
      if (i > 0 && i < N) {
        const tPrev = tangents[i - 1];
        const tNext = tangents[i + 1];
        const dot = Math.max(-1, Math.min(1, tPrev.tx * tNext.tx + tPrev.ty * tNext.ty));
        const dTheta = Math.acos(dot);
        if (dTheta > 0.015) {
          const radius = (2 * ds) / dTheta;
          w = Math.min(w, radius * 0.65);
        }
      }

      leftPts[i] = { x: pts[i].x + nx * w, y: pts[i].y + ny * w };
      rightPts[i] = { x: pts[i].x - nx * w, y: pts[i].y - ny * w };
    }

    const d = [
      `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`,
      `L ${leftPts[0].x.toFixed(2)} ${leftPts[0].y.toFixed(2)}`
    ];

    for (let i = 0; i < N; i++) {
      const cur = leftPts[i];
      const nxt = leftPts[i + 1];
      const mx = (cur.x + nxt.x) * 0.5;
      const my = (cur.y + nxt.y) * 0.5;
      d.push(`Q ${cur.x.toFixed(2)} ${cur.y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`);
    }
    d.push(`L ${leftPts[N].x.toFixed(2)} ${leftPts[N].y.toFixed(2)}`);
    d.push(`L ${pts[N].x.toFixed(2)} ${pts[N].y.toFixed(2)}`);
    d.push(`L ${rightPts[N].x.toFixed(2)} ${rightPts[N].y.toFixed(2)}`);

    for (let i = N; i > 0; i--) {
      const cur = rightPts[i];
      const nxt = rightPts[i - 1];
      const mx = (cur.x + nxt.x) * 0.5;
      const my = (cur.y + nxt.y) * 0.5;
      d.push(`Q ${cur.x.toFixed(2)} ${cur.y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`);
    }
    d.push(`L ${rightPts[0].x.toFixed(2)} ${rightPts[0].y.toFixed(2)}`);
    d.push('Z');
    return d.join(' ');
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

  function rebuildTrailPath() {
    if (projRows.length === 0) return;

    const deckWrap = document.querySelector('.deck-wrap') || document.body;
    const stagePos = getOffsetInAncestor(projectsTrailStage, deckWrap);
    const stageW = projectsTrailStage.clientWidth || projectsTrailStage.offsetWidth;
    const stageH = projectsTrailStage.offsetHeight || projectsTrailStage.clientHeight;
    const isMobile = window.innerWidth <= 820;

    projectsTrailSvg.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
    projectsTrailSvg.setAttribute('width', String(stageW));
    projectsTrailSvg.setAttribute('height', String(stageH));

    const { dx, dy, startHalfW, wheelCenter } = getUnpinnedDiamondVertexInStage
      ? getUnpinnedDiamondVertexInStage(projectsTrailStage, projectsTrailStage)
      : { dx: stageW * 0.72, dy: -24, startHalfW: isMobile ? 3.2 : 5.5, wheelCenter: null };

    const boxes = projItems.map((el, idx) => {
      const b = getOffsetInAncestor(el, projectsTrailStage);
      const rb = getOffsetInAncestor(projRows[idx], projectsTrailStage);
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
    const dropLen = Math.min(68, Math.max(36, (firstRowY - dy) * 0.36));
    const y1 = dy + dropLen;

    let curveD = '';
    let endX = 0;
    let endY = lastRowY;

    if (isMobile) {
      const laneX = 34;
      const firstGutterX = laneX - 4;
      const minClearY = wheelCenter ? wheelCenter.y + wheelCenter.outerR + 22 : y1 + 120;
      const mSpan = Math.max(180, firstRowY - y1);
      const rMobile = Math.min(115, Math.max(82, mSpan * 0.34));
      const cStart = { cx: dx - rMobile, cy: y1, r: rMobile, dir: +1 };
      const cLane0 = { cx: firstGutterX + rMobile, cy: Math.max(projTriggerY[0], minClearY), r: rMobile, dir: -1 };
      const entrySegs = connectArcToArc(cStart, cLane0);

      const lanePts = [];
      for (let m = 0; m < projTriggerY.length; m++) {
        const mOffset = m % 2 === 0 ? -4 : 4;
        lanePts.push({ x: laneX + mOffset, y: projTriggerY[m] });
      }
      endX = laneX + 18;
      endY = Math.min(stageH - 64, Math.max(lastRowY + 76, boxes[9].bottom + 46));
      lanePts.push({ x: endX, y: Math.max(boxes[9].bottom + 24, endY - 22) });
      lanePts.push({ x: endX, y: endY });
      const gutterSegs = catmullRomSegments(lanePts, true);
      curveD = ` ${segsToCurveCommands([...entrySegs, ...gutterSegs])}`;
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
      endX = targetEndX;
      endY = targetEndY;

      const loop1X = gapH(1) >= 48 ? stageW * 0.27 : Math.max(boxes[1].right + 34, stageW * 0.42);
      const loop5X = gapH(5) >= 48 ? stageW * 0.28 : Math.max(boxes[5].right + 36, stageW * 0.43);
      const rightSwing3X = Math.min(stageW - 36, Math.max(stageW * 0.78, boxes[3].right + 140));
      const rightSwing7X = Math.min(stageW - 36, Math.max(stageW * 0.78, boxes[7].right + 140));
      const p10TurnY = boxes[9].bottom + 66;
      const midApproachX = Math.min(endX - 42, Math.max(stageW * 0.46, (boxes[9].right + endX) * 0.5));

      const waypoints = [
        { x: dx, y: y1 },
        { x: r01X3d4, y: boxes[0].top - padT(0) },
        { x: r01X3d4, y: boxes[0].bottom + padB(0) },
        ...(gapH(1) >= 48
          ? [
              { x: p02X, y: boxes[1].bottom + padB(1) },
              { x: loop1X, y: gapY(1, 0.52) },
              { x: p03X, y: boxes[2].bottom + padB(2) }
            ]
          : [
              { x: p02X, y: boxes[1].midY },
              { x: loop1X, y: gapY(1, 0.50) },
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
        { x: midApproachX, y: Math.min(endY - 64, p10TurnY + (endY - p10TurnY) * 0.46) },
        { x: endX, y: endY }
      ];

      // Keep smooth sweeping top entry around 01 heading left toward 02,
      // then join cleanly with matching tangent into 02-10 organic switchbacks.
      const r01X = Math.min(stageW - 32, Math.max(dx + 14, stageW * 0.805, boxes[0].right + 54));
      const y0 = boxes[0].midY;
      const dy0 = Math.max(80, y0 - y1);
      const c0 = { cx: r01X - 92, cy: y0, r: 92, dir: +1 };

      const tailSegs = catmullRomSegments(waypoints, true).slice(3);
      // Land vertically onto top center of #projectsTrailEnd with zero overshoot hook
      const finalSeg = tailSegs[tailSegs.length - 1];
      if (finalSeg) {
        finalSeg[2] = {
          x: endX,
          y: endY - Math.max(24, (endY - finalSeg[0].y) * 0.52)
        };
      }
      const p02 = tailSegs[0][0];
      const tDepX = tailSegs[0][1].x - p02.x;
      const tDepY = tailSegs[0][1].y - p02.y;
      const tDepMag = Math.hypot(tDepX, tDepY) || 1;

      const joinSegs = connectArcToEnd(c0, p02);
      const lastJoin = joinSegs[joinSegs.length - 1];
      const joinLen = Math.hypot(lastJoin[3].x - lastJoin[0].x, lastJoin[3].y - lastJoin[0].y);
      lastJoin[2] = {
        x: p02.x - (tDepX / tDepMag) * (joinLen / 3),
        y: p02.y - (tDepY / tDepMag) * (joinLen / 3)
      };

      const segs = [
        [
          { x: dx, y: y1 },
          { x: dx, y: y1 + Math.min(dy0 * 0.44, 240) },
          { x: r01X, y: y0 - Math.min(dy0 * 0.44, 110) },
          { x: r01X, y: y0 }
        ],
        ...joinSegs,
        ...tailSegs
      ];

      curveD = ` ${segsToCurveCommands(segs)}`;
    }

    if (projectsTrailMask) {
      const maskY = Math.floor(Math.min(-800, dy - 160));
      const maskBottom = Math.ceil(Math.max(stageH, endY) + 400);
      projectsTrailMask.setAttribute('x', '-200');
      projectsTrailMask.setAttribute('y', String(maskY));
      projectsTrailMask.setAttribute('width', String(Math.ceil(stageW + 400)));
      projectsTrailMask.setAttribute('height', String(maskBottom - maskY));
    }

    if (projectsTrailEnd) {
      projectsTrailEnd.style.left = `${(endX - 32).toFixed(1)}px`;
      projectsTrailEnd.style.top = `${(endY - 12).toFixed(1)}px`;
    }

    const centerD = `M ${dx.toFixed(2)} ${dy.toFixed(2)} L ${dx.toFixed(2)} ${y1.toFixed(2)}${curveD}`;
    projectsTrailMaskPath.setAttribute('d', centerD);

    const ribbonD = buildCalligraphicRibbonPath(projectsTrailMaskPath, isMobile, startHalfW, dropLen);
    projectsTrailGhost.setAttribute('d', ribbonD);
    projectsTrailActive.setAttribute('d', ribbonD);

    const L = projectsTrailMaskPath.getTotalLength();
    trailState.totalLen = L;
    trailState.dx = dx;
    trailState.dy = dy;
    trailState.dropEndY = y1;
    trailState.firstRowY = firstRowY;
    trailState.endX = endX;
    trailState.endY = endY;

    const N = 260;
    const samples = new Array(N + 1);
    for (let sIdx = 0; sIdx <= N; sIdx++) {
      const s = (L * sIdx) / N;
      const pt = projectsTrailMaskPath.getPointAtLength(s);
      samples[sIdx] = { s, y: pt.y };
    }
    trailState.samples = samples;

    syncProjectsTrail(true);
  }

  function lenAtY(targetY) {
    const samples = trailState.samples;
    const n = samples.length;
    if (n === 0) return 0;
    if (targetY <= samples[0].y) return 0;
    if (targetY >= samples[n - 1].y) return trailState.totalLen;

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

  function computeTrailTarget() {
    const runwayEndY = getRunwayEndY();
    const ghostFlag = window.__toolsWheel ? window.__toolsWheel.isGhostRevealed() : true;
    const ghostVisible = window.scrollY >= runwayEndY - 3 && (ghostFlag || window.scrollY > runwayEndY + 2);
    trailState.ghostVisible = ghostVisible;

    const stageTopDoc = projectsTrailStage.getBoundingClientRect().top + window.scrollY;
    const endDocY = stageTopDoc + trailState.endY;
    const slide05EndScrollY = Math.max(runwayEndY + 1, endDocY - window.innerHeight * 0.88);
    const activeRange = Math.max(1, slide05EndScrollY - runwayEndY);
    const progress = window.scrollY > runwayEndY + 2
      ? Math.max(0, Math.min(1, (window.scrollY - runwayEndY) / activeRange))
      : 0;
    const unlocked = progress > 0.002;
    trailState.unlocked = unlocked;

    if (!unlocked) {
      trailState.targetTipY = trailState.dy;
      return;
    }
    trailState.targetTipY = trailState.dy + progress * (trailState.endY - trailState.dy);
  }

  function renderTrailAtY(tipY) {
    const L = trailState.totalLen;
    const runwayEndY = getRunwayEndY();
    const trailParked = window.scrollY >= runwayEndY - 3;
    const ghostFlag = window.__toolsWheel ? window.__toolsWheel.isGhostRevealed() : true;
    const ghostVisible = Boolean(trailState.ghostVisible) && trailParked && (ghostFlag || window.scrollY > runwayEndY + 2);

    if (projectsTrailGhost) {
      if (!trailParked) {
        projectsTrailGhost.classList.remove('is-ghost-visible', 'is-ghost-parked');
      } else {
        projectsTrailGhost.classList.add('is-ghost-parked');
        projectsTrailGhost.classList.toggle('is-ghost-visible', ghostVisible);
      }
    }
    if (L <= 0) return;

    projectsTrailMaskPath.style.strokeDasharray = `${L.toFixed(2)} ${L.toFixed(2)}`;

    if (!trailState.unlocked) {
      projectsTrailMaskPath.style.strokeDashoffset = L.toFixed(2);
      projectsTrailActive.classList.remove('is-active-visible');
      projItems.forEach((btn) => btn.classList.remove('is-lit'));
      if (projectsTrailEnd) projectsTrailEnd.classList.remove('is-lit');
      return;
    }

    const drawnLen = lenAtY(tipY);
    const activeVisible = window.scrollY > runwayEndY + 1 && drawnLen > 0.1;
    projectsTrailMaskPath.style.strokeDashoffset = Math.max(0, L - drawnLen).toFixed(2);
    projectsTrailActive.classList.toggle('is-active-visible', activeVisible);

    for (let i = 0; i < projItems.length; i++) {
      const lit = tipY >= projTriggerY[i] - 8;
      projItems[i].classList.toggle('is-lit', lit);
    }
    if (projectsTrailEnd) {
      projectsTrailEnd.classList.toggle('is-lit', tipY >= trailState.endY - 5);
    }
  }

  function tickTrail() {
    if (!trailState.unlocked || reducedQuery.matches) {
      trailState.currentTipY = trailState.targetTipY;
      renderTrailAtY(trailState.currentTipY);
      trailState.rafId = null;
      return;
    }
    const diff = trailState.targetTipY - trailState.currentTipY;
    if (Math.abs(diff) < 0.45) {
      trailState.currentTipY = trailState.targetTipY;
      renderTrailAtY(trailState.currentTipY);
      trailState.rafId = null;
      return;
    }
    trailState.currentTipY += diff * 0.18;
    renderTrailAtY(trailState.currentTipY);
    trailState.rafId = requestAnimationFrame(tickTrail);
  }

  function syncProjectsTrail(immediate = false) {
    computeTrailTarget();
    if (immediate || reducedQuery.matches || !trailState.unlocked) {
      if (trailState.rafId) {
        cancelAnimationFrame(trailState.rafId);
        trailState.rafId = null;
      }
      trailState.currentTipY = trailState.targetTipY;
      renderTrailAtY(trailState.currentTipY);
      return;
    }
    if (!trailState.rafId) {
      trailState.rafId = requestAnimationFrame(tickTrail);
    }
  }

  function appendModalSpec(container, label, value) {
    if (!container || !value) return;
    const row = document.createElement('div');
    row.className = 'project-modal-spec';

    const dt = document.createElement('dt');
    dt.className = 'project-modal-spec-label';
    dt.textContent = label;

    const dd = document.createElement('dd');
    dd.className = 'project-modal-spec-val';
    dd.textContent = value;

    row.append(dt, dd);
    container.appendChild(row);
  }

  function createPillCta(href, label, isSecondary = false) {
    const link = document.createElement('a');
    link.className = isSecondary ? 'project-modal-cta project-modal-cta--secondary' : 'project-modal-cta';
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const textSpan = document.createElement('span');
    textSpan.className = 'project-modal-cta-label';
    textSpan.textContent = label;

    const badge = document.createElement('span');
    badge.className = 'project-modal-cta-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML =
      '<svg class="project-modal-cta-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M6.5 13.5 13.5 6.5" />' +
        '<path d="M7.5 6.5h6v6" />' +
      '</svg>';

    link.append(textSpan, badge);
    return link;
  }

  // Accessible Case Drawer Modal
  function openProjectModal(item) {
    if (!projectModal) return;
    const statusKey = (item.status || 'BUILT').toLowerCase();
    projectModalKicker.textContent = `${item.num} / ${item.category}`;
    projectModalTitle.textContent = item.title;
    if (projectModalStatus) {
      projectModalStatus.className = `proj-status proj-status--${statusKey} project-modal-status`;
      projectModalStatus.innerHTML = `<span class="proj-status-dot" aria-hidden="true"></span>${item.status}`;
    }

    if (projectModalSpecs) {
      projectModalSpecs.innerHTML = '';
      appendModalSpec(projectModalSpecs, 'Date', item.date);
      appendModalSpec(projectModalSpecs, 'Footprint', item.footprint);
      appendModalSpec(projectModalSpecs, 'Build Time', item.buildTime);
      if (item.domain) {
        appendModalSpec(projectModalSpecs, 'Domain', item.domain);
      }
      if (item.repository) {
        appendModalSpec(projectModalSpecs, 'Repository', item.repository);
      } else if (!item.domain) {
        appendModalSpec(projectModalSpecs, 'Availability', item.availability || item.note || 'Local archive / Revisit-ready');
      }
    }

    projectModalProblem.textContent = item.problem;
    projectModalBuilt.textContent = item.built;
    projectModalOutcome.textContent = item.outcome;

    projectModalActionSlot.innerHTML = '';

    if (item.url) {
      const primaryLabel = item.linkLabel || (item.url.includes('github.com') ? 'View on GitHub' : 'Visit Live Site');
      projectModalActionSlot.appendChild(createPillCta(item.url, primaryLabel, false));
    }

    if (item.secondaryUrl) {
      projectModalActionSlot.appendChild(createPillCta(item.secondaryUrl, item.secondaryLabel || 'Compare', true));
    }

    if (!item.url) {
      const note = document.createElement('span');
      note.className = 'project-modal-local-note';
      note.textContent = item.note || item.availability || 'Local archive / Revisit-ready';
      projectModalActionSlot.appendChild(note);
    }

    projectModal.classList.add('is-open');
    projectModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (projectModalClose) projectModalClose.focus();
  }

  function closeProjectModal() {
    if (!projectModal || !projectModal.classList.contains('is-open')) return;
    projectModal.classList.remove('is-open');
    projectModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedTrigger) {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  if (projectModalClose) {
    projectModalClose.addEventListener('click', closeProjectModal);
  }
  if (projectModal) {
    projectModal.addEventListener('click', (e) => {
      if (e.target === projectModal) closeProjectModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeProjectModal();
  });

  let lastTrailScrollY = window.scrollY;
  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    const isInstantJump = Math.abs(sy - lastTrailScrollY) > window.innerHeight * 1.4;
    lastTrailScrollY = sy;
    syncProjectsTrail(isInstantJump);
  }, { passive: true });
  window.addEventListener('resize', rebuildTrailPath);

  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => rebuildTrailPath());
    ro.observe(projectsTrailStage);
  }

  renderProjects();
  rebuildTrailPath();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      rebuildTrailPath();
    });
  }

  window.__projectsTrail = {
    rebuild: rebuildTrailPath,
    sync: syncProjectsTrail,
    getMetrics: () => ({
      dx: trailState.dx,
      dy: trailState.dy,
      endX: trailState.endX,
      endY: trailState.endY,
      totalLen: trailState.totalLen,
      ghostVisible: trailState.ghostVisible,
      unlocked: trailState.unlocked,
      litCount: projItems.filter((b) => b.classList.contains('is-lit')).length,
      barricadeLit: Boolean(projectsTrailEnd && projectsTrailEnd.classList.contains('is-lit')),
      dashoffset: parseFloat(projectsTrailMaskPath.style.strokeDashoffset || '0')
    })
  };

  return {
    syncProjectsTrail,
    isProjectModalOpen
  };
}
