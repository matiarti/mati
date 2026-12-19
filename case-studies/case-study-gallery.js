import PhotoSwipe from '../vendor/photoswipe/photoswipe.esm.js';

const ORIENTATION = (w, h) => {
  const r = w / h;
  if (r > 1.12) return 'landscape';
  if (r < 0.88) return 'portrait';
  return 'square';
};

const GALLERY_ICON = `<svg class="cs-site-link__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`;

const GALLERY_SLUGS = new Set(['gotherapy', 'certta', 'finbold', 'pixelroads', 'forkeen']);

const galleryUi = {
  openSheet: null,
};

const pageId = document.body?.getAttribute('data-i18n-page') || '';
const slug = pageId.startsWith('case-studies/') ? pageId.slice('case-studies/'.length) : '';

const introCta = document.querySelector('.cs-intro-cta');
if (slug && GALLERY_SLUGS.has(slug) && introCta) {
  injectButton(introCta);
}

if (slug) init();

async function init() {
  const cta = document.querySelector('.cs-intro-cta');
  if (!cta) return;

  const galleryUrl = new URL(`galleries/${slug}.json`, import.meta.url);
  let data;
  try {
    const res = await fetch(galleryUrl);
    if (!res.ok) {
      if (GALLERY_SLUGS.has(slug)) {
        cta.querySelector('[data-cs-gallery-open]')?.remove();
        cta.classList.remove('cs-intro-cta--with-gallery');
      }
      return;
    }
    data = await res.json();
  } catch {
    return;
  }
  if (!data?.items?.length) return;

  if (!cta.querySelector('[data-cs-gallery-open]')) {
    injectButton(cta);
  }

  data.items = await Promise.all(data.items.map((item) => ensureVideoPoster(item)));

  const sheet = buildSheet(data);
  document.body.append(sheet);

  const galleryItems = data.items;
  const dataSource = galleryItems.map(toPhotoSwipeItem);
  let activePswp = null;
  let captionEl = null;

  const syncGalleryCaptionsI18n = () => {
    galleryItems.forEach((item, index) => {
      const text = captionForItem(item);
      if (dataSource[index]) dataSource[index].caption = text;
    });
    if (captionEl && activePswp?.currIndex != null) {
      captionEl.textContent = dataSource[activePswp.currIndex]?.caption || '';
      captionEl.hidden = !captionEl.textContent;
    }
  };

  resolveItemDimensions(galleryItems).then((items) => {
    galleryItems.splice(0, galleryItems.length, ...items);
    dataSource.length = 0;
    dataSource.push(...items.map(toPhotoSwipeItem));
    syncGalleryCaptionsI18n();
  });

  document.addEventListener('i18n:applied', syncGalleryCaptionsI18n);

  const onContentActivate = ({ content }) => {
    const video = content.element?.querySelector?.('video');
    if (!video) return;
    video.play().catch(() => {});
  };

  const onContentDeactivate = ({ content }) => {
    const video = content.element?.querySelector?.('video');
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
  };

  const openAt = (index) => {
    activePswp?.destroy();
    captionEl = null;
    activePswp = new PhotoSwipe({
      dataSource,
      index,
    });
    activePswp.on('uiRegister', () => {
      activePswp.ui.registerElement({
        name: 'cs-gallery-caption',
        className: 'pswp__cs-caption',
        order: 12,
        isButton: false,
        appendTo: 'root',
        html: '',
        onInit: (el, pswp) => {
          captionEl = el;
          const update = () => {
            const line = dataSource[pswp.currIndex]?.caption || '';
            el.textContent = line;
            el.hidden = !line;
          };
          pswp.on('change', update);
          update();
        },
      });
    });
    activePswp.on('contentActivate', onContentActivate);
    activePswp.on('contentDeactivate', onContentDeactivate);
    activePswp.init();
  };

  sheet.querySelectorAll('[data-gallery-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openAt(Number(btn.getAttribute('data-gallery-index')));
    });
  });

  galleryUi.openSheet = () => openSheet(sheet);
}

