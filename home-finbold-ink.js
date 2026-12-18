/**
 * Lazy-loads the Codrops Ink Shader behind home Finbold cover when WebGPU is available.
 */
(() => {
  const embedSrc = 'vendor/codrops-ink-shader/embed.html';

  const init = (bento) => {
    const iframe = bento.querySelector('[data-finbold-ink-frame]');
    if (!iframe) return;

    const load = () => {
      if (iframe.src) return;
      iframe.src = embedSrc;
      bento.classList.add('finbold-search-bento--ink-active');
    };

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

  const start = async () => {
    const bentos = document.querySelectorAll(
      'body[data-i18n-page="home"] .finbold-home-cover',
    );
    if (!bentos.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
      if (!navigator.gpu) return;
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return;
    } catch {
      return;
    }

    bentos.forEach(init);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void start(), { once: true });
  } else {
    void start();
  }
})();