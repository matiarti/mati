/**
 * Public case studies (nav, sitemap, next-case chain). Draft pages stay on disk but are noindex.
 * To ship a case: add slug to PUBLISHED_CASE_SLUGS and remove from DRAFT_CASE_SLUGS.
 */
(function () {
  const PUBLISHED_CASE_SLUGS = new Set([
    'gotherapy',
    'forkeen',
    'pixelroads',
    'certta',
    'finbold',
    'aurelia',
  ]);

  const DRAFT_CASE_SLUGS = new Set([
    'vrib',
    'console',
    'origin',
    'zigloo',
    'combine',
    'technaujienos',
  ]);

  const NEXT_CASE = {
    gotherapy: { href: '/case-studies/forkeen', title: 'Forkeen' },
    forkeen: { href: '/case-studies/pixelroads', title: 'PixelRoads' },
    pixelroads: { href: '/case-studies/certta', title: 'Certta Pro' },
    certta: { href: '/case-studies/finbold', title: 'Finbold' },
    finbold: { href: '/case-studies/aurelia', title: 'Aurelia' },
    aurelia: { href: '/case-studies/gotherapy', title: 'GoTherapy' },
  };

  function slugFromCaseHref(href) {
    if (!href) return null;
    const match = String(href).match(/\/case-studies\/([^/?#]+)/);
    return match ? match[1] : null;
  }

  function currentCaseSlug() {
    const fromPath = slugFromCaseHref(window.location.pathname);
    if (fromPath) return fromPath;
    const page = document.body.getAttribute('data-i18n-page');
    if (page && page.startsWith('case-studies/')) {
      return page.slice('case-studies/'.length);
    }
    return null;
  }

  function stripDraftCaseLinks() {
    document.querySelectorAll('a[href*="/case-studies/"]').forEach((link) => {
      const slug = slugFromCaseHref(link.getAttribute('href'));
      if (!slug || PUBLISHED_CASE_SLUGS.has(slug)) return;

      if (link.classList.contains('archive-project')) {
        const span = document.createElement('span');
        span.className = link.className;
        span.textContent = link.textContent;
        link.getAttributeNames().forEach((name) => {
          if (name.startsWith('data-i18n')) span.setAttribute(name, link.getAttribute(name));
        });
        link.replaceWith(span);
        return;
      }

      if (link.closest('[data-dropdown-menu]')) {
        link.remove();
      }
    });
  }

  function syncNextCaseLink() {
    const pageSlug = currentCaseSlug();
    if (!pageSlug || !PUBLISHED_CASE_SLUGS.has(pageSlug)) return;
    const resolved = NEXT_CASE[pageSlug];
    if (!resolved) return;
    const link = document.querySelector('a.next-case');
    if (!link) return;
    link.setAttribute('href', resolved.href);
    const titleEl = link.querySelector('.next-case-title');
    if (titleEl) titleEl.textContent = `${resolved.title} →`;
  }

  function markDraftCasePage() {
    const slug = currentCaseSlug();
    if (slug && DRAFT_CASE_SLUGS.has(slug)) {
      document.body.dataset.caseDraft = 'true';
    }
  }

  function hideNextCaseOnDraftPages() {
    const slug = currentCaseSlug();
    if (!slug || !DRAFT_CASE_SLUGS.has(slug)) return;
    document.querySelector('a.next-case')?.remove();
  }

  function apply() {
    markDraftCasePage();
    stripDraftCaseLinks();
    hideNextCaseOnDraftPages();
    syncNextCaseLink();
  }

  window.SiteCases = {
    published: [...PUBLISHED_CASE_SLUGS],
    draft: [...DRAFT_CASE_SLUGS],
    apply,
  };

  if (document.body) apply();
  else document.addEventListener('DOMContentLoaded', apply);
})();