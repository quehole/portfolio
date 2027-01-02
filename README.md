# Quefolio

**The personal website and portfolio of Abdullah Al Masud, known online as [quehole](https://github.com/quehole).**

[Live website](https://quefolio.vercel.app/) · [GitHub profile](https://github.com/quehole) · [Contact](https://quefolio.vercel.app/contact)

Quefolio is a personal website that brings together software projects, experiments, professional information, gaming, and esports. It is designed as both a portfolio and an evolving record of things built, explored, and worked on.

The site is built with a lightweight HTML, CSS, and JavaScript stack. It uses Vercel for hosting and routing, with optional server-side integrations for selected features.

## What's inside

- **About and portfolio:** Background, interests, experience, and professional information.
- **Project archive:** A searchable and filterable index of projects, tools, integrations, experiments, and earlier work.
- **Project pages:** Individual case studies with project details and available links or previews.
- **Lab:** Interface experiments, a browser-based JavaScript playground, and a custom terminal interface.
- **Activity:** A view of public development activity.
- **Gaming and esports:** Competitive gaming, communities, and esports-related work.
- **Arcade:** Browser games, locally stored personal records, achievements, and an optional community leaderboard.
- **Resume and certificates:** Dedicated pages for professional information and certificates.
- **Site controls:** Dark and light themes, a Control Panel, ambient audio options, and keyboard navigation shortcuts.

## Main site routes

The deployment exposes clean URLs for the main pages:

| Route | Page |
| --- | --- |
| [/](https://quefolio.vercel.app/) | Homepage |
| [/about](https://quefolio.vercel.app/about) | About and background |
| [/work](https://quefolio.vercel.app/work) | Project archive |
| [/lab](https://quefolio.vercel.app/lab) | Experiments and developer tools |
| [/activity](https://quefolio.vercel.app/activity) | Activity feed |
| [/contact](https://quefolio.vercel.app/contact) | Contact form |
| [/gaming](https://quefolio.vercel.app/gaming) | Gaming and esports |
| [/arcade](https://quefolio.vercel.app/arcade) | Browser arcade |
| [/resume](https://quefolio.vercel.app/resume) | Resume |
| [/certificates](https://quefolio.vercel.app/certificates) | Certificates |
| [/archive](https://quefolio.vercel.app/archive) | Earlier work |
| [/terminal](https://quefolio.vercel.app/terminal) | Terminal interface |

Vercel serves these routes through the rewrite rules in `vercel.json`. Individual project and team pages live under `projects/` and `teams/`.

## Technology

| Area | Implementation |
| --- | --- |
| Structure | HTML5 |
| Styling | CSS3 |
| Client-side behavior | JavaScript |
| Local development utilities | Node.js |
| Hosting and routing | Vercel |
| Optional leaderboard storage | Supabase |
| Browser testing | Playwright |

The frontend is organized into separate page markup, stylesheets, and JavaScript modules. The repository does not require a frontend framework to render the site.

## Repository layout

```text
portfolio/
├── api/          # Serverless API endpoints
├── assets/       # Images, icons, and other static media
├── css/          # Global and page-specific styles
├── database/     # SQL migrations and database setup
├── docs/         # Technical documentation
├── html/         # Website pages
├── js/           # Client-side JavaScript
├── projects/     # Individual project pages
├── scripts/      # Local server and validation utilities
├── teams/        # Team and esports pages
├── tests/        # Playwright browser tests
├── index.html    # Homepage
├── vercel.json   # Vercel routes and deployment configuration
└── playwright.config.mjs
```

## Run locally

### Requirements

- Git
- Node.js
- A modern web browser

Clone the repository:

```bash
git clone https://github.com/quehole/portfolio.git
cd portfolio
```

Start the local preview server:

```bash
node scripts/serve-site.mjs
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173).

The local server reads the route rewrite rules from `vercel.json` so clean routes can be previewed locally.

### Local preview limitations

The community Arcade leaderboard depends on the deployed serverless API and its Supabase configuration. The local preview server intentionally returns a `503` response for that API route. Personal Arcade records continue to work in the browser.

## Checks and tests

Run the repository's static site checks:

```bash
node scripts/check-site.mjs
```

The Playwright configuration is in `playwright.config.mjs`, with browser tests in `tests/`. In an environment where `@playwright/test` and its Chromium browser are installed, run:

```bash
npx playwright test
```

The Playwright web server configuration starts the local preview server automatically.

## Optional Arcade leaderboard setup

The community leaderboard is an optional integration. It requires a Supabase project and server-side environment variables in Vercel.

Follow the repository's setup guide before enabling it:

- [Arcade leaderboard documentation](docs/arcade-leaderboard.md)
- [Initial leaderboard migration](database/arcade-leaderboard.sql)
- [Arcade profile migration](database/arcade-3.sql)

Keep service-role credentials on the server. Never commit secrets or expose them in browser-side code.

## Deployment

The site is configured for [Vercel](https://vercel.com/). Connect the GitHub repository to a Vercel project and deploy the `main` branch. Routing behavior, clean URLs, redirects, and rewrites are defined in `vercel.json`.

Only configure the optional Supabase environment variables when the community leaderboard is required. The rest of the portfolio can be served as a static site.

## Contributing

Focused improvements and bug reports are welcome. For code changes, use a dedicated branch, keep the diff scoped to the task, and open a pull request targeting `main`. Run the relevant checks before submitting.

## Author

**Abdullah Al Masud** · [@quehole](https://github.com/quehole)

- Website: https://quefolio.vercel.app/
- GitHub: https://github.com/quehole
- YouTube: https://www.youtube.com/@quehole
- Twitch: https://twitch.tv/quehole
- Facebook: https://www.facebook.com/quehole

---

This project is maintained as a personal portfolio and a working collection of experiments.
