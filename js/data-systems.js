(function initDeveloperOS(){
    const data = window.PORTFOLIO_DATA;
    if (!data) return;

    const featuredGrid = document.getElementById('home-featured-grid');
    if (featuredGrid) {
        const featuredIds = ['uta', 'spotify-activity', 'graphgarden', 'finda'];
        const featured = featuredIds.map(id => data.projects.find(project => project.id === id)).filter(Boolean);
        featuredGrid.innerHTML = featured.map((project, index) => {
            const href = project.casePage || '#';
            const logo = project.logo ? `<img src="${project.logo}" alt="" loading="lazy" decoding="async">` : '';
            const stack = (project.stack || []).slice(0, 4).map(item => `<i>${escapeHTML(item)}</i>`).join('');
            const repo = project.repository ? `<a class="featured-source-link" href="${project.repository}" target="_blank" rel="noopener noreferrer">SOURCE ↗</a>` : '';
            return `<article class="home-featured-card">${logo}<span>${String(index + 1).padStart(2, '0')} / ${escapeHTML(project.type)}</span><strong>${escapeHTML(project.name)}</strong><p>${escapeHTML(project.description)}</p><small>ROLE / ${escapeHTML(project.role || 'PROJECT CONTRIBUTOR')}</small><div class="featured-stack">${stack}</div><div class="featured-card-actions"><a href="${href}">VIEW PROJECT ↗</a>${repo}</div></article>`;
        }).join('');
    }

    const buildGrid = document.getElementById('build-plan-grid');
    const projectLogos = Object.fromEntries(data.projects.filter(project => project.logo).map(project => [project.name.toLowerCase(), project.logo]));
    const safeImage = (src, alt, className = 'project-brand-logo') => `<img class="${className}" src="${src}" alt="${alt}" loading="lazy" onerror="this.hidden=true">`;
    if (buildGrid) buildGrid.innerHTML = data.buildPlan.map(([state,name,copy]) => { const logo = projectLogos[name.toLowerCase()]; return `<article class="build-plan-item">${logo ? safeImage(logo, `${name} logo`, 'build-plan-logo') : ''}<span>${state}</span><b>${name}</b><p>${copy}</p></article>`; }).join('');

    const tracks = document.getElementById('experiment-tracks');
    if (tracks) tracks.innerHTML = data.experimentTracks.map(([name,copy,id]) => `<article class="track-card"><span>${id}</span><strong>${name}</strong><p>${copy}</p></article>`).join('');

    const explorer = document.getElementById('project-explorer-grid');
    if (explorer) {
        const pinned = data.projects.filter(project => project.pinned);
        const others = data.projects.filter(project => !project.pinned);
        const renderProject = (project, index) => {
            const stack = project.stack.map(item => `<span>${item}</span>`).join('');
            const hasExternalLink = project.link && /^https?:\/\//i.test(project.link);
            const caseAction = project.casePage
                ? `<a class="project-case-link" href="${project.casePage}">VIEW PROJECT FILE →</a>`
                : '';
            const externalAction = hasExternalLink
                ? `<a href="${project.link}" target="_blank" rel="noopener noreferrer">${escapeHTML(project.linkLabel || 'OPEN LIVE PROJECT')} ↗</a>`
                : `<span class="project-unavailable">NO PUBLIC LINK LISTED</span>`;
            const repositoryAction = project.repository
                ? `<a href="${project.repository}" target="_blank" rel="noopener noreferrer">SOURCE REPOSITORY ↗</a>`
                : '';
            const role = project.role ? `<span class="project-os-role">ROLE / ${escapeHTML(project.role)}</span>` : '';
            return `<article class="project-os-card ${project.pinned ? 'is-pinned' : ''}" data-project-type="${escapeHTML(project.type || '')}" data-project-status="${escapeHTML(project.status || '')}">${project.logo ? safeImage(project.logo, `${project.name} logo`) : ''}<span class="project-os-status">${project.pinned ? '★ PINNED / ' : ''}${project.status}</span><h3>${escapeHTML(project.name)}</h3><p>${escapeHTML(project.description)}</p>${role}<div class="project-os-stack">${stack}</div><div class="project-os-actions">${caseAction}${externalAction}${repositoryAction}</div></article>`;
        };
        explorer.innerHTML = `<div class="project-group-label">PINNED PROJECTS <span>04 / FEATURED</span></div>${pinned.map(renderProject).join('')}<div class="project-group-label">MORE PROJECTS <span>${String(others.length).padStart(2,'0')} / INDEXED</span></div>${others.map(renderProject).join('')}`;
    }

    const vault = document.getElementById('vault-grid');
    if (vault) vault.innerHTML = data.codeVault.map(item => `<article class="vault-card"><div class="vault-head"><span>${item.label}</span><span>${item.language}</span></div><p>${item.description}</p><pre>${escapeHTML(item.code)}</pre><div class="vault-copy">SOURCE / LOCAL PORTFOLIO IMPLEMENTATION</div></article>`).join('');

    const projectCount = document.getElementById('os-project-count');
    const activeCount = document.getElementById('os-active-count');
    if (projectCount) projectCount.textContent = String(data.projects.length).padStart(2,'0');
    if (activeCount) activeCount.textContent = String(data.projects.filter(p => p.status.includes('ACTIVE') || p.status.includes('NOW BUILDING')).length).padStart(2,'0');

    function escapeHTML(value){return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));}

    document.querySelectorAll('[data-os-target]').forEach(button => button.addEventListener('click', () => {
        const id = button.dataset.osTarget;
        document.getElementById(id)?.scrollIntoView({behavior:'smooth', block:'start'});
        window.dispatchEvent(new CustomEvent('portfolio:log',{detail:{code:'OS',message:`opened ${id}`}}));
    }));

    const syncTime = document.getElementById('os-sync-time');
    const tick = () => { if (syncTime) syncTime.textContent = new Date().toLocaleTimeString('en-GB',{hour12:false}); };
    tick(); setInterval(tick,1000);
})();

