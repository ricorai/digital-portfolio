import { initSiteLoader } from './loader.js?v=portfolio-v4-26';
import { initCanvasBg } from './canvas-bg.js?v=47';
import { initScrollNav } from './scroll-nav.js?v=portfolio-v4-23';
import { initSlides01To03 } from './slides-01-03.js?v=25';
import { initSlide04Tools } from './slide-04-tools.js?v=portfolio-v4-27';
import { initSlide05Projects } from './slide-05-projects.js?v=50';
import { initUnifiedTrail } from './unified-trail.js?v=portfolio-v4-26';
import { initDirectionSection } from './slide-06-direction.js?v=25';
import { initContactSection } from './slide-07-contact.js?v=30';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse = window.matchMedia('(pointer: coarse)');

initSiteLoader({ reduced });

const scrollNav = initScrollNav({ reduced, coarse });
initSlides01To03({ reduced, coarse });

const toolsApi = initSlide04Tools({ reduced, scrollNav });
const projectsApi = initSlide05Projects();
const trailApi = initUnifiedTrail({
  reduced,
  getWheelBottomAnchorInStage: toolsApi.getWheelBottomAnchorInStage,
  getToolsRunwayEndY: toolsApi.getToolsRunwayEndY,
  getToolsRunwayStep: toolsApi.getToolsRunwayStep,
  getToolsCount: toolsApi.getToolsCount,
  getProjectAnchors: projectsApi.getProjectAnchors,
  onProgressUpdate: (state) => projectsApi.updateLitState(state)
});

initDirectionSection({ reduced });
initContactSection({ reduced, scrollNav });

toolsApi.setOnToolsSync((immediate) => trailApi.sync(Boolean(immediate)));
scrollNav.setHooks({
  toolsWheelController: toolsApi.controller,
  isProjectModalOpen: projectsApi.isProjectModalOpen
});

initCanvasBg();