function injectButton(cta) {
  cta.classList.add('cs-intro-cta--with-gallery');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cs-site-link cs-site-link--gallery';
  btn.setAttribute('data-cs-gallery-open', '');
  btn.setAttribute('aria-haspopup', 'dialog');
  const label = document.createElement('span');
  label.setAttribute('data-i18n', 'meta.viewGallery');
  label.textContent = 'View gallery';
  btn.append(label, document.createRange().createContextualFragment(GALLERY_ICON));
  btn.addEventListener('click', () => galleryUi.openSheet?.());
  cta.appendChild(btn);

  const syncGalleryLabel = () => {
    const stored = document.documentElement.getAttribute('data-lang');
    const ptLabel = window.I18n?.get?.('meta.viewGallery');
    if (stored === 'pt' && ptLabel) label.textContent = ptLabel;
    else label.textContent = 'View gallery';
  };
  syncGalleryLabel();
  document.addEventListener('i18n:applied', syncGalleryLabel);
}

function buildSheet(data) {
  const sheet = document.createElement('div');
  sheet.className = 'cs-gallery-sheet';
  sheet.setAttribute('data-no-lightbox', '');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'cs-gallery-sheet-title');
  sheet.hidden = true;

  const count = data.items.length;
  sheet.innerHTML = `
    <header class="cs-gallery-sheet__header">
      <h2 class="cs-gallery-sheet__title" id="cs-gallery-sheet-title">
        ${escapeHtml(data.title || 'Gallery')}
        <span class="cs-gallery-sheet__meta">${count} items</span>
      </h2>
      <button type="button" class="cs-gallery-sheet__close" data-cs-gallery-close aria-label="Close gallery">×</button>
    </header>
    <div class="cs-gallery-sheet__body">
      <div class="cs-gallery-grid"></div>
    </div>
  `;

  const grid = sheet.querySelector('.cs-gallery-grid');
  data.items.forEach((item, index) => {
    const orient = ORIENTATION(item.w, item.h);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `cs-gallery-cell cs-gallery-cell--${orient}`;
    cell.setAttribute('data-gallery-index', String(index));
    const alt = escapeHtml(item.alt || '');
    const thumbSrc = item.thumb || item.src;
    if (item.type === 'video') {
      const poster =
        item.poster ||
        thumbSrc ||
        posterCandidatesForVideo(item.src)[0] ||
        '';
      cell.innerHTML = `<img src="${escapeAttr(poster)}" alt="${alt}" loading="lazy" decoding="async" data-no-lightbox /><span class="cs-gallery-cell__play" aria-hidden="true">▶</span>`;
    } else {
      cell.innerHTML = `<img src="${escapeAttr(thumbSrc)}" alt="${alt}" loading="lazy" decoding="async" data-no-lightbox />`;
    }
    grid.appendChild(cell);
  });

  const close = () => {
    if (document.querySelector('.pswp--open')) return;
    closeSheet(sheet);
  };
  sheet.querySelector('[data-cs-gallery-close]')?.addEventListener('click', close);
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) close();
  });
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('.pswp--open')) close();
  });

  return sheet;
}

function openSheet(sheet) {
  sheet.hidden = false;
  requestAnimationFrame(() => sheet.classList.add('is-open'));
  document.documentElement.style.overflow = 'hidden';
  sheet.querySelector('[data-cs-gallery-close]')?.focus({ preventScroll: true });
}

function closeSheet(sheet) {
  sheet.classList.remove('is-open');
  document.documentElement.style.overflow = '';
  const onEnd = () => {
    sheet.hidden = true;
    sheet.removeEventListener('transitionend', onEnd);
  };
  sheet.addEventListener('transitionend', onEnd);
  document.querySelector('[data-cs-gallery-open]')?.focus({ preventScroll: true });
}

