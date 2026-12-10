window.PORTFOLIO_DATA = {
  "projects": [
    {
      "id": "uta",
      "logo": "projects/uta/uta.png",
      "name": "UTA",
      "status": "NOW BUILDING",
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
      "description": "A SvelteKit utility for YouTube video metadata and thumbnail workflows, alongside browser-based tools for user-selected local media. It does not extract YouTube video or audio streams.",
      "link": "https://utahelper.vercel.app",
      "casePage": "projects/uta/",
      "route": "casefile://uta",
      "build": "Built URL parsing for common YouTube formats, metadata retrieval through YouTube Data API v3 with an oEmbed fallback, thumbnail previews and exports, and browser-based conversion tools for media files selected by the user. Local processing depends on browser codec support.",
      "limitations": "YouTube links are used for metadata and thumbnail information only. Uta does not download or extract YouTube media streams. Local media processing is intended for files the user owns or is authorized to use.",
      "pinned": true
    },
    {
      "id": "graphgarden",
      "logo": "projects/graphgarden/graph-gardener.webp",
      "name": "GRAPHGARDEN",
      "status": "PUBLIC REPOSITORY",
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
      "logo": "projects/fluxbox/logo.svg",
      "name": "FLUXBOX",
      "status": "USER-REPORTED / NOT RE-AUDITED",
      "type": "TEMPORARY EMAIL UTILITY",
      "stack": [
        "WEB UTILITY",
        "EMAIL WORKFLOW"
      ],
      "focus": "TEMPORARY EMAIL / WEB TOOLING",
      "description": "A temporary-email utility project, previously known as SZH Mail. Its current source and working feature set have not been independently verified.",
      "link": "https://szh-mail.vercel.app",
      "casePage": "projects/fluxbox/",
      "route": "casefile://fluxbox",
      "build": "Listed under its current project name, Fluxbox. The portfolio does not claim specific integrations, encryption behavior or deployment capabilities without current source verification.",
      "limitations": "The supplied repository reference was unavailable during the audit; deployment and functionality should be checked before relying on it.",
      "pinned": false
    },
    {
      "id": "finda",
      "logo": "projects/finda/logo.svg",
      "name": "FINDA",
      "status": "USER-REPORTED / NOT RE-AUDITED",
      "type": "ONLINE STORE PROJECT",
      "role": "FOUNDER & OWNER",
      "stack": [
        "STACK NOT PUBLICLY VERIFIED"
      ],
      "focus": "STORE EXPERIENCE / PRODUCT PRESENTATION",
      "description": "A storefront project built around a distinctive orange, dark and beige visual identity. Current commerce functionality has not been independently verified.",
      "link": "https://finda-store.vercel.app",
      "casePage": "projects/finda/",
      "route": "casefile://finda",
      "build": "The project has been discussed as an online store concept. The portfolio lists the project while avoiding claims about payment, checkout, inventory or admin functionality until those features are verified.",
      "limitations": "Live implementation and feature completeness have not been independently checked.",
      "pinned": true
    },
    {
      "id": "szh",
      "logo": "projects/szh/logo.webp",
      "name": "SZH DEVELOPMENT",
      "status": "PROJECT / PREVIOUSLY FEATURED",
      "type": "WEB / DEVELOPMENT PROJECT",
      "stack": [
        "WEB",
        "SYSTEMS",
        "INTERACTION"
      ],
      "focus": "DIGITAL PROJECTS / EXPERIMENTATION",
      "description": "A development initiative associated with custom development, cybersecurity and social-growth services. The currently linked website is an earlier project-space presentation; current service implementation and delivery details have not been independently re-audited.",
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
      "name": "PRETEND",
      "status": "ACTIVE DEVELOPMENT",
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
      "name": "NAVITHINGY",
      "status": "PREVIOUS PROJECT / NOT RE-AUDITED",
      "type": "DESKTOP CLIENT",
      "stack": [
        "DESKTOP",
        "MUSIC"
      ],
      "focus": "NAVIDROME / SUBSONIC",
      "description": "A previously listed desktop client project for Navidrome and Subsonic music servers. Current implementation details have not been re-audited.",
      "link": "#projects-os",
      "casePage": "projects/navithingy/",
      "route": "casefile://navithingy",
      "build": "Retained as a known previous project. Further technical and implementation claims are omitted because the current source was not part of the audit.",
      "pinned": false
    },
    {
      "id": "tidal-subsonic",
      "name": "TIDAL SUBSONIC",
      "status": "PREVIOUS PROJECT / NOT RE-AUDITED",
      "type": "COMPATIBILITY PROJECT",
      "stack": [
        "BACKEND",
        "INTEGRATION"
      ],
      "focus": "TIDAL / SUBSONIC WORKFLOWS",
      "description": "A previously listed compatibility-layer project connecting Tidal and Subsonic workflows. Current implementation details have not been re-audited.",
      "link": "#projects-os",
      "casePage": "projects/tidal-subsonic/",
      "route": "casefile://tidal-subsonic",
      "build": "Retained as a known previous project. Further technical and implementation claims are omitted because the current source was not part of the audit.",
      "pinned": false
    },
    {
      "id": "peekless",
      "name": "PEEKLESS",
      "status": "PREVIOUS PROJECT / NOT RE-AUDITED",
      "type": "WEB PROJECT",
      "stack": [
        "WEB",
        "PRIVACY"
      ],
      "focus": "PRIVACY-FOCUSED SEARCH",
      "description": "A previously listed privacy-focused search project. Current implementation details have not been re-audited.",
      "link": "#projects-os",
      "casePage": "projects/peekless/",
      "route": "casefile://peekless",
      "build": "Retained as a known previous project. Further technical and implementation claims are omitted because the current source was not part of the audit.",
      "pinned": false
    },
    {
      "id": "reloaded",
      "name": "RELOADED 2.0",
      "status": "PUBLIC ROBLOX EXPERIENCE",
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
    },
    {
      "id": "herculean-esports",
      "logo": "assets/herculean-esports-mark.webp",
      "name": "HERCULEAN ESPORTS",
      "status": "ORGANIZATION PROFILE",
      "type": "ESPORTS ORGANIZATION",
      "role": "FOUNDER & OWNER",
      "stack": [],
      "focus": "ESPORTS / ORGANIZATION",
      "description": "An esports organization founded and owned by Abdullah. Its profile and team identity are presented in the portfolio's Esports section.",
      "link": "esports.html",
      "casePage": "projects/herculean-esports/",
      "route": "casefile://herculean-esports",
      "build": "This case file documents the organization and the founder/owner role. It does not claim tournament results, roster history, sponsorships or technical products that are not documented here.",
      "limitations": "No public organization repository or independently verified competition record is linked in this portfolio.",
      "pinned": false
    }
  ],
  "timeline": [
    [
      "01",
      "UTA",
      "A SvelteKit utility for YouTube video metadata and thumbnail workflows, alongside browser-based tools for user-selected local media. It does not extract YouTube video or audio streams."
    ],
    [
      "02",
      "GRAPHGARDEN",
      "A Python CLI adaptation that generates synthetic, date-adjusted Git commits and pushes them to a selected remote repository."
    ],
    [
      "03",
      "SPOTIFY ACTIVITY CARD",
      "A Vercel serverless image endpoint that reads Spotify activity through Lanyard and renders a PNG card using SVG, Sharp and Resvg."
    ],
    [
      "04",
      "FLUXBOX",
      "A temporary-email utility project, previously known as SZH Mail. Its current source and working feature set have not been independently verified."
    ],
    [
      "05",
      "FINDA",
      "A storefront project built around a distinctive orange, dark and beige visual identity. Current commerce functionality has not been independently verified."
    ],
    [
      "06",
      "SZH DEVELOPMENT",
      "A development initiative associated with custom development, cybersecurity and social-growth services; current delivery details are not independently verified."
    ],
    [
      "07",
      "PRETEND",
      "A multifunctional Discord bot project focused on server tools, automation and extensible workflows."
    ],
    [
      "08",
      "NAVITHINGY",
      "A previously listed desktop client project for Navidrome and Subsonic music servers. Current implementation details have not been re-audited."
    ],
    [
      "09",
      "TIDAL SUBSONIC",
      "A previously listed compatibility-layer project connecting Tidal and Subsonic workflows. Current implementation details have not been re-audited."
    ],
    [
      "10",
      "PEEKLESS",
      "A previously listed privacy-focused search project. Current implementation details have not been re-audited."
    ],
    [
      "11",
      "HERCULEAN ESPORTS",
      "An esports organization founded and owned by Abdullah; profile details are documented on the Esports page."
    ],
    [
      "12",
      "RELOADED 2.0",
      "A Roblox multiplayer game project focused on 5v5 modes, player progression, modular game systems and cross-platform controls."
    ]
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
  ],
  "architecture": {
    "portfolio": [
      "PORTFOLIO",
      "PROJECTS",
      "GITHUB",
      "LAB",
      "TERMINAL"
    ],
    "projects": [
      "UTA",
      "SPOTIFY ACTIVITY CARD",
      "GRAPHGARDEN",
      "PRETEND",
      "SZH",
      "FINDA",
      "FLUXBOX",
      "NAVITHINGY",
      "TIDAL SUBSONIC",
      "PEEKLESS",
      "RELOADED 2.0"
    ],
    "systems": [
      "YOUTUBE DATA API",
      "LANYARD",
      "SVG / PNG",
      "LOCAL MEDIA",
      "DISCORD",
      "GIT",
      "STORE EXPERIENCE",
      "TEMPORARY EMAIL",
      "ROBLOX STUDIO",
      "LUAU",
      "MULTIPLAYER GAME SYSTEMS"
    ]
  },
  "experimentTracks": [
    [
      "WEB APPLICATIONS",
      "SVELTEKIT / TYPESCRIPT / FRONTEND SYSTEMS",
      "TRACK / 001"
    ],
    [
      "API INTEGRATIONS",
      "YOUTUBE DATA API / LANYARD / OEMBED",
      "TRACK / 002"
    ],
    [
      "IMAGE RENDERING",
      "SVG / SHARP / RESVG / PNG",
      "TRACK / 003"
    ],
    [
      "DEVELOPER UTILITIES",
      "PYTHON / GIT / CLI WORKFLOWS",
      "TRACK / 004"
    ],
    [
      "INTERACTIVE UI",
      "MOTION / TERMINAL / INTERFACE EXPERIMENTS",
      "TRACK / 005"
    ],
    [
      "GAME DEVELOPMENT",
      "ROBLOX STUDIO / LUAU / MULTIPLAYER SYSTEMS",
      "TRACK / 006"
    ]
  ],
  "buildPlan": [
    [
      "CORE PROJECT",
      "UTA",
      "YouTube metadata, thumbnails and local media utilities."
    ],
    [
      "CLI EXPERIMENT",
      "GRAPHGARDEN",
      "Python and Git workflow adaptation with transparent synthetic-commit disclosure."
    ],
    [
      "IMAGE SYSTEM",
      "SPOTIFY ACTIVITY CARD",
      "Discord presence data rendered into a shareable PNG card."
    ],
    [
      "PINNED PROJECT",
      "FLUXBOX",
      "Temporary-email utility, previously known as SZH Mail."
    ],
    [
      "PRODUCT PROJECTS",
      "FINDA / FLUXBOX",
      "Storefront and temporary-email projects; current feature sets need verification."
    ],
    [
      "BOT / WEB",
      "PRETEND / SZH",
      "Discord tooling and previously featured web project work."
    ],
    [
      "EARLIER WORK",
      "NAVITHINGY / TIDAL SUBSONIC / PEEKLESS",
      "Previous projects retained in the project index."
    ],
    [
      "GAME PROJECT",
      "RELOADED 2.0",
      "Roblox game development across multiplayer modes, progression, UI and cross-platform input."
    ],
    [
      "PROJECT INDEX",
      "ALL PROJECTS",
      "The complete project collection, including pinned work and earlier experiments, lives in Project Explorer."
    ]
  ]
};
