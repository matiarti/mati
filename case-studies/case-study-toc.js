(function initCaseStudyToc() {
  const pageId = document.body?.getAttribute('data-i18n-page') || '';
  if (!pageId.startsWith('case-studies/')) return;
  if (document.body.dataset.csToc === 'off') return;

  const railMq = window.matchMedia('(min-width: 1280px)');
  const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COLLAPSED_KEY = 'csTocCollapsed';

  const readCollapsed = () => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) !== '0';
    } catch {
      return true;
    }
  };

  const writeCollapsed = (value) => {
    try {
      localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0');
    } catch { /* storage unavailable */ }
  };

  const slugify = (text) =>
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'section';

  const getLabelText = (el) => (el?.textContent || '').trim();

  const shortTocLabel = (label) => {
    let s = label
      .replace(/^\d{1,2}\s*·\s*/i, '')
      .replace(/^phase\s+\d+\s*·\s*/i, '')
      .trim();
    if (s.length > 36) {
      const tail = s.split('·').pop()?.trim();
      if (tail && tail.length < s.length) s = tail;
    }
    return s;
  };

  const pickIconKey = (label) => {
    const t = label.toLowerCase();
    if (/overview|intro|context/.test(t)) return 'overview';
    if (/brief|challenge/.test(t)) return 'brief';
    if (/thesis|principle/.test(t)) return 'thesis';
    if (/role|hats i wore/.test(t)) return 'role';
    if (/research|audit|investigat|phase 1/.test(t)) return 'research';
    if (/key decision|decision|phase 2/.test(t)) return 'decisions';
    if (/design system|phase 3|\bsystem\b/.test(t)) return 'system';
    if (/\bai\b|assist/.test(t)) return 'spark';
    if (/adopt|rollout|consolidat|front-end|implementation/.test(t)) return 'ship';
    if (/prove|metric|measure/.test(t)) return 'metrics';
    if (/result|outcome|deliverable/.test(t)) return 'outcomes';
    if (/brand|studio|website/.test(t)) return 'brand';
    return 'section';
  };

  const isKeySection = (section) => {
    const el = section.el;
    if (el?.hasAttribute('data-cs-toc-key')) return true;
    const label = (section.label || getLabelText(el) || '').toLowerCase();
    if (section.icon === 'overview') return true;
    if (/\bkey (decisions?|turns?)\b/.test(label)) return true;
    if (/design system|system &/.test(label)) return true;
    if (/\boutcomes?\b/.test(label)) return true;
    if (/\bthe brief\b/.test(label)) return true;
    if (/\bthesis\b/.test(label)) return true;
    if (/prove it|how we.*prove/.test(label)) return true;
    return false;
  };

  const MENU_TOGGLE_ICONS =
    '<svg class="nav-menu-toggle__icon nav-menu-toggle__icon--open" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
    '<svg class="nav-menu-toggle__icon nav-menu-toggle__icon--close" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  const ICONS = {
    overview:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 6.5h16M4 12h11M4 17.5h14"/></svg>',
    brief:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>',
    thesis:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
    role:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 19c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5"/></svg>',
    research:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16 21 21"/></svg>',
    decisions:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9 6h12M9 12h12M9 18h8"/><circle cx="4" cy="6" r="1.25" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.25" fill="currentColor" stroke="none"/></svg>',
    system:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    spark:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.2 4.2L17 8l-3.8 1.2L12 14l-1.2-4.8L7 8l3.8-.8z"/></svg>',
    ship:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V8"/><path d="m5 12 7-7 7 7"/><path d="M5 22h14"/></svg>',
    metrics:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
    outcomes:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    brand:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16M6 16l6-12 6 12"/></svg>',
    section:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="2.25"/></svg>',
  };

  const collectSections = () => {
    const sections = [];
    const usedIds = new Set();

    const assignId = (el, base) => {
      let id = base;
      let n = 2;
      while (usedIds.has(id) || document.getElementById(id)) {
        id = `${base}-${n}`;
        n += 1;
      }
      el.id = id;
      usedIds.add(id);
      return id;
    };

    const overviewEl =
      document.querySelector('.cs-intro-cta + .cs-description') ||
      document.querySelector('.cs-meta-panel--facts + .cs-description') ||
      document.querySelector('.cs-meta-panel--brief + .cs-description') ||
      document.querySelector('.cs-meta-panel + .cs-description') ||
      document.querySelector('.cs-description');

    if (overviewEl) {
      const overviewLabel =
        window.I18n?.get?.('toc.overview') ||
        (document.documentElement.lang === 'pt' ? 'Visão geral' : 'Overview');
      const id = overviewEl.id || assignId(overviewEl, 'cs-overview');
      sections.push({ id, label: overviewLabel, icon: 'overview', el: overviewEl });
    }

    document.querySelectorAll('[data-cs-toc-section]').forEach((el) => {
      const label = el.getAttribute('data-cs-toc-label') || getLabelText(el);
      const icon = el.getAttribute('data-cs-toc-icon') || pickIconKey(label);
      const id = el.id || assignId(el, slugify(label));
      sections.push({ id, label, icon, el });
    });

    document.querySelectorAll('p.cs-label:not(.cs-label--sub)').forEach((labelEl) => {
      if (labelEl.closest('[data-cs-toc-ignore]')) return;
      if (labelEl.hasAttribute('data-cs-toc-section')) return;
      const label = getLabelText(labelEl);
      if (!label) return;
      const icon = pickIconKey(label);
      const id = labelEl.id || assignId(labelEl, slugify(label));
      sections.push({ id, label, icon, el: labelEl });
    });

    const seen = new Set();
    return sections
      .filter((s) => {
        if (seen.has(s.id)) return false;
        seen.add(s.id);
        return true;
      })
      .map((s) => ({ ...s, key: isKeySection(s) }));
  };

  let sections = collectSections();
  const minSections = Number(document.body.dataset.csTocMin || 4);
  if (sections.length < minSections) return;

  let fabRoot = null;
  let backdrop = null;
  let panel = null;
  let listEl = null;
  let toggleBtn = null;
  let observer = null;
  let activeId = sections[0]?.id;
  let isCollapsed = readCollapsed();
  let onEscape = null;
  let onDocClick = null;

  const scrollToId = (id) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: motionMq.matches ? 'auto' : 'smooth', block: 'start' });
  };

  const resolveSectionLabel = (section) => {
    if (section.icon === 'overview') {
      return window.I18n?.get?.('toc.overview') || section.label;
    }
    if (section.el?.classList?.contains('cs-label')) {
      return getLabelText(section.el) || section.label;
    }
    return section.label;
  };

  const onSectionLinkClick = (section) => (e) => {
    e.preventDefault();
    scrollToId(section.id);
    history.replaceState(null, '', `#${section.id}`);
    setActive(section.id);
    if (!isCollapsed) setCollapsed(true);
  };

  const buildLink = (section) => {
    const link = document.createElement('a');
    link.className = 'cs-toc-rail__link nav-btn';
    link.dataset.sectionId = section.id;
    link.href = `#${section.id}`;
    const short = shortTocLabel(section.label);
    link.setAttribute('aria-label', section.label);
    link.innerHTML = `<span class="cs-toc-rail__icon">${ICONS[section.icon] || ICONS.section}</span><span class="cs-toc-rail__label">${short}</span>`;
    link.addEventListener('click', onSectionLinkClick(section));
    return link;
  };

  const syncToggleA11y = () => {
    if (!toggleBtn) return;
    const expandLabel = window.I18n?.get?.('toc.expand') || 'Expand section list';
    const collapseLabel = window.I18n?.get?.('toc.collapse') || 'Collapse section list';
    toggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
    toggleBtn.setAttribute('aria-label', isCollapsed ? expandLabel : collapseLabel);
  };

  const setCollapsed = (collapsed) => {
    isCollapsed = collapsed;
    if (!fabRoot) return;
    document.body.classList.toggle('is-cs-toc-open', !collapsed);
    if (panel) panel.inert = collapsed;
    writeCollapsed(collapsed);
    syncToggleA11y();
  };

  const syncLabels = () => {
    if (!panel) return;
    const backLabel = panel.querySelector('.cs-toc-rail__back-label');
    const backCopy = window.I18n?.get?.('toc.backToWork') || 'Back to work';
    if (backLabel) backLabel.textContent = backCopy;
    syncToggleA11y();

    panel.querySelectorAll('.cs-toc-rail__link').forEach((link) => {
      const id = link.dataset.sectionId;
      const section = sections.find((s) => s.id === id);
      if (!section) return;
      const full = resolveSectionLabel(section);
      section.label = full;
      const short = shortTocLabel(full);
      const labelEl = link.querySelector('.cs-toc-rail__label');
      if (labelEl) labelEl.textContent = short;
      link.setAttribute('aria-label', full);
    });
  };

  const setActive = (id) => {
    if (!id || !panel) return;
    activeId = id;
    panel.querySelectorAll('.cs-toc-rail__link').forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
    });
  };

  const mountRail = () => {
    if (fabRoot) return;

    backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.className = 'nav-fab__backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.tabIndex = -1;
    backdrop.addEventListener('click', () => setCollapsed(true));

    fabRoot = document.createElement('div');
    fabRoot.className = 'nav-fab cs-toc-fab';

    panel = document.createElement('nav');
    panel.className = 'nav-panel cs-toc-panel';
    panel.id = 'cs-toc-panel';
    panel.setAttribute('aria-label', 'Case study sections');

    const back = document.createElement('a');
    back.className = 'cs-toc-rail__back nav-btn';
    back.href = '/';
    back.innerHTML =
      '<span class="cs-toc-rail__back-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18 9 12l6-6"/></svg></span>' +
      '<span class="cs-toc-rail__back-label" data-i18n="toc.backToWork">Back to work</span>';

    listEl = document.createElement('ol');
    listEl.className = 'cs-toc-rail__list';
    listEl.id = 'cs-toc-rail-list';

    sections.forEach((section) => {
      const li = document.createElement('li');
      li.className = 'cs-toc-rail__item';
      if (section.key) li.classList.add('cs-toc-rail__item--key');
      li.append(buildLink(section));
      listEl.append(li);
    });

    panel.append(back, listEl);

    toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'nav-menu-toggle nav-fab__toggle nav-fab-glass';
    toggleBtn.setAttribute('data-cs-toc-toggle', '');
    toggleBtn.setAttribute('aria-controls', 'cs-toc-panel');
    toggleBtn.innerHTML = MENU_TOGGLE_ICONS;
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setCollapsed(!isCollapsed);
    });

    fabRoot.append(toggleBtn);
    document.body.append(backdrop, panel, fabRoot);
    document.body.classList.add('has-cs-toc-fab');

    onEscape = (e) => {
      if (e.key === 'Escape' && !isCollapsed) setCollapsed(true);
    };
    onDocClick = (e) => {
      if (isCollapsed) return;
      if (fabRoot.contains(e.target) || panel.contains(e.target)) return;
      setCollapsed(true);
    };

    document.addEventListener('keydown', onEscape);
    document.addEventListener('click', onDocClick);

    setCollapsed(isCollapsed);
    syncLabels();
    setActive(activeId);

    observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) setActive(visible[0].target.id);
      },
      {
        rootMargin: '-38% 0px -48% 0px',
        threshold: [0, 0.15, 0.4, 1],
      }
    );

    sections.forEach((s) => observer.observe(s.el));
  };

  const unmountRail = () => {
    observer?.disconnect();
    observer = null;
    if (onEscape) document.removeEventListener('keydown', onEscape);
    if (onDocClick) document.removeEventListener('click', onDocClick);
    onEscape = null;
    onDocClick = null;
    backdrop?.remove();
    panel?.remove();
    fabRoot?.remove();
    backdrop = null;
    fabRoot = null;
    panel = null;
    listEl = null;
    toggleBtn = null;
    document.body.classList.remove('has-cs-toc-fab', 'is-cs-toc-open');
  };

  const onMqChange = () => {
    if (railMq.matches) mountRail();
    else unmountRail();
  };

  railMq.addEventListener('change', onMqChange);
  onMqChange();

  const remountRail = () => {
    if (!railMq.matches) return;
    const keepCollapsed = isCollapsed;
    unmountRail();
    sections = collectSections();
    if (sections.length < minSections) return;
    isCollapsed = keepCollapsed;
    activeId = sections[0]?.id;
    mountRail();
  };

  document.addEventListener('i18n:applied', () => {
    sections = collectSections();
    if (sections.length < minSections) {
      unmountRail();
      return;
    }
    if (fabRoot) remountRail();
  });
})();