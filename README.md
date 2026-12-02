# Digital Portfolio — Ric Ryan Mahusay

**Live Site:** https://ricorai.github.io/digital-portfolio/

A zero-dependency, editorial scroll-deck digital portfolio built with plain HTML, CSS, SVG, and vanilla JavaScript. No frameworks, no build step, and no external runtime dependencies—open directly or serve statically from GitHub Pages.

## Structure

```
.
├── index.html                   # Single-page portfolio deck (sections 01–05)
├── src/
│   ├── deck.css                 # Layout, typography, transitions, and responsive rules
│   └── deck.js                  # Scroll navigation, wheel rotation, trail & modal logic
├── assets/
│   └── hero-portrait-float.png  # Hero floating portrait artwork
├── .gitignore
└── README.md
```

## Sections

- **01 / WHO I AM** — Live (`Hero intro & portrait`)
- **02 / WHAT I DO** — Live (`Three interactive flip-cards: Understand, Solve, Improve`)
- **03 / EXPERIENCE** — Live (`Five-chapter accordion background timeline`)
- **04 / TOOLS** — Live (`16-tool interactive scroll-driven spiral wheel`)
- **05 / PROJECTS** — Live (`12 project milestones on a continuous SVG trail with case-study modal`)
- **06 / DIRECTION** — Upcoming
- **07 / CONTACT & RESUME** — Upcoming

## Local Preview

Serve the repository root with any static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://127.0.0.1:8000/`.
