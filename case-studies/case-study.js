const animateSubtitle = (subtitle) => {
  const text = subtitle.textContent.trim();
  subtitle.textContent = '';

  const words = text.split(/\s+/);
  words.forEach((word, wordIndex) => {
    if (wordIndex > 0) {
      subtitle.appendChild(document.createTextNode(' '));
    }
    const wordEl = document.createElement('span');
    wordEl.className = 'word';
    [...word].forEach((char) => {
      const span = document.createElement('span');
      span.className = 'letter';
      span.textContent = char;
      wordEl.appendChild(span);
    });
    subtitle.appendChild(wordEl);
  });

  const letters = subtitle.querySelectorAll('.letter');
  letters.forEach((el, i) => {
    setTimeout(() => el.classList.add('is-in'), 300 + i * 18);
  });
};

const subtitle = document.querySelector('[data-letters]');
if (subtitle) {
  animateSubtitle(subtitle);
  document.addEventListener('i18n:applied', (e) => {
    if (!subtitle.dataset.i18n) return;
    animateSubtitle(subtitle);
  });
}

const csVideos = document.querySelectorAll('.shot video.nft-card-video, .wide-shot video.nft-card-video');
if (csVideos.length) {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const video = entry.target;
      if (motionQuery.matches) return;
      if (entry.isIntersecting) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, { threshold: 0.2 });

  csVideos.forEach((video) => videoObserver.observe(video));
}

document.querySelectorAll('[data-cs-compare]').forEach((root) => {
  const slider = root.querySelector('.cs-compare__slider');
  const beforeWrap = root.querySelector('.cs-compare__before-wrap');
  const beforeImg = root.querySelector('.cs-compare__before');
  const divider = root.querySelector('.cs-compare__divider');
  if (!slider || !beforeWrap || !divider || !beforeImg) return;

  const syncBeforeSize = () => {
    beforeImg.style.width = `${root.offsetWidth}px`;
    beforeImg.style.height = `${root.offsetHeight}px`;
  };

  const setPosition = (percent) => {
    const value = Math.min(100, Math.max(0, percent));
    beforeWrap.style.width = `${value}%`;
    divider.style.left = `${value}%`;
  };

  const afterImg = root.querySelector('.cs-compare__after');
  const scheduleSync = () => requestAnimationFrame(syncBeforeSize);

  if (afterImg?.complete) scheduleSync();
  else afterImg?.addEventListener('load', scheduleSync, { once: true });

  syncBeforeSize();
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(scheduleSync).observe(root);
  } else {
    window.addEventListener('resize', scheduleSync);
  }

  setPosition(Number(slider.value));
  slider.addEventListener('input', () => setPosition(Number(slider.value)));
});

document.querySelectorAll('[data-browser-embed-scroll]').forEach((viewport) => {
  const img = viewport.querySelector('img');
  if (!img) return;

  const getCaptureWidth = () => Number(viewport.dataset.scrollCaptureWidth) || 1440;
  const initialY = Number(viewport.dataset.scrollInitialY) || 0;

  const applyInitialScroll = () => {
    if (!initialY || !img.clientWidth) return;
    const scale = img.clientWidth / getCaptureWidth();
    viewport.scrollTop = Math.round(initialY * scale);
  };

  if (img.complete) applyInitialScroll();
  else img.addEventListener('load', applyInitialScroll, { once: true });

  if (typeof ResizeObserver !== 'undefined' && initialY) {
    new ResizeObserver(applyInitialScroll).observe(img);
  }
});

document.querySelectorAll('[data-browser-embed-theme]').forEach((viewport) => {
  const img = viewport.querySelector('img[data-preview-light][data-preview-dark]');
  const frame = viewport.closest('.browser-frame');
  const buttons = frame?.querySelectorAll('[data-browser-preview-theme]');
  if (!img || !buttons?.length) return;

  const lightSrc = img.getAttribute('data-preview-light');
  const darkSrc = img.getAttribute('data-preview-dark');
  const lightW = Number(img.dataset.previewLightWidth) || 1240;
  const darkW = Number(img.dataset.previewDarkWidth) || 200;
  const lightH = Number(img.dataset.previewLightHeight) || 7936;
  const darkH = Number(img.dataset.previewDarkHeight) || 1024;

  const applyTheme = (mode) => {
    const isDark = mode === 'dark';
    const captureWidth = isDark ? darkW : lightW;
    const scrollY = viewport.scrollTop;
    const oldCapture = Number(viewport.dataset.scrollCaptureWidth) || captureWidth;
    const oldScale = img.clientWidth ? img.clientWidth / oldCapture : 1;
    const docY = scrollY / (oldScale || 1);

    viewport.dataset.scrollCaptureWidth = String(captureWidth);
    viewport.dataset.browserPreviewTheme = mode;
    img.src = isDark ? darkSrc : lightSrc;
    img.width = captureWidth;
    img.height = isDark ? darkH : lightH;
    const lightAlt = img.dataset.previewLightAlt;
    const darkAlt = img.dataset.previewDarkAlt;
    if (lightAlt && darkAlt) img.alt = isDark ? darkAlt : lightAlt;

    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.browserPreviewTheme === mode));
    });

    const restoreScroll = () => {
      if (!img.clientWidth) return;
      const scale = img.clientWidth / captureWidth;
      viewport.scrollTop = Math.round(docY * scale);
    };

    if (img.complete) restoreScroll();
    else img.addEventListener('load', restoreScroll, { once: true });
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.browserPreviewTheme || 'light'));
  });
});

const syncDiagramIframes = () => {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.querySelectorAll('iframe[data-diagram-light][data-diagram-dark]').forEach((frame) => {
    const src = dark ? frame.getAttribute('data-diagram-dark') : frame.getAttribute('data-diagram-light');
    if (!src) return;
    const next = new URL(src, window.location.href).href;
    if (frame.src !== next) frame.src = src;
  });
};

syncDiagramIframes();
if (typeof MutationObserver !== 'undefined') {
  new MutationObserver(syncDiagramIframes).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
}

document.querySelectorAll('[data-live-site-shell][data-embed-fallback-external]').forEach((shell) => {
  const iframe = shell.querySelector('[data-live-site-embed]');
  const fallback = shell.querySelector('[data-live-site-fallback]');
  const embedOrigin = iframe?.dataset.embedOrigin;
  if (!iframe || !fallback || !embedOrigin) return;

  let embedOriginUrl;
  try {
    embedOriginUrl = new URL(embedOrigin);
  } catch {
    return;
  }

  if (embedOriginUrl.origin === window.location.origin) return;

  shell.setAttribute('data-embed-blocked', '');
  fallback.hidden = false;
});