/* ------------------------------
   Public GitHub event matrix
------------------------------ */
(function initContributionMatrix(){
    const grid = document.getElementById('contribution-grid');
    const summary = document.getElementById('contribution-summary');
    if (!grid) return;
    const username = 'quehole';
    const day = 86400000;
    const today = new Date(); today.setHours(0,0,0,0);
    const start = new Date(today.getTime() - 364 * day);
    start.setDate(start.getDate() - start.getDay());
    const dates = Array.from({length:371},(_,i)=>new Date(start.getTime()+i*day));
    const render = (counts) => {
        grid.innerHTML = dates.map(date => {
            const key = [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
            const count = counts.get(key) || 0;
            const level = count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 7 ? 3 : 4;
            const future = date > today;
            return `<span class="contribution-cell" data-level="${future ? 'future' : level}" title="${key} / ${count} contributions"></span>`;
        }).join('');
    };
    grid.innerHTML = '<span class="contribution-loading">LOADING CONTRIBUTIONS…</span>';
    const controller = new AbortController();
    const requestTimeout = setTimeout(() => controller.abort(), 9000);
    fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`,{headers:{Accept:'application/json'},signal:controller.signal})
      .finally(() => clearTimeout(requestTimeout))
      .then(response => { if(!response.ok) throw new Error('Contribution data unavailable'); return response.json(); })
      .then(payload => {
          const counts = new Map((payload.contributions || []).map(item => [item.date, Number(item.count)||0]));
          render(counts);
          const total = (payload.contributions || []).reduce((sum,item)=>sum+(Number(item.count)||0),0);
          if (summary) summary.textContent = `${total.toLocaleString()} CONTRIBUTIONS / LAST 12 MONTHS`;
          window.dispatchEvent(new CustomEvent('portfolio:log',{detail:{code:'GITHUB',message:'contribution matrix synced'}}));
      })
      .catch(() => {
          const fallback = document.createElement('div');
          fallback.className = 'contribution-live-fallback';
          const chartLink = document.createElement('a');
          chartLink.href = `https://github.com/${username}`;
          chartLink.target = '_blank';
          chartLink.rel = 'noopener noreferrer';
          chartLink.setAttribute('aria-label', 'Open GitHub contribution history');
          const chart = document.createElement('img');
          chart.src = `https://ghchart.rshah.org/454541/${username}`;
          chart.alt = `GitHub contribution history for ${username}`;
          chart.loading = 'lazy';
          chart.onerror = () => {
              chart.remove();
              chartLink.textContent = 'VIEW CONTRIBUTION HISTORY ON GITHUB ↗';
          };
          chartLink.appendChild(chart);
          const profileLink = document.createElement('a');
          profileLink.href = `https://github.com/${username}`;
          profileLink.target = '_blank';
          profileLink.rel = 'noopener noreferrer';
          profileLink.textContent = 'OPEN GITHUB PROFILE ↗';
          fallback.append(chartLink, profileLink);
          grid.replaceChildren(fallback);
          if(summary) summary.textContent='GITHUB CONTRIBUTION HISTORY';
      });
})();

