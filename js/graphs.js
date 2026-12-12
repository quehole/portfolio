(function initArchitecture() {
    const graph = document.getElementById('architecture-graph');
    if (!graph) return;

    const projects = window.PORTFOLIO_DATA?.projects || [];
    if (!projects.length) {
        graph.innerHTML = '<p class="architecture-empty">Project information is currently unavailable.</p>';
        return;
    }

    const architectureNotes = {
        uta: {
            flow: 'YOUTUBE URL → URL PARSER → YOUTUBE DATA API / OEMBED → METADATA + THUMBNAIL → BROWSER EXPORT',
            detail: 'Local media follows a separate path: user-selected file → browser-side processing → locally generated output. YouTube links are used for metadata and thumbnails, not stream extraction.'
        },
        graphgarden: {
            flow: 'CLI INPUT → PYTHON WORKFLOW → TIMESTAMPED FILE UPDATE → GIT COMMIT',
            detail: 'A Git-based contribution-graph experiment adapted into a Python CLI. Generated timestamps and commits are synthetic and are not records of work completed on those dates.'
        },
        'spotify-activity': {
            flow: 'LANYARD API → NODE.JS SERVERLESS FUNCTION → SVG CARD → SHARP / RESVG → PNG',
            detail: 'Presence and listening data are composed into an SVG layout, artwork is processed with Sharp, and the final card is rendered as a shareable PNG with Resvg.'
        },
        fluxbox: {
            flow: 'WEB INTERFACE → TEMPORARY EMAIL WORKFLOW → MESSAGE VIEW',
            detail: 'Fluxbox is listed as a temporary-email utility. Its current source and provider-level architecture have not been re-audited, so this is a high-level product flow rather than a claim about specific services.'
        },
        finda: {
            flow: 'STOREFRONT → PRODUCT PRESENTATION → COMMERCE WORKFLOWS',
            detail: 'FINDA is documented as an e-commerce storefront project. The live implementation of checkout, inventory, payments and admin services has not been independently verified.'
        },
        szh: {
            flow: 'WEB EXPERIENCE → INTERACTIVE INTERFACES → PROJECT SYSTEMS',
            detail: 'The existing portfolio describes SZH as a web and systems project space. The current source has not been re-audited, so deeper service boundaries are not asserted here.'
        },
        pretend: {
            flow: 'DISCORD INTERACTION → BOT COMMANDS / EVENTS → COMMUNITY TOOLS',
            detail: 'Pretend is documented as a multifunctional Discord bot for server tools and automation. Specific internal modules and storage choices are not claimed without source verification.'
        },
        navithingy: {
            flow: 'DESKTOP CLIENT → SUBSONIC-COMPATIBLE SERVER',
            detail: 'A previously listed desktop client for Navidrome and Subsonic music servers. Its current implementation has not been re-audited.'
        },
        'tidal-subsonic': {
            flow: 'TIDAL WORKFLOW ↔ COMPATIBILITY LAYER ↔ SUBSONIC',
            detail: 'A previously listed compatibility-layer project. Current implementation details and service boundaries have not been re-audited.'
        },
        peekless: {
            flow: 'SEARCH INTERFACE → PRIVACY-FOCUSED QUERY WORKFLOW',
            detail: 'A previously listed privacy-focused search project. Its current indexing, proxying and data-handling architecture have not been re-audited.'
        },
        reloaded: {
            flow: 'PLAYER INPUT → CLIENT GAMEPLAY → SERVER VALIDATION → MATCH STATE → PLAYER PROGRESSION',
            detail: 'This is a high-level view of the documented Roblox game scope. Exact service boundaries and the completion state of individual systems have not been independently audited.'
        }
    };

    const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));

    const renderNode = (project, index) => {
        const summary = project.description || 'Project overview and implementation notes.';
        return `
            <button class="project-graph-node" type="button"
                data-project-node="${escapeHTML(project.id)}"
                aria-pressed="false">
                <span class="architecture-node-meta">
                    <i>${String(index + 1).padStart(2, '0')}</i>
                    <small>${escapeHTML(project.status || 'PROJECT')}</small>
                </span>
                <b>${escapeHTML(project.name)}</b>
                <span class="architecture-node-type">${escapeHTML(project.type || 'PROJECT')}</span>
                <p>${escapeHTML(summary)}</p>
                <span class="architecture-node-action">VIEW BUILD MAP <i>↗</i></span>
            </button>`;
    };

    graph.innerHTML = `
        <div class="architecture-overview">
            <div class="architecture-overview-copy">
                <span>PROJECT SYSTEM MAP</span>
                <p>Choose a project to see how its main parts connect, what it is built with, and where the implementation boundaries are known.</p>
            </div>
            <div class="architecture-count">
                <strong>${String(projects.length).padStart(2, '0')}</strong>
                <span>PROJECTS MAPPED</span>
            </div>
        </div>
        <div class="project-graph-nodes" role="group" aria-label="Choose a project">
            ${projects.map(renderNode).join('')}
        </div>
        <section class="architecture-detail" id="architecture-detail" aria-live="polite" aria-atomic="true">
            <span class="architecture-detail-kicker">PROJECT ARCHITECTURE</span>
            <h3>Select a project</h3>
            <p>Choose a project above to inspect its build flow, technology stack and implementation notes.</p>
        </section>`;

    const detail = graph.querySelector('#architecture-detail');

    const renderProject = project => {
        const note = architectureNotes[project.id] || {
            flow: 'PROJECT INTERFACE → APPLICATION LOGIC → SUPPORTING SERVICES',
            detail: 'The available project record does not document deeper implementation boundaries.'
        };
        const stages = note.flow.split('→').flatMap(segment => segment.split('↔')).map(stage => stage.trim()).filter(Boolean);
        const stack = (project.stack || []).filter(Boolean);
        const implementation = project.build || note.detail;
        const limitations = project.limitations || '';
        const flowMarkup = stages.map((stage, index) => `
            <li>
                <span>${String(index + 1).padStart(2, '0')}</span>
                <b>${escapeHTML(stage)}</b>
            </li>`).join('');
        const stackMarkup = stack.length
            ? stack.map(item => `<span>${escapeHTML(item)}</span>`).join('')
            : '<span>Not documented</span>';
        const projectLink = project.link
            ? `<a class="architecture-project-link" href="${escapeHTML(project.link)}" target="_blank" rel="noopener noreferrer">OPEN PROJECT <span>↗</span></a>`
            : '';

        detail.innerHTML = `
            <div class="architecture-detail-head">
                <div class="architecture-detail-title">
                    <span class="architecture-detail-kicker">${escapeHTML(project.status || 'PROJECT')} <i>/</i> ${escapeHTML(project.type || 'OVERVIEW')}</span>
                    <h3>${escapeHTML(project.name)}</h3>
                    <p>${escapeHTML(project.description || 'No project description is available.')}</p>
                </div>
                <div class="architecture-detail-actions">
                    ${project.role ? `<span class="architecture-role">${escapeHTML(project.role)}</span>` : ''}
                    ${projectLink}
                </div>
            </div>
            <div class="architecture-flow-panel">
                <div class="architecture-panel-heading">
                    <span>BUILD FLOW</span>
                    <small>${String(stages.length).padStart(2, '0')} STAGES</small>
                </div>
                <ol class="architecture-flow">${flowMarkup}</ol>
            </div>
            <div class="architecture-detail-panels">
                <div class="architecture-info-panel">
                    <span>TECH STACK</span>
                    <div class="architecture-stack">${stackMarkup}</div>
                </div>
                <div class="architecture-info-panel">
                    <span>IMPLEMENTATION</span>
                    <p>${escapeHTML(implementation)}</p>
                </div>
            </div>
            <div class="architecture-detail-notes">
                <div>
                    <span>ARCHITECTURE NOTES</span>
                    <p>${escapeHTML(note.detail)}</p>
                </div>
                ${limitations ? `<div><span>LIMITATIONS / SCOPE</span><p>${escapeHTML(limitations)}</p></div>` : ''}
            </div>`;
    };

    const selectProject = project => {
        graph.querySelectorAll('.project-graph-node').forEach(node => {
            const selected = node.dataset.projectNode === project.id;
            node.classList.toggle('selected', selected);
            node.setAttribute('aria-pressed', String(selected));
        });
        renderProject(project);
    };

    graph.addEventListener('click', event => {
        const node = event.target.closest('[data-project-node]');
        if (!node) return;
        const project = projects.find(item => item.id === node.dataset.projectNode);
        if (!project) return;
        selectProject(project);
        window.dispatchEvent(new CustomEvent('portfolio:log', {
            detail: { code: 'PROJECT', message: `opened ${project.name} architecture` }
        }));
    });

    selectProject(projects[0]);
})();