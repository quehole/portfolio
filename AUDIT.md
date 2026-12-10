# Portfolio audit and upgrade notes

## Architecture

The supplied project is a static, multi-page website using HTML, CSS and vanilla JavaScript. It has no package manifest, dependency installation step or framework build pipeline. GitHub Pages serves the files directly.

## Priority findings from the supplied snapshot

### Functionality
- Discord presence uses the Lanyard WebSocket. A socket that completed its initial handshake but never returned presence data could remain in a connecting state.
- Mobile navigation did not lock background scrolling, restore focus or constrain keyboard focus to the open menu.
- Homepage hero actions did not expose a direct GitHub action.
- Project pinning and the homepage's four selected projects were not aligned.

### Accessibility and responsive behavior
- Several top-level routes had no primary `h1`.
- Pages lacked a consistent skip link and explicit focus-visible styling.
- Reduced-motion behavior needed a site-wide fallback.
- Mobile navigation needed focus management.

### SEO and performance
- Social metadata was inconsistent across routes.
- No sitemap or robots file was present.
- Two large project PNGs could be served as WebP instead.

### Content integrity
- GraphGarden's source shows that it creates synthetic date-adjusted Git commits and pushes them to the selected remote. The portfolio now states this explicitly.
- Spotify Activity Card's public source confirms the Lanyard → SVG → PNG pipeline, Sharp artwork resizing, Resvg rendering and idle/error fallback.
- Uta's source repository is private. Its case study therefore uses the portfolio's existing product/implementation record and does not claim a fresh source audit.
- FINDA's current implementation and source were not available for independent verification; the case study retains that limitation.
- Herculean Esports is documented as an organization profile with the stated Founder & Owner role, not as a software product with an invented stack or competition record.

## Changes in this upgrade

- Added a bounded Discord presence-data timeout and a visible unavailable/retry state; added current Discord activity text where available.
- Improved mobile menu scroll locking, focus restoration, Escape handling and Tab focus containment.
- Added the homepage GitHub action.
- Aligned the four pinned projects with the homepage selection.
- Added primary headings and skip links, visible keyboard focus styling and reduced-motion CSS.
- Added consistent canonical, Open Graph and Twitter metadata, a custom social preview image, `robots.txt` and `sitemap.xml`.
- Added a dedicated Herculean Esports organization case file and updated SZH Development naming/content.
- Expanded Spotify Activity Card and GraphGarden case studies using accessible public source files.
- Converted the GraphGarden and Spotify project images to WebP.
- Rewrote the README to document the actual static architecture and local serving workflow.

## Verification

- `node --check` passed for every JavaScript file and `data.js`.
- Static HTML checks found no missing local references other than the intentional root-relative `/portfolio/` references in the GitHub Pages 404 document.
- All HTML pages contain a `main` landmark; no duplicate `h1` elements or unnamed buttons were found.
- Project data parses as valid JSON and all 11 entries provide a stack array.
- Browser automation was attempted, but the execution environment blocked Chromium navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). Therefore interactive visual QA, viewport screenshots and real browser console verification remain unconfirmed.
- No Lighthouse run was completed. Performance, accessibility, best-practices and SEO scores are not claimed.
- No changes were pushed to GitHub.
