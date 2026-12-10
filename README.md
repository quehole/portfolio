# Abdullah / quehole — Developer OS Portfolio

**Live site:** https://quehole.github.io/portfolio/
**Repository:** https://github.com/quehole/portfolio

A multi-page, static developer portfolio built with semantic HTML, CSS and vanilla JavaScript. The interface uses a Developer OS concept: terminal-inspired navigation, a command palette, system panels, project case files, a live public-activity layer and experimental controls.

## Featured work

- **Uta** — YouTube metadata, thumbnail workflows and browser-based tools for user-selected local media.
- **Spotify Activity Card** — Discord/Lanyard activity rendered as a shareable PNG.
- **GraphGarden** — Python CLI adaptation for experimenting with synthetic, date-adjusted Git commits.
- **FINDA** — storefront project; current implementation details remain marked as not independently re-audited.
- **SZH Development** — development initiative profile.
- **Herculean Esports** — esports organization profile.
- **RELOADED 2.0** — Roblox multiplayer game project focused on team-based modes, progression and cross-platform gameplay.

See the Work section for the complete project index and individual case files.

## Architecture

- `index.html`, `about.html`, `work.html`, `system.html`, `lab.html`, `contact.html`, `esports.html` — primary routes.
- `projects/*/index.html` — individual project case files.
- `style.css`, `project.css` — shared portfolio and case-study styling.
- `data.js` — structured project and portfolio content.
- `js/` — isolated browser modules for navigation, presence, GitHub data, terminal, audio, diagnostics and interface behavior.
- `assets/` — brand, project and optional ambient-audio assets.

There is no package manager, bundler or framework build step in this repository. GitHub Pages serves the static files directly.

## Run locally

Use any static HTTP server from the repository root. For example:

```bash
python -m http.server 8000
```

Then open http://localhost:8000/portfolio/ if the folder is named `portfolio`, or http://localhost:8000/ when serving the repository root itself.

Some optional panels use public third-party endpoints:
- GitHub REST API and a public contribution-data endpoint.
- Lanyard's Discord presence WebSocket.
- GitHub Pages repository metadata.

These integrations can be unavailable due to network conditions, upstream service availability or API limits. The UI should report unavailable states rather than inventing data. Discord presence requires the account to be available through Lanyard.

## Project-content policy

Project details are limited to implementation information that is present in this portfolio or verifiable from accessible public sources. Uta's source repository is private, so its case file describes the current product scope without exposing repository-only details. FINDA and some earlier projects are explicitly marked as not independently re-audited. GraphGarden is described as an adaptation; generated timestamps are synthetic and are not presented as real work history.

## Deployment

GitHub Pages publishes the static site from the repository's configured branch and directory. No deploy credentials or paid services are required by the source code.

## License

The original portfolio source, design, written content and assets are proprietary. See [`LICENSE`](LICENSE) and [`COPYRIGHT`](COPYRIGHT). Third-party libraries, fonts, APIs and assets remain subject to their respective terms.

Built by **Abdullah**.

## Interface and accessibility

The Work page includes a searchable project index with category filters. Shared interface enhancements provide a scroll-progress indicator, a back-to-top control, active mobile-navigation state, safer new-tab links, and deferred decoding/loading for below-the-fold images. Reduced-motion preferences are respected by the shared stylesheet.

The homepage includes Person structured data. The sitemap lists the published portfolio routes, and `robots.txt` points crawlers to that sitemap.

## Analytics

No third-party analytics tracker is enabled by default. Add one only after creating an owned analytics property and deciding which privacy and consent requirements apply.
