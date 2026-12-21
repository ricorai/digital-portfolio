import { PROJECTS } from '../data/projects.js?v=22';

export function initSlide05Projects() {
  const slide05 = document.getElementById('slide-05');
  const projectsList = document.getElementById('projectsList');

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

  const projRows = [];
  const projItems = [];
  let lastFocusedTrigger = null;

  if (!slide05 || !projectsList) {
    return {
      getProjectAnchors: () => ({ projRows, projItems }),
      updateLitState: () => {},
      isProjectModalOpen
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

  function updateLitState({ isActive, tipY, projTriggerY } = {}) {
    if (!isActive || !Array.isArray(projTriggerY)) {
      projItems.forEach((btn) => btn.classList.remove('is-lit'));
      return;
    }
    for (let i = 0; i < projItems.length; i++) {
      const lit = tipY >= projTriggerY[i] - 8;
      projItems[i].classList.toggle('is-lit', lit);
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

  renderProjects();

  return {
    getProjectAnchors: () => ({ projRows, projItems }),
    updateLitState,
    isProjectModalOpen
  };
}
