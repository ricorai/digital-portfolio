/* ==========================================================================
   Adaptive Topographic Wallpaper (bg-1.webp, Whisper Site-Ready)
   Locked Layer 0: single pre-rendered WebP backdrop with zero <canvas> redraws.
   ========================================================================== */

const BG_1_SRC = new URL('../assets/bg-1.webp', import.meta.url).href;
const BG_1_WORLD_H = 8591;
const BG_1_REF_WORLD_H = 7898;
const REF_STOPS = [0, 900, 1800, 2700, 5723, 8018, 8918, 9818];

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

  let lastRenderW = 0;
  let lastStageH = 0;
  let lastRunwayH = 0;
  let lastNonS3PinStart = -1;
  let lastNonS3DocH = 0;

  let basePinStart = 0;
  let lastAppliedPinStart = -1;
  let curStageH = 0;
  let curRunwayH = 0;
  let topClipEl = null;
  let bgRunwayEl = null;
  let pinEl = null;
  let pinImgEl = null;
  let bottomBandEl = null;
  let bottomImgEl = null;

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
    const expStage = s3.querySelector('.exp-stage');
    const acc = document.getElementById('expAccordion');
    if (!expStage || !acc) return s3.offsetHeight;
    const stageStyle = getComputedStyle(expStage);
    const padTop = parseFloat(stageStyle.paddingTop) || 0;
    const padBot = parseFloat(stageStyle.paddingBottom) || 0;
    const stageGap = parseFloat(stageStyle.rowGap || stageStyle.gap) || 0;
    const head = expStage.querySelector('.section-head-split');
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
      docH,
      extraS3H,
      maxWorldH,
      boxes
    };
  }

  function createBgImg(worldOffsetY, imgH) {
    const img = document.createElement('img');
    img.className = 'bg-1-layer';
    img.src = BG_1_SRC;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.draggable = false;
    img.decoding = 'async';
    img.style.top = `${-worldOffsetY}px`;
    img.style.height = `${imgH}px`;
    return img;
  }

  function applyShift(curPinStartOverride) {
    if (!topClipEl && !bgRunwayEl && !bottomBandEl) return;
    const curPinStart = typeof curPinStartOverride === 'number'
      ? curPinStartOverride
      : (runway && stage ? Math.round(getDocOffset(runway)) : 0);
    if (curPinStart === lastAppliedPinStart) return;
    lastAppliedPinStart = curPinStart;
    if (topClipEl) {
      topClipEl.style.height = `${Math.max(0, curPinStart + 16)}px`;
    }
    if (bgRunwayEl) {
      bgRunwayEl.style.top = `${curPinStart}px`;
      bgRunwayEl.style.transform = '';
    }
    if (pinEl) {
      pinEl.style.top = '';
    }
    if (pinImgEl) {
      pinImgEl.style.top = `${-curPinStart}px`;
    }
    if (bottomBandEl) {
      bottomBandEl.style.top = `${Math.max(0, curPinStart + curRunwayH - 16)}px`;
      bottomBandEl.style.transform = '';
    }
    if (bottomImgEl) {
      bottomImgEl.style.top = `${-Math.max(0, curPinStart + curStageH - 16)}px`;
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
      stageH === lastStageH &&
      runwayH === lastRunwayH &&
      Math.abs(nonS3PinStart - lastNonS3PinStart) <= 2 &&
      Math.abs(nonS3DocH - lastNonS3DocH) <= 2
    ) {
      applyShift(pinStart);
      return;
    }
    lastRenderW = m.hostW;
    lastStageH = stageH;
    lastRunwayH = runwayH;
    lastNonS3PinStart = nonS3PinStart;
    lastNonS3DocH = nonS3DocH;
    basePinStart = pinStart;
    lastAppliedPinStart = pinStart;

    const pinSpan = Math.max(0, runwayH - stageH);
    const curWorldH = Math.max(1, m.docH - pinSpan);
    const scaleY = curWorldH / BG_1_REF_WORLD_H;
    const imgH = Math.max(Math.ceil(BG_1_WORLD_H * scaleY), Math.ceil(m.maxWorldH - pinSpan));

    curStageH = stageH;
    curRunwayH = runwayH;
    topClipEl = null;
    bgRunwayEl = null;
    pinEl = null;
    pinImgEl = null;
    bottomBandEl = null;
    bottomImgEl = null;
    host.innerHTML = '';

    if (runway && stage && pinSpan > 0) {
      const topClip = document.createElement('div');
      topClip.className = 'canvas-bg-top-clip';
      topClip.setAttribute('aria-hidden', 'true');
      topClip.style.height = `${Math.max(0, pinStart + 16)}px`;
      topClip.appendChild(createBgImg(0, imgH));
      host.appendChild(topClip);
      topClipEl = topClip;

      const bgRunway = document.createElement('div');
      bgRunway.className = 'tools-bg-runway';
      bgRunway.style.top = `${pinStart}px`;
      bgRunway.style.height = `${runwayH}px`;
      const pin = document.createElement('div');
      pin.id = 'toolsBgPin';
      pin.className = 'tools-bg-pin';
      pin.style.height = `${stageH}px`;
      pin.setAttribute('aria-hidden', 'true');
      const pinImg = createBgImg(pinStart, imgH);
      pin.appendChild(pinImg);
      bgRunway.appendChild(pin);
      host.appendChild(bgRunway);
      bgRunwayEl = bgRunway;
      pinEl = pin;
      pinImgEl = pinImg;

      const bottomDocStart = Math.max(0, pinStart + runwayH - 16);
      const bottomWorldStart = Math.max(0, pinStart + stageH - 16);
      const bottomBandH = Math.max(0, m.maxWorldH - bottomDocStart);
      const bottomBand = document.createElement('div');
      bottomBand.className = 'canvas-bg-bottom-band';
      bottomBand.setAttribute('aria-hidden', 'true');
      bottomBand.style.top = `${bottomDocStart}px`;
      bottomBand.style.height = `${bottomBandH}px`;
      const bottomImg = createBgImg(bottomWorldStart, imgH);
      bottomBand.appendChild(bottomImg);
      host.appendChild(bottomBand);
      bottomBandEl = bottomBand;
      bottomImgEl = bottomImg;
    } else {
      host.appendChild(createBgImg(0, imgH));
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
    document.fonts.ready.then(() => render(false));
  }

  return {
    sync: () => render(false),
    syncAnchors: () => applyShift()
  };
}
