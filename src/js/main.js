import { initCanvasBg } from './canvas-bg.js?v=28';
import { initScrollNav } from './scroll-nav.js?v=28';
import { initSlides01To03 } from './slides-01-03.js?v=25';
import { initSlide04Tools } from './slide-04-tools.js?v=28';
import { initSlide05Projects } from './slide-05-projects.js?v=25';
import { initDirectionSection } from './slide-06-direction.js?v=25';
import { initContactSection } from './slide-07-contact.js?v=27';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse = window.matchMedia('(pointer: coarse)');

const scrollNav = initScrollNav({ reduced, coarse });
initSlides01To03({ reduced, coarse });

const toolsApi = initSlide04Tools({ reduced, scrollNav });
const projectsApi = initSlide05Projects({
  reduced,
  getUnpinnedDiamondVertexInStage: toolsApi.getUnpinnedDiamondVertexInStage,
  getToolsRunwayEndY: toolsApi.getToolsRunwayEndY
});

initDirectionSection({ reduced });
initContactSection({ reduced, scrollNav });

toolsApi.setOnToolsSync((immediate) => projectsApi.syncProjectsTrail(Boolean(immediate)));
scrollNav.setHooks({
  toolsWheelController: toolsApi.controller,
  isProjectModalOpen: projectsApi.isProjectModalOpen
});

const canvasBg = initCanvasBg();
if (canvasBg && canvasBg.syncAnchors) {
  window.addEventListener('load', () => canvasBg.syncAnchors(), { passive: true });
}
