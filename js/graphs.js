(function initArchitecture() {
    const graph = document.getElementById('architecture-graph');
    if (!graph) return;
    const projects = window.PORTFOLIO_DATA?.projects || [];
    const architectureNotes = {
      uta: { flow: 'YOUTUBE URL → URL PARSER → YOUTUBE DATA API / OEMBED → METADATA + THUMBNAIL → BROWSER EXPORT', detail: 'Local media follows a separate path: user-selected file → browser-side processing → locally generated output. YouTube links are used for metadata and thumbnails, not stream extraction.' },
      graphgarden: { flow: 'CLI INPUT → PYTHON WORKFLOW → TIMESTAMPED FILE UPDATE → GIT COMMIT', detail: 'A Git-based contribution-graph experiment adapted into a Python CLI. Generated timestamps and commits are synthetic and are not records of work completed on those dates.' },
      'spotify-activity': { flow: 'LANYARD API → NODE.JS SERVERLESS FUNCTION → SVG CARD → SHARP / RESVG → PNG', detail: 'Presence and listening data are composed into an SVG layout, artwork is processed with Sharp, and the final card is rendered as a shareable PNG with Resvg.' },
      fluxbox: { flow: 'WEB INTERFACE → TEMPORARY EMAIL WORKFLOW → MESSAGE VIEW', detail: 'Fluxbox is listed as a temporary-email utility. Its current source and provider-level architecture have not been re-audited, so this is a high-level product flow rather than a claim about specific services.' },
      finda: { flow: 'STOREFRONT → PRODUCT PRESENTATION → COMMERCE WORKFLOWS', detail: 'FINDA is documented as an e-commerce storefront project. The live implementation of checkout, inventory, payments and admin services has not been independently verified.' },
      szh: { flow: 'WEB EXPERIENCE → INTERACTIVE INTERFACES → PROJECT SYSTEMS', detail: 'The existing portfolio describes SZH as a web and systems project space. The current source has not been re-audited, so deeper service boundaries are not asserted here.' },
      pretend: { flow: 'DISCORD INTERACTION → BOT COMMANDS / EVENTS → COMMUNITY TOOLS', detail: 'Pretend is documented as a multifunctional Discord bot for server tools and automation. Specific internal modules and storage choices are not claimed without source verification.' },
      navithingy: { flow: 'DESKTOP CLIENT → SUBSONIC-COMPATIBLE SERVER', detail: 'A previously listed desktop client for Navidrome and Subsonic music servers. Its current implementation has not been re-audited.' },
      'tidal-subsonic': { flow: 'TIDAL WORKFLOW ↔ COMPATIBILITY LAYER ↔ SUBSONIC', detail: 'A previously listed compatibility-layer project. Current implementation details and service boundaries have not been re-audited.' },
      peekless: { flow: 'SEARCH INTERFACE → PRIVACY-FOCUSED QUERY WORKFLOW', detail: 'A previously listed privacy-focused search project. Its current indexing, proxying and data-handling architecture have not been re-audited.' }
    };
    const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const nodes = projects.map((project,index)=>`<button class="project-graph-node" type="button" data-project-node="${escapeHTML(project.id)}" aria-expanded="false"><span>${String(index+1).padStart(2,'0')}</span><b>${escapeHTML(project.name)}</b><small>${escapeHTML(project.type)}</small><em>OPEN ARCHITECTURE + INFO ↗</em></button>`).join('');
    graph.innerHTML = `<div class="project-graph-hub"><span>QUEHOLE / PROJECT INDEX</span><strong>${projects.length} PROJECTS</strong><small>SELECT A PROJECT TO EXPAND ITS SYSTEM MAP</small></div><div class="project-graph-connector" aria-hidden="true"></div><div class="project-graph-nodes">${nodes}</div><section class="architecture-detail" id="architecture-detail" aria-live="polite"><span class="architecture-detail-kicker">PROJECT ARCHITECTURE</span><h3>Select a project</h3><p>Choose any project card above to inspect its architecture, stack and implementation notes.</p></section>`;
    const detail = graph.querySelector('#architecture-detail');
    graph.addEventListener('click', event => {
      const node = event.target.closest('[data-project-node]');
      if (!node) return;
      const project = projects.find(item => item.id === node.dataset.projectNode);
      if (!project) return;
      const wasOpen = node.getAttribute('aria-expanded') === 'true';
      graph.querySelectorAll('.project-graph-node').forEach(item => { item.classList.toggle('selected', item === node && !wasOpen); item.setAttribute('aria-expanded', String(item === node && !wasOpen)); });
      if (wasOpen) {
        detail.innerHTML = '<span class="architecture-detail-kicker">PROJECT ARCHITECTURE</span><h3>Select a project</h3><p>Choose any project card above to inspect its architecture, stack and implementation notes.</p>';
        return;
      }
      const note = architectureNotes[project.id] || {flow:'PROJECT INTERFACE → APPLICATION LOGIC → SUPPORTING SERVICES',detail:'The available project record does not document deeper implementation boundaries.'};
      detail.innerHTML = `<span class="architecture-detail-kicker">${escapeHTML(project.status)} / ${escapeHTML(project.type)}</span><h3>${escapeHTML(project.name)}</h3><p>${escapeHTML(project.description)}</p><div class="architecture-flow"><span>SYSTEM FLOW</span><strong>${escapeHTML(note.flow)}</strong></div><div class="architecture-detail-columns"><div><span>TECH STACK</span><p>${escapeHTML((project.stack || []).join(' · '))}</p></div><div><span>IMPLEMENTATION</span><p>${escapeHTML(project.build || note.detail)}</p></div></div><div class="architecture-detail-note"><span>ARCHITECTURE NOTES</span><p>${escapeHTML(note.detail)}</p></div>`;
      detail.scrollIntoView({behavior:'smooth',block:'nearest'});
      window.dispatchEvent(new CustomEvent('portfolio:log',{detail:{code:'PROJECT',message:`expanded ${project.name} architecture`}}));
    });
})();
