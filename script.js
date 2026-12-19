// Nav: hide on scroll down, show on scroll up (after leaving the top)
const nav = document.querySelector('.nav');
if (nav) {
  let lastScrollY = window.scrollY;
  const topOffset = 72;

  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > topOffset);
    if (y <= topOffset) {
      nav.classList.remove('is-hidden');
    } else if (y > lastScrollY) {
      nav.classList.add('is-hidden');
    } else if (y < lastScrollY) {
      nav.classList.remove('is-hidden');
    }
    lastScrollY = y;
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

// Nav dropdowns
const dropdowns = document.querySelectorAll('[data-dropdown]');

function closeAllDropdowns(except) {
  dropdowns.forEach((dd) => {
    if (dd === except) return;
    dd.querySelector('[data-dropdown-menu]').classList.remove('is-open');
    dd.querySelector('[data-dropdown-trigger]').setAttribute('aria-expanded', 'false');
  });
}

dropdowns.forEach((dd) => {
  const trigger = dd.querySelector('[data-dropdown-trigger]');
  const menu = dd.querySelector('[data-dropdown-menu]');

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains('is-open');
    closeAllDropdowns(isOpen ? null : dd);
    menu.classList.toggle('is-open', !isOpen);
    trigger.setAttribute('aria-expanded', String(!isOpen));
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeAllDropdowns());
  });
});

document.addEventListener('click', () => closeAllDropdowns());
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllDropdowns();
    closeMobileNavMenu();
  }
});

const closeMobileNavMenu = () => {
  const toggle = document.querySelector('[data-nav-menu-toggle]');
  const panel = document.getElementById('nav-panel');
  if (!document.body.classList.contains('is-nav-menu-open')) return;
  document.body.classList.remove('is-nav-menu-open');
  if (panel) panel.inert = window.matchMedia('(max-width: 640px)').matches;
  toggle?.setAttribute('aria-expanded', 'false');
  const openLabel = toggle?.dataset.menuOpenLabel || 'Open menu';
  toggle?.setAttribute('aria-label', openLabel);
};