const VIDEO_POSTER_OVERRIDES = {
  '/assets/forkeen/vrib-product.mp4': '/assets/forkeen/vrib-search-map-poster.jpg',
  '/assets/work/gotherapy-app-home.mp4': '/assets/gotherapy/native-ios-app-poster.webp',
};

function posterCandidatesForVideo(src) {
  const override = VIDEO_POSTER_OVERRIDES[src];
  const base = src.replace(/\.(mp4|mov|webm)(\?.*)?$/i, '');
  const list = [];
  const add = (u) => {
    if (u && !list.includes(u)) list.push(u);
  };
  add(override);
  add(`${base}-poster.webp`);
  add(`${base}-poster.jpg`);
  return list;
}

async function pickFirstImageUrl(candidates) {
  for (const url of candidates) {
    const dims = await probeImage(url);
    if (dims) return url;
  }
  return null;
}

async function ensureVideoPoster(item) {
  if (item.type !== 'video') return item;
  if (item.poster) return item;
  const poster = await pickFirstImageUrl(posterCandidatesForVideo(item.src));
  return poster ? { ...item, poster } : item;
}

function fullResCandidates(src) {
  const list = [];
  const add = (u) => {
    if (u && !list.includes(u)) list.push(u);
  };
  add(src);
  if (src.endsWith('.webp')) {
    const base = src.slice(0, -5);
    add(`${base}@2x.webp`);
    add(`${base}@2x.png`);
    add(`${base}.png`);
  } else if (src.endsWith('.png')) {
    const base = src.slice(0, -4);
    add(`${base}@2x.png`);
  }
  return list;
}

async function resolveItemDimensions(items) {
  return Promise.all(items.map((item) => (item.type === 'video' ? resolveVideoItem(item) : resolveImageItem(item))));
}

async function resolveImageItem(item) {
  const thumb = item.thumb || item.src;
  const candidates = item.srcFull ? [item.srcFull, ...fullResCandidates(item.src)] : fullResCandidates(item.src);

  let best = null;
  for (const url of candidates) {
    const dims = await probeImage(url);
    if (!dims) continue;
    const area = dims.w * dims.h;
    if (!best || area > best.area) {
      best = { url, w: dims.w, h: dims.h, area };
    }
  }

  if (!best) return { ...item, thumb };

  return {
    ...item,
    thumb,
    src: best.url,
    w: best.w,
    h: best.h,
  };
}

async function resolveVideoItem(item) {
  const dims = await probeVideo(item.src);
  return dims ? { ...item, w: dims.w, h: dims.h } : item;
}

function probeImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function probeVideo(src) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.playsInline = true;
    const done = () => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      video.removeAttribute('src');
      video.load();
      resolve(w && h ? { w, h } : null);
    };
    video.addEventListener('loadedmetadata', done, { once: true });
    video.addEventListener('error', () => resolve(null), { once: true });
    video.src = src;
  });
}

function captionForItem(item) {
  if (item.captionI18n && window.I18n?.get) {
    const translated = window.I18n.get(item.captionI18n);
    if (translated) return translated;
  }
  if (item.caption) return item.caption;
  return item.alt || '';
}

function toPhotoSwipeItem(item) {
  const caption = captionForItem(item);
  if (item.type === 'video') {
    const poster = item.poster ? ` poster="${escapeAttr(item.poster)}"` : '';
    return {
      html: `<div class="pswp__video-wrap"><video src="${escapeAttr(item.src)}"${poster} controls muted playsinline preload="auto"></video></div>`,
      width: item.w,
      height: item.h,
      alt: item.alt || '',
      caption,
      captionI18n: item.captionI18n,
    };
  }
  return {
    src: item.src,
    width: item.w,
    height: item.h,
    alt: item.alt || '',
    caption,
    captionI18n: item.captionI18n,
  };
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, '&#39;');
}