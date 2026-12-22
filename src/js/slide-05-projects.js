import { PROJECTS } from '../data/projects.js?v=portfolio-v4-31';

export function initSlide05Projects() {
  const slide05 = document.getElementById('slide-05');
  const projectsList = document.getElementById('projectsList');

  const projRows = [];
  const projItems = [];

  if (!slide05 || !projectsList) {
    return {
      getProjectAnchors: () => ({ projRows, projItems }),
      updateLitState: () => {}
    };
  }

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
      const isOddItem = idx % 2 === 0; // 01, 03, 05, 07, 09 -> RIGHT; 02, 04, ... -> LEFT

      const row = document.createElement('div');
      row.className = `proj-row ${isOddItem ? 'proj-row--right' : 'proj-row--left'}`;
      row.setAttribute('data-idx', String(idx));

      const statusKey = (item.status || 'BUILT').toLowerCase();
      const metaHtml = item.meta.replace(/\s\/\s/g, ' <span class="proj-meta-sep" aria-hidden="true">/</span> ');
      const hasUrl = Boolean(item.url);

      const card = document.createElement(hasUrl ? 'a' : 'div');
      card.className = `proj-item ${hasUrl ? 'proj-item--link' : 'proj-item--static'}`;
      card.setAttribute('data-project-num', item.num);

      if (hasUrl) {
        card.href = item.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        card.setAttribute('aria-label', `${item.title} / ${item.status} / Open project link`);
      }

      const arrowHtml = hasUrl ? '<span class="proj-arrow" aria-hidden="true">&#8599;</span>' : '';

      card.innerHTML =
        `<span class="proj-num">${item.num}</span>` +
        `<span class="proj-body">` +
          `<span class="proj-title-row">` +
            `<span class="proj-title">${item.title}${arrowHtml}</span>` +
            `<span class="proj-status proj-status--${statusKey}"><span class="proj-status-dot" aria-hidden="true"></span>${item.status}</span>` +
          `</span>` +
          `<span class="proj-meta">${metaHtml}</span>` +
          `<span class="proj-impact">${item.impact}</span>` +
        `</span>`;

      row.appendChild(card);
      pages[pageIdx].appendChild(row);
      projRows.push(row);
      projItems.push(card);
    });
  }

  function updateLitState({ isActive, tipY, projTriggerY } = {}) {
    if (!isActive || !Array.isArray(projTriggerY)) {
      projItems.forEach((el) => el.classList.remove('is-lit'));
      return;
    }
    for (let i = 0; i < projItems.length; i++) {
      const lit = tipY >= projTriggerY[i] - 8;
      projItems[i].classList.toggle('is-lit', lit);
    }
  }

  renderProjects();

  return {
    getProjectAnchors: () => ({ projRows, projItems }),
    updateLitState
  };
}
