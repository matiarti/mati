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
  if (e.key === 'Escape') closeAllDropdowns();
});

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

const langSwitch = document.querySelector('[data-lang-switch]');

const setLocale = (locale) => {
  const lang = locale === 'pt' ? 'pt-BR' : 'en';
  document.documentElement.setAttribute('data-lang', locale);
  document.documentElement.lang = lang;
  try {
    localStorage.setItem('locale', locale);
  } catch (e) { /* ignore */ }

  if (langSwitch) {
    langSwitch.setAttribute('data-active', locale);
    langSwitch.querySelectorAll('[data-lang-option]').forEach((btn) => {
      const active = btn.getAttribute('data-lang-option') === locale;
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  window.I18n?.apply(locale);
};

const initLocale = document.documentElement.getAttribute('data-lang') || 'en';
setLocale(initLocale);

langSwitch?.querySelectorAll('[data-lang-option]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setLocale(btn.getAttribute('data-lang-option'));
  });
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