/* ------------------------------
   GitHub repository + Pages deployment status
------------------------------ */
(function initDeploymentStatus(){
    const state = document.getElementById('deployment-state');
    const github = document.getElementById('deployment-github');
    const publicTarget = document.getElementById('deployment-public');
    const note = document.getElementById('deployment-note');
    const site = document.getElementById('deployment-site');
    if (!state && !github && !publicTarget) return;

    const request = async (url) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 9000);
        try {
            const response = await fetch(url, { headers:{ Accept:'application/vnd.github+json' }, signal:controller.signal });
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
            return response.json();
        } finally { clearTimeout(timeout); }
    };
    const set = (node, value) => { if (node) node.textContent = value; };
    set(state, 'CHECKING'); set(github, 'CHECKING'); set(publicTarget, 'CHECKING'); set(site, 'CHECKING');

    Promise.allSettled([
        request('https://api.github.com/repos/quehole/portfolio'),
        request('https://api.github.com/repos/quehole/portfolio/pages')
    ]).then(([repoResult, pagesResult]) => {
        const repo = repoResult.status === 'fulfilled' ? repoResult.value : null;
        const pages = pagesResult.status === 'fulfilled' ? pagesResult.value : null;
        set(github, repo ? 'REACHABLE' : 'UNAVAILABLE');
        if (repo) {
            const updated = repo.pushed_at ? new Date(repo.pushed_at) : null;
            const stamp = updated && !Number.isNaN(updated.getTime()) ? updated.toLocaleString() : 'timestamp unavailable';
            set(state, 'CHECKED');
            if (note) note.textContent = `GitHub repository API responded. Latest repository push: ${stamp}. This is not a deployment timestamp.`;
        } else {
            set(state, 'PARTIAL');
            if (note) note.textContent = 'The GitHub repository endpoint could not be reached. No synchronization claim is available.';
        }
        if (pages) {
            const status = String(pages.status || 'unknown').toUpperCase();
            set(publicTarget, status);
            set(site, pages.html_url ? 'CONFIGURED' : 'URL UNAVAILABLE');
            if (note && pages.updated_at) note.textContent += ` Pages status: ${status}; Pages metadata updated ${new Date(pages.updated_at).toLocaleString()}.`;
        } else {
            set(publicTarget, 'UNAVAILABLE');
            set(site, 'NOT VERIFIED');
            if (note) note.textContent += ' GitHub Pages deployment metadata is unavailable; the live site is not inferred from repository reachability.';
        }
    });
})();

