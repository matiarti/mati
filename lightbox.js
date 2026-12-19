// Simple image lightbox: click to open fit-to-screen, click image to zoom, scroll to pan, click backdrop or × to close.
(() => {
  const css = `
.zoomable { cursor: zoom-in; }
.zoomable:focus-visible { outline: 2px solid var(--accent, #f5a623); outline-offset: 3px; }
.lightbox {
  position: fixed; inset: 0; z-index: 10000;
  display: flex; align-items: center; justify-content: center;
  padding: 32px 20px;
  box-sizing: border-box;
  overflow: hidden;
  cursor: zoom-out;
  background: rgb(14 14 16 / 0.72);
  -webkit-backdrop-filter: blur(16px) saturate(1.15);
  backdrop-filter: blur(16px) saturate(1.15);
  opacity: 0;
  transition: opacity 0.25s ease;
}
.lightbox.is-open { opacity: 1; }
.lightbox.is-zoomed {
  align-items: flex-start;
  justify-content: flex-start;
  overflow: auto;
  cursor: grab;
}
.lightbox.is-zoomed.is-dragging { cursor: grabbing; }
.lightbox__img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  border-radius: 8px;
  box-shadow: 0 8px 40px rgb(0 0 0 / 0.35);
  cursor: zoom-in;
  user-select: none;
  -webkit-user-drag: none;
}
.lightbox.is-zoomed .lightbox__img { cursor: zoom-out; }
.lightbox__close {
  position: fixed;
  top: 14px; right: 14px;
  width: 40px; height: 40px;
  border: 1px solid rgb(255 255 255 / 0.18);
  border-radius: 50%;
  background: rgb(30 30 34 / 0.55);
  color: #fff;
  font: 300 24px/1 sans-serif;
  cursor: pointer;
}
.lightbox__close:hover,
.lightbox__close:focus-visible {
  background: rgb(60 60 66 / 0.75);
  outline: 2px solid #fff;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) { .lightbox { transition: none; } }`;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const bound = new WeakSet();

  function isZoomableCandidate(img) {
    if (!(img instanceof HTMLImageElement)) return false;
    if (img.hasAttribute('data-no-lightbox')) return false;
    if (img.closest('[data-no-lightbox]')) return false;
    if (img.closest('.nav, .nav-inner, .lightbox')) return false;
    if (img.classList.contains('nav-logo') || img.classList.contains('dropdown-icon')) return false;
    if (img.closest('.cs-icon--logo, [data-logo-3d]')) return false;
    const src = img.currentSrc || img.src || '';
    if (!src || src.startsWith('data:')) return false;
    if (/\/logo-mark\.svg$/i.test(src)) return false;
    const attrW = parseInt(img.getAttribute('width'), 10);
    const attrH = parseInt(img.getAttribute('height'), 10);
    if (attrW > 0 && attrH > 0 && attrW <= 40 && attrH <= 40) return false;
    return true;
  }

  function openLightbox(thumb) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', thumb.alt || 'Enlarged image');

    const img = document.createElement('img');
    img.className = 'lightbox__img';
    img.alt = thumb.alt || '';

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'lightbox__close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '×';

    box.append(img, close);
    document.body.append(box);

    let zoomed = false;
    let closing = false;
    let drag = null;

    const natural = () => ({
      w: img.naturalWidth || thumb.naturalWidth || 0,
      h: img.naturalHeight || thumb.naturalHeight || 0,
    });

    const pad = () => (innerWidth < 600 ? 24 : 40);

    const fitSize = () => {
      const { w, h } = natural();
      if (!w || !h) return { w: 0, h: 0 };
      const maxW = innerWidth - pad() * 2;
      const maxH = innerHeight - pad() * 2;
      const ratio = Math.min(maxW / w, maxH / h, 1);
      return { w: w * ratio, h: h * ratio };
    };

    const zoomSize = () => {
      const { w, h } = natural();
      if (!w || !h) return { w: 0, h: 0 };
      const maxW = innerWidth - pad();
      const maxH = innerHeight - pad();
      const fit = Math.min(maxW / w, maxH / h, 1);
      const z = Math.min(1, Math.max(fit * 1.85, fit + 0.12));
      return { w: w * z, h: h * z };
    };

    const applySize = () => {
      const size = zoomed ? zoomSize() : fitSize();
      if (!size.w) return;
      img.style.width = `${size.w}px`;
      img.style.height = `${size.h}px`;
      box.classList.toggle('is-zoomed', zoomed);
    };

    const shut = () => {
      if (closing) return;
      closing = true;
      box.classList.remove('is-open');
      document.documentElement.style.overflow = '';
      setTimeout(() => box.remove(), 260);
      removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') shut();
    };

    const onResize = () => applySize();

    const toggleZoom = () => {
      const { w, h } = natural();
      if (!w || !h) return;
      const fit = fitSize();
      const zoom = zoomSize();
      if (!zoomed && Math.abs(zoom.w - fit.w) < 2 && Math.abs(zoom.h - fit.h) < 2) {
        return;
      }
      zoomed = !zoomed;
      applySize();
    };

    img.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleZoom();
    });

    box.addEventListener('click', (e) => {
      if (e.target === box || e.target === close) shut();
    });
    close.addEventListener('click', (e) => {
      e.stopPropagation();
      shut();
    });

    box.addEventListener('pointerdown', (e) => {
      if (!zoomed || e.target !== img) return;
      drag = { x: e.clientX, y: e.clientY, sl: box.scrollLeft, st: box.scrollTop, moved: false };
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      box.classList.add('is-dragging');
      box.scrollLeft = drag.sl - dx;
      box.scrollTop = drag.st - dy;
    });
    box.addEventListener('pointerup', () => {
      drag = null;
      box.classList.remove('is-dragging');
    });
    box.addEventListener('pointercancel', () => {
      drag = null;
      box.classList.remove('is-dragging');
    });

    addEventListener('keydown', onKey);
    addEventListener('resize', onResize);

    const open = () => {
      if (closing) return;
      applySize();
      document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(() => box.classList.add('is-open'));
      close.focus({ preventScroll: true });
    };

    img.addEventListener('load', open, { once: true });
    img.addEventListener('error', open, { once: true });
    img.src = thumb.currentSrc || thumb.src;
    if (img.complete && img.naturalWidth) open();
  }

  function bindZoomable(img) {
    if (!isZoomableCandidate(img) || bound.has(img)) return;
    bound.add(img);
    img.classList.add('zoomable');
    if (!img.hasAttribute('tabindex')) img.tabIndex = 0;
    if (!img.getAttribute('role')) img.setAttribute('role', 'button');
    const label = img.alt ? `View full size: ${img.alt}` : 'View full size';
    if (!img.title) img.title = label;
    if (!img.getAttribute('aria-label')) img.setAttribute('aria-label', label);

    const open = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLightbox(img);
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(e);
      }
    });
  }

  function scanZoomables(root = document) {
    root.querySelectorAll('img').forEach(bindZoomable);
  }

  window.portfolioLightbox = { scan: scanZoomables, bind: bindZoomable };

  const ready = () => scanZoomables();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();

  document.addEventListener('i18n:applied', () => scanZoomables());

  const mo = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLImageElement) bindZoomable(node);
        else if (node instanceof Element) scanZoomables(node);
      }
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });
})();