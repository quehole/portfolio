window.PORTFOLIO_DATA = {
  "projects": [
    {
      "id": "uta",
      "categories": ["apps"],
      "logo": "projects/uta/uta.png",
      "name": "UTA",
      "status": "IN DEVELOPMENT",
      "type": "WEB APPLICATION",
      "role": "CREATOR & DEVELOPER",
      "stack": [
        "SVELTEKIT",
        "SVELTE",
        "TYPESCRIPT",
        "TAILWIND CSS",
        "VERCEL"
      ],
      "focus": "YOUTUBE METADATA / THUMBNAILS / LOCAL MEDIA",
      "description": "A SvelteKit utility for YouTube metadata, thumbnail workflows, and browser-based local media tools.",
      "link": "https://utahelper.vercel.app",
      "casePage": "projects/uta/",
      "route": "casefile://uta",
      "build": "Built URL parsing for common YouTube formats, metadata retrieval through YouTube Data API v3 with an oEmbed fallback, thumbnail previews and exports, and browser-based conversion tools for media files selected by the user. Local processing depends on browser codec support.",
      "limitations": "YouTube links are used for metadata and thumbnail information only. Uta does not download or extract YouTube media streams. Local media processing is intended for files the user owns or is authorized to use.",
      "pinned": true
    },
    {
      "id": "graphgarden",
      "categories": ["tools","experiments"],
      "logo": "projects/graphgarden/graph-gardener.webp",
      "name": "GRAPHGARDEN",
      "status": "EXPERIMENTAL",
      "type": "PYTHON CLI UTILITY",
      "role": "DEVELOPER / CLI ADAPTATION",
      "linkLabel": "OPEN SOURCE REPOSITORY",
      "stack": [
        "PYTHON 3",
        "GIT",
        "STANDARD LIBRARY"
      ],
      "focus": "GIT WORKFLOW EXPERIMENT",
      "description": "A Python CLI adaptation of a Git contribution-graph experiment. It appends timestamped content, creates commits with adjusted author and committer dates, and pushes them to the configured repository.",
      "link": "https://github.com/quehole/GraphGarden",
      "casePage": "projects/graphgarden/",
      "route": "casefile://graphgarden",
      "build": "The CLI prompts for a positive commit count, local repository path and target filename; generates randomized dates across a 1,142-day window; appends a timestamp line; stages the file with Git; sets GIT_AUTHOR_DATE and GIT_COMMITTER_DATE for each commit; then runs git push.",
      "limitations": "Generated commits are synthetic and do not represent work completed on those dates. The script pushes to the remote repository after generating commits. This is an adaptation of an existing GraphGreener-style workflow, not an original contribution-graph concept.",
      "pinned": true
    },
    {
      "id": "spotify-activity",
      "categories": ["integrations"],
      "logo": "projects/spotify-activity/spotify-activity-card.webp",
      "name": "SPOTIFY ACTIVITY CARD",
      "status": "PUBLIC REPOSITORY",
      "type": "SERVERLESS IMAGE GENERATOR",
      "role": "CREATOR & DEVELOPER",
      "repository": "https://github.com/quehole/spotify-activity",
      "stack": [
        "JAVASCRIPT",
        "NODE.JS",
        "LANYARD API",
        "SHARP",
        "RESVG"
      ],
      "focus": "DISCORD PRESENCE / SVG TO PNG",
      "description": "A Vercel serverless endpoint that reads Spotify activity from Discord presence via Lanyard and renders a shareable PNG card.",
      "link": "https://spotify-activity-mu.vercel.app",
      "casePage": "projects/spotify-activity/",
      "route": "casefile://spotify-activity",
      "build": "The endpoint fetches the user's Lanyard presence, checks Spotify playback, retrieves album artwork when available, resizes artwork with Sharp, builds a responsive SVG card with wrapped track metadata and playback progress, then rasterizes it to PNG with Resvg. It renders an idle card when playback is absent and a fallback card if presence or artwork retrieval fails.",
      "limitations": "Requires the Discord account to be in the Lanyard server, Spotify connected to Discord, and activity sharing enabled. The card displays activity; it does not play or stream music.",
      "pinned": true
    },
    {
      "id": "fluxbox",
      "categories": ["apps","tools"],
      "logo": "projects/fluxbox/logo.svg",
      "name": "FLUXBOX",
      "status": "UNVERIFIED",
      "type": "TEMPORARY EMAIL UTILITY",
      "stack": [
        "WEB UTILITY",
        "EMAIL WORKFLOW"
      ],
      "focus": "TEMPORARY EMAIL / WEB TOOLING",
      "description": "A temporary-email utility, previously known as SZH Mail.",
      "link": "https://szh-mail.vercel.app",
      "casePage": "projects/fluxbox/",
      "route": "casefile://fluxbox",
      "build": "Listed under its current project name, Fluxbox. The portfolio does not claim specific integrations, encryption behavior or deployment capabilities without current source verification.",
      "limitations": "The supplied repository reference was unavailable during the audit; deployment and functionality should be checked before relying on it.",
      "pinned": false
    },
    {
      "id": "finda",
      "categories": ["products"],
      "logo": "projects/finda/logo.svg",
      "name": "FINDA",
      "status": "UNVERIFIED",
      "type": "ONLINE STORE PROJECT",
      "role": "FOUNDER & OWNER",
      "stack": [
        "STACK NOT PUBLICLY VERIFIED"
      ],
      "focus": "STORE EXPERIENCE / PRODUCT PRESENTATION",
      "description": "A storefront concept with an orange, dark, and beige visual identity.",
      "link": "https://finda-store.vercel.app",
      "casePage": "projects/finda/",
      "route": "casefile://finda",
      "build": "The project has been discussed as an online store concept. The portfolio lists the project while avoiding claims about payment, checkout, inventory or admin functionality until those features are verified.",
      "limitations": "Live implementation and feature completeness have not been independently checked.",
      "pinned": true
    },
    {
      "id": "herculean-esports",
      "categories": ["community", "apps"],
      "logo": "assets/herculean-esports-mark.webp",
      "name": "HERCULEAN ESPORTS",
      "status": "WEBSITE BUILT",
      "type": "ESPORTS ORGANISATION WEBSITE",
      "role": "FOUNDER & OWNER / WEBSITE DESIGN & DEVELOPMENT",
      "repository": "https://github.com/quehole/herculean",
      "stack": ["HTML", "CSS", "JAVASCRIPT", "SUPABASE", "VERCEL"],
      "focus": "VALORANT-FIRST ORGANISATION / DIGITAL PRESENCE",
      "description": "The official website for Herculean Esports, built around its premium black, gold and ivory identity.",
      "link": "https://github.com/quehole/herculean",
      "linkLabel": "WEBSITE SOURCE REPOSITORY",
      "casePage": "projects/herculean-esports/",
      "route": "casefile://herculean-esports",
      "build": "Designed and built a responsive multi-page website for a VALORANT-first esports organisation. The site includes the organisation homepage, VALORANT division, news, about, recruitment and contact pages. The repository also includes a private management dashboard for roster entries, match records, news, recruitment applications and site settings, with Supabase authentication and database policies.",
      "limitations": "The Supabase project still needs to be configured with the organisation's own project URL, public key and administrator account before dashboard data management and live public content sync can operate. No unconfirmed roster, match results or partnerships are presented as facts.",
      "pinned": true
    },
    {
      "id": "szh",
      "categories": ["apps"],
      "logo": "projects/szh/logo.webp",
      "name": "SZH DEVELOPMENT",
      "status": "ACTIVE",
      "type": "WEB / DEVELOPMENT PROJECT",
      "stack": [
        "WEB",
        "SYSTEMS",
        "INTERACTION"
      ],
      "focus": "DIGITAL PROJECTS / EXPERIMENTATION",
      "description": "A project space for custom development, web work, and technical experiments.",
      "link": "https://quehole.github.io/szh-website/",
      "casePage": "projects/szh/",
      "route": "casefile://szh",
      "build": "This portfolio retains the existing SZH website link and identifies the initiative's stated areas of work. No specific current client systems, security services, integrations or measurable outcomes are claimed.",
      "limitations": "The linked website and current service scope have not been independently re-audited.",
      "pinned": false,
      "role": "FOUNDER & OWNER"
    },
    {
      "id": "pretend",
      "categories": ["community","integrations"],
      "name": "PRETEND",
      "status": "IN DEVELOPMENT",
      "type": "DISCORD BOT",
      "stack": [
        "DISCORD",
        "BOT SYSTEMS",
        "AUTOMATION"
      ],
      "focus": "COMMUNITY TOOLING",
      "description": "A multifunctional Discord bot project focused on server tools, automation and extensible workflows.",
      "link": "https://quehole.github.io/pretend/",
      "casePage": "projects/pretend/",
      "route": "casefile://pretend",
      "build": "A multifunctional bot system designed around useful server tools, automation and extensible Discord workflows. Public feature-level implementation details are intentionally not overstated.",
      "pinned": false
    },
    {
      "id": "navithingy",
      "categories": ["previous"],
      "name": "NAVITHINGY",
      "status": "ARCHIVED",
      "type": "DESKTOP CLIENT",
      "stack": [
        "DESKTOP",
        "MUSIC"
      ],
      "focus": "NAVIDROME / SUBSONIC",
      "description": "A desktop client project for Navidrome and Subsonic music servers.",
      "link": "#projects-os",
      "casePage": "projects/navithingy/",
      "route": "casefile://navithingy",
      "build": "Retained as a known previous project. Further technical and implementation claims are omitted because the current source was not part of the audit.",
      "pinned": false
    },
    {
      "id": "tidal-subsonic",
      "categories": ["previous","integrations"],
      "name": "TIDAL SUBSONIC",
      "status": "ARCHIVED",
      "type": "COMPATIBILITY PROJECT",
      "stack": [
        "BACKEND",
        "INTEGRATION"
      ],
      "focus": "TIDAL / SUBSONIC WORKFLOWS",
      "description": "A compatibility-layer project connecting Tidal and Subsonic workflows.",
      "link": "#projects-os",
      "casePage": "projects/tidal-subsonic/",
      "route": "casefile://tidal-subsonic",
      "build": "Retained as a known previous project. Further technical and implementation claims are omitted because the current source was not part of the audit.",
      "pinned": false
    },
    {
      "id": "peekless",
      "categories": ["previous","apps"],
      "name": "PEEKLESS",
      "status": "ARCHIVED",
      "type": "WEB PROJECT",
      "stack": [
        "WEB",
        "PRIVACY"
      ],
      "focus": "PRIVACY-FOCUSED SEARCH",
      "description": "A privacy-focused search project.",
      "link": "#projects-os",
      "casePage": "projects/peekless/",
      "route": "casefile://peekless",
      "build": "Retained as a known previous project. Further technical and implementation claims are omitted because the current source was not part of the audit.",
      "pinned": false
    },
    {
      "id": "reloaded",
      "categories": ["games"],
      "name": "RELOADED 2.0",
      "status": "PUBLIC EXPERIENCE",
      "type": "ROBLOX GAME",
      "role": "CREATOR & GAME DEVELOPER",
      "stack": [
        "ROBLOX STUDIO",
        "LUAU",
        "ROJO",
        "VS CODE",
        "CLAUDE CODE"
      ],
      "focus": "MULTIPLAYER GAME SYSTEMS / CROSS-PLATFORM DESIGN",
      "description": "A Roblox first-person team-based multiplayer game built around 5v5 matches, objective-based modes, player progression and cross-platform controls.",
      "link": "https://www.roblox.com/games/4897318364/RELOADED",
      "linkLabel": "PLAY ON ROBLOX",
      "casePage": "projects/reloaded/",
      "route": "casefile://reloaded",
      "build": "The known project scope includes Team Deathmatch, Domination and Search and Destroy modes, alongside loadouts, XP and rank progression, cosmetics, daily missions and leaderboards. The intended platform targets include PC, mobile and controller input. Development focuses on Luau gameplay systems, client/server architecture, interface flow and Roblox Studio integration.",
      "limitations": "This case file describes the project's documented scope and development goals. Individual feature completion, cross-platform behavior and live multiplayer stability have not been independently audited in this portfolio.",
      "pinned": false
    }
  ],
  "codeVault": [
    {
      "id": "theme",
      "label": "THEME PERSISTENCE",
      "language": "JS",
      "description": "The local theme preference is restored before the interface renders.",
      "code": "const saved = localStorage.getItem(\"portfolio-theme\");\nif (saved === \"light\") document.documentElement.classList.add(\"light-theme-preload\");"
    },
    {
      "id": "terminal",
      "label": "TERMINAL COMMAND DISPATCH",
      "language": "JS",
      "description": "Commands are normalized, parsed and routed through a local command map.",
      "code": "const normalized = value.toLowerCase();\nconst [command, ...args] = normalized.split(/\\s+/);\nif (commands[command]) commands[command](args);"
    },
    {
      "id": "orb",
      "label": "ORGANIC ORB MOTION",
      "language": "JS",
      "description": "Pointer movement is converted into a restrained transform offset.",
      "code": "const targetX = (window.innerWidth / 2 - event.clientX) * 0.012;\nconst targetY = (window.innerHeight / 2 - event.clientY) * 0.012;\norb.style.setProperty(\"--orb-x\", `${targetX}px`);"
    },
    {
      "id": "audio",
      "label": "AUDIO REACTIVITY",
      "language": "JS",
      "description": "The visual layer receives a normalized level from the audio analyser.",
      "code": "window.dispatchEvent(new CustomEvent(\"portfolio:audio-level\", {\n  detail: { level }\n}));"
    }
  ]
};