/* ------------------------------
   Project network
------------------------------ */
(function initProjectNetwork(){
    const canvas = document.getElementById('network-canvas');
    if (!canvas) return;
    const nodes = [
      ['core','QUEHOLE','portfolio / project index',50,50],
      ['projects','CORE SOFTWARE','Uta / Spotify Activity / GraphGarden',18,22],
      ['products','DIGITAL PRODUCTS','FINDA / Fluxbox',82,22],
      ['community','COMMUNITY TOOLS','Pretend / SZH',18,78],
      ['previous','PREVIOUS PROJECTS','Navithingy / Tidal Subsonic / Peekless',82,78],
      ['github','GITHUB','repositories / contribution activity',50,12]
    ];
    const positions = new Map();
    canvas.innerHTML = `<svg class="network-svg" viewBox="0 0 1000 500" preserveAspectRatio="none"></svg>` + nodes.map(([id,label,copy,x,y]) => `<button class="network-node ${id==='core'?'core':''}" data-network-node="${id}" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%)"><b>${label}</b><span>${copy}</span></button>`).join('');
    const svg = canvas.querySelector('svg');
    const connections = [['core','projects'],['core','products'],['core','community'],['core','previous'],['core','github']];
    const draw = () => {
      svg.innerHTML='';
      connections.forEach(([a,b])=>{
        const A=canvas.querySelector(`[data-network-node="${a}"]`), B=canvas.querySelector(`[data-network-node="${b}"]`); if(!A||!B)return;
        const ar=A.getBoundingClientRect(), br=B.getBoundingClientRect(), cr=canvas.getBoundingClientRect();
        const x1=(ar.left+ar.width/2-cr.left)/cr.width*1000, y1=(ar.top+ar.height/2-cr.top)/cr.height*500;
        const x2=(br.left+br.width/2-cr.left)/cr.width*1000, y2=(br.top+br.height/2-cr.top)/cr.height*500;
        const line=document.createElementNS('http://www.w3.org/2000/svg','line'); line.setAttribute('x1',x1);line.setAttribute('y1',y1);line.setAttribute('x2',x2);line.setAttribute('y2',y2);line.setAttribute('class','network-line');svg.appendChild(line);
      });
    };
    const nodeElements=[...canvas.querySelectorAll('.network-node')];
    nodeElements.forEach(node=>{
      const drag={active:false,x:0,y:0};
      node.addEventListener('pointerdown',e=>{drag.active=true;drag.x=e.clientX;drag.y=e.clientY;node.setPointerCapture(e.pointerId);node.style.cursor='grabbing';});
      node.addEventListener('pointermove',e=>{if(!drag.active)return; const rect=canvas.getBoundingClientRect(); const left=Math.min(96,Math.max(4,(parseFloat(node.style.left)||50)+(e.clientX-drag.x)/rect.width*100)); const top=Math.min(94,Math.max(6,(parseFloat(node.style.top)||50)+(e.clientY-drag.y)/rect.height*100)); node.style.left=left+'%';node.style.top=top+'%';drag.x=e.clientX;drag.y=e.clientY;draw();});
      node.addEventListener('pointerup',()=>{drag.active=false;node.style.cursor='grab';});
      node.addEventListener('click',()=>{if(Math.abs(drag.x) < 3) window.dispatchEvent(new CustomEvent('portfolio:log',{detail:{code:'NETWORK',message:`selected ${node.dataset.networkNode}`}}));});
    });
    window.addEventListener('resize',draw); setTimeout(draw,50);
})();

/* ------------------------------
   Evolving unknown system
------------------------------ */
(function evolveUnknown(){
    const body=document.querySelector('#unknown-overlay .unknown-body'); if(!body)return;
    const key='portfolio-unknown-visits';
    const visits=Number(localStorage.getItem(key)||0)+1; localStorage.setItem(key,String(Math.min(visits,9)));
    if(visits>=3){
      const pre=body.querySelector('pre');
      if(pre) pre.textContent = '$ whoami\nvisitor\n\n$ status\nACTIVE\n\n$ layer\n'+(visits>=6?'DEEP ACCESS':'PARTIAL ACCESS')+'\n\n$ exit\nRoute remains open.';
    }
})();

/* ------------------------------
   GitHub public activity feed
------------------------------ */
