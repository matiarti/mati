/**
 * Lazy-loads the Codrops Ink Shader embed behind .finbold-search-bento when WebGPU is available.
 */
(() => {
  const bento = document.querySelector('.finbold-search-showcase');
  const iframe = bento?.querySelector('[data-finbold-ink-frame]');
  if (!bento || !iframe) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const embedSrc = '../vendor/codrops-ink-shader/embed.html';

  const load = () => {
    if (iframe.src) return;
    iframe.src = embedSrc;
    bento.classList.add('finbold-search-bento--ink-active');
  };

  const start = async () => {
    try {
      if (!navigator.gpu) return;
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return;
    } catch {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load();
          observer.disconnect();
        }
      },
      { rootMargin: '120px' },
    );
    observer.observe(bento);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void start(), { once: true });
  } else {
    void start();
  }
})();