(function initMobileNav() {
  const navEl = document.querySelector('.nav');
  const navRight = document.querySelector('.nav-right');
  const utilities = navRight?.querySelector('.nav-utilities');
  if (!navEl || !navRight || !utilities || document.querySelector('[data-nav-menu-toggle]')) return;

  const panel = document.createElement('div');
  panel.className = 'nav-panel';
  panel.id = 'nav-panel';

  const fab = document.createElement('div');
  fab.className = 'nav-fab';

  const backdrop = document.createElement('button');
  backdrop.type = 'button';
  backdrop.className = 'nav-fab__backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.tabIndex = -1;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-menu-toggle nav-fab__toggle nav-fab-glass';
  toggle.setAttribute('data-nav-menu-toggle', '');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'nav-panel');
  toggle.setAttribute('aria-label', 'Open menu');
  toggle.setAttribute('data-i18n-attr', 'aria-label:nav.menuOpenAria');
  toggle.dataset.menuOpenLabel = 'Open menu';
  toggle.dataset.menuCloseLabel = 'Close menu';
  toggle.innerHTML = `<svg class="nav-menu-toggle__icon nav-menu-toggle__icon--open" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><svg class="nav-menu-toggle__icon nav-menu-toggle__icon--close" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

  while (navRight.firstChild && navRight.firstChild !== utilities) {
    panel.appendChild(navRight.firstChild);
  }
  navRight.insertBefore(panel, utilities);

  fab.appendChild(toggle);
  document.body.append(backdrop, fab);

  const isMobileNav = () => window.matchMedia('(max-width: 640px)').matches;
  const mobileMq = window.matchMedia('(max-width: 640px)');

  const placePanel = () => {
    if (mobileMq.matches) {
      if (panel.parentElement !== document.body) {
        document.body.insertBefore(panel, fab);
      }
      return;
    }
    if (panel.parentElement !== navRight) {
      navRight.insertBefore(panel, utilities);
    }
  };

  const syncPanelInert = () => {
    if (!isMobileNav()) {
      panel.inert = false;
      return;
    }
    panel.inert = !document.body.classList.contains('is-nav-menu-open');
  };

  const setMenuOpen = (open) => {
    if (!isMobileNav()) return;
    document.body.classList.toggle('is-nav-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute(
      'aria-label',
      open ? (toggle.dataset.menuCloseLabel || 'Close menu') : (toggle.dataset.menuOpenLabel || 'Open menu'),
    );
    syncPanelInert();
    if (!open) closeAllDropdowns();
  };

  const resetMobileNavForDesktop = () => {
    if (isMobileNav()) return;
    document.body.classList.remove('is-nav-menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', toggle.dataset.menuOpenLabel || 'Open menu');
    syncPanelInert();
    closeAllDropdowns();
  };

  syncPanelInert();

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenuOpen(!document.body.classList.contains('is-nav-menu-open'));
  });

  backdrop.addEventListener('click', () => setMenuOpen(false));

  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('is-nav-menu-open')) return;
    if (fab.contains(e.target) || panel.contains(e.target)) return;
    setMenuOpen(false);
  });

  panel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  mobileMq.addEventListener('change', () => {
    placePanel();
    if (mobileMq.matches) {
      syncPanelInert();
    } else {
      resetMobileNavForDesktop();
    }
  });
  placePanel();
  resetMobileNavForDesktop();

  const syncMenuToggleLabels = () => {
    const open = window.I18n?.get('nav.menuOpenAria');
    const close = window.I18n?.get('nav.menuCloseAria');
    if (open) toggle.dataset.menuOpenLabel = open;
    if (close) toggle.dataset.menuCloseLabel = close;
    if (!document.body.classList.contains('is-nav-menu-open')) {
      toggle.setAttribute('aria-label', toggle.dataset.menuOpenLabel || 'Open menu');
    }
  };

  document.addEventListener('i18n:applied', syncMenuToggleLabels);
})();

const getTheme = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

const setTheme = (theme) => {
  try {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.removeItem('theme');
    }
  } catch (e) { /* storage unavailable */ }
};

const themeToggle = document.querySelector('[data-theme-toggle]');
themeToggle?.addEventListener('click', () => {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark');
});

const langToggles = document.querySelectorAll('[data-lang-toggle]');

const syncLangToggleUi = (locale) => {
  const label = locale === 'pt' ? 'PT' : 'EN';
  langToggles.forEach((btn) => {
    btn.setAttribute('data-active', locale);
    const labelEl = btn.querySelector('[data-lang-toggle-label]');
    if (labelEl) labelEl.textContent = label;
  });
};

const setLocale = (locale) => {
  const lang = locale === 'pt' ? 'pt-BR' : 'en';
  document.documentElement.setAttribute('data-lang', locale);
  document.documentElement.lang = lang;
  try {
    localStorage.setItem('locale', locale);
  } catch (e) { /* ignore */ }

  syncLangToggleUi(locale);
  window.I18n?.apply(locale);
};

const initLocale = document.documentElement.getAttribute('data-lang') || 'en';
setLocale(initLocale);

const toggleLocale = () => {
  const current = document.documentElement.getAttribute('data-lang') || 'en';
  setLocale(current === 'pt' ? 'en' : 'pt');
};

langToggles.forEach((btn) => {
  btn.addEventListener('click', toggleLocale);
});

// Local time
const localTimeEl = document.getElementById('localTime');
if (localTimeEl) {
  const updateTime = () => {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    const isPt = document.documentElement.getAttribute('data-lang') === 'pt';
    const suffix = isPt
      ? (window.I18n?.get('time.localSuffix') || 'horário local')
      : 'Local';
    localTimeEl.textContent = `${hours}:${minutes}${ampm} ${suffix}`;
  };
  updateTime();
  setInterval(updateTime, 30000);
  document.addEventListener('i18n:applied', updateTime);
}

// Year
document.getElementById('year').textContent = `© ${new Date().getFullYear()}`;

// Scroll reveal
const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

revealEls.forEach((el) => observer.observe(el));

document.querySelectorAll('video').forEach((video) => {
  video.muted = true;
  video.defaultMuted = true;
  if (!video.hasAttribute('muted')) video.setAttribute('muted', '');
});

const primaryVideoSource = (video) => {
  const source =
    video.querySelector('source[type^="video/"]') ||
    video.querySelector('source[src*=".mp4"], source[src*=".webm"], source[src*=".mov"]') ||
    video.querySelector('source');
  return source?.getAttribute('src') ?? video.getAttribute('src') ?? '';
};

const posterCandidatesFromVideo = (videoSrc) => {
  const base = videoSrc.replace(/\.(mp4|mov|webm)(\?.*)?$/i, '');
  return [`${base}-poster.webp`, `${base}-poster.jpg`];
};

const pickExistingPoster = (candidates, done) => {
  if (!candidates.length) {
    done(null);
    return;
  }
  const [url, ...rest] = candidates;
  const probe = new Image();
  probe.onload = () => done(url);
  probe.onerror = () => pickExistingPoster(rest, done);
  probe.src = url;
};

const replaceVideoWithPosterImg = (video, posterUrl) => {
  if (video.dataset.videoFallback === '1') return;
  video.dataset.videoFallback = '1';

  const img = document.createElement('img');
  img.src = posterUrl;
  img.className = video.className;
  if (video.width) img.width = video.width;
  if (video.height) img.height = video.height;
  img.loading = 'lazy';
  img.decoding = 'async';

  const aria = video.getAttribute('aria-label');
  if (aria) {
    img.setAttribute('aria-label', aria);
    img.alt = aria;
  }
  const labelledBy = video.getAttribute('aria-labelledby');
  if (labelledBy) img.setAttribute('aria-labelledby', labelledBy);

  video.replaceWith(img);
  window.portfolioLightbox?.bind(img);
};

document.querySelectorAll('video:not([data-video-poster="off"])').forEach((video) => {
  const customPoster = video.getAttribute('data-video-poster');
  const declaredPoster = video.getAttribute('poster');
  const videoSrc = primaryVideoSource(video);

  const autoCandidates = videoSrc ? posterCandidatesFromVideo(videoSrc) : [];
  const candidates = [
    ...(customPoster ? [customPoster] : []),
    ...(declaredPoster ? [declaredPoster] : []),
    ...autoCandidates.filter((url) => url !== declaredPoster && url !== customPoster),
  ];

  if (!declaredPoster && !customPoster && autoCandidates[0]) {
    video.poster = autoCandidates[0];
  }

  if (!candidates.length) return;

  const swapToPoster = () => {
    pickExistingPoster(candidates, (url) => {
      if (url) replaceVideoWithPosterImg(video, url);
    });
  };

  video.addEventListener('error', swapToPoster, { once: true });
});

const nftCardVideos = document.querySelectorAll('.nft-card-video');
const editorialLottie = document.querySelector('#work-editorial dotlottie-player');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const syncMotionMedia = () => {
  const reduce = motionQuery.matches;

  nftCardVideos.forEach((video) => {
    if (reduce) {
      video.removeAttribute('autoplay');
      video.pause();
    } else if (!video.hasAttribute('autoplay')) {
      video.setAttribute('autoplay', '');
      video.play().catch(() => {});
    }
  });

  if (editorialLottie) {
    if (reduce) {
      editorialLottie.setAttribute('autoplay', 'false');
      editorialLottie.pause();
    } else {
      editorialLottie.setAttribute('autoplay', 'true');
      editorialLottie.play();
    }
  }
};

const fitEditorialLottie = () => {
  if (!editorialLottie) return;
  const animation = editorialLottie.getLottie?.();
  if (!animation?.resize) return;
  const w = editorialLottie.clientWidth;
  const h = editorialLottie.clientHeight;
  if (w > 0 && h > 0) animation.resize(w, h);
};

if (nftCardVideos.length || editorialLottie) {
  syncMotionMedia();
  motionQuery.addEventListener('change', syncMotionMedia);
  if (editorialLottie) {
    const onEditorialLottieReady = () => {
      syncMotionMedia();
      fitEditorialLottie();
    };
    editorialLottie.addEventListener('ready', onEditorialLottieReady);
    const lottieShell = document.querySelector('#work-editorial .three-content--lottie');
    if (lottieShell && 'ResizeObserver' in window) {
      new ResizeObserver(fitEditorialLottie).observe(lottieShell);
    }
  }
}

(function loadLightbox() {
  const current = document.currentScript;
  if (!current?.src) return;
  const base = current.src.replace(/\/[^/]*$/, '/');
  const el = document.createElement('script');
  el.src = `${base}lightbox.js?v=20261219c`;
  el.defer = true;
  document.head.appendChild(el);
})();

