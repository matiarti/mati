/* Footer CTA: AsciiMark + pond water (no koi), same stack as hero (MIT) */
(() => {
  "use strict";
  const { createPond, AsciiMark } = window.AsciiKoi ?? {};
  const panel = document.querySelector(".footer-cta-panel");
  const pondCanvas = document.getElementById("footerPond");
  const markCanvas = document.getElementById("footerCtaMark");
  if (!panel || !pondCanvas || !markCanvas || !createPond || !AsciiMark) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const textEl = document.getElementById("footerCtaText");
  const ctaText = () => (textEl?.textContent?.trim() || "Give me a ring");
  const display = '"Archivo", system-ui, sans-serif';
  const panelW = () => panel.getBoundingClientRect().width;
  const narrow = () => panelW() < 520;

  const cssVar = (name) => getComputedStyle(panel).getPropertyValue(name).trim();
  const palette = () => ({
    water: cssVar("--pond"),
    ink: cssVar("--ink"),
    accent: cssVar("--accent"),
    koiLight: cssVar("--koi-light"),
    koiDark: cssVar("--koi-dark"),
    dark: cssVar("color-scheme").includes("dark"),
  });

  const pondRect = () => pondCanvas.getBoundingClientRect();

  const pond = createPond({
    canvas: pondCanvas,
    palette,
    reduce,
    most: 0,
    dim: () => {
      const box = markCanvas.getBoundingClientRect();
      const c = pondRect();
      if (!box.width) return null;
      return {
        left: box.left - c.left,
        top: box.top - c.top,
        right: box.right - c.left,
        bottom: box.bottom - c.top,
        width: box.width,
        height: box.height,
      };
    },
  });

  const look = {
    tint: (px, py) => pond.tint(px - pondRect().left, py - pondRect().top),
    light: (px, py) => pond.light(px - pondRect().left, py - pondRect().top),
  };

  const mark = AsciiMark(
    markCanvas,
    () => ({
      text: ctaText(),
      font: `700 ${narrow() ? 56 : 72}px ${display}`,
      cw: narrow() ? 4 : 5,
      ch: narrow() ? 5 : 6,
      maxW: Math.max(panelW() - 48, 200),
      tone: 1,
      edge: true,
      glow: 0.9,
    }),
    look
  );

  const clock = () => performance.now() / 1000;
  let animating = false;
  let lastDraw = 0;

  const drawSettled = (t) => mark.draw(t + 1.5);

  const build = async () => {
    const t = clock();
    await mark.build(t);
    if (!mark.size?.w) return;
    drawSettled(t);
    if (!reduce && !animating) {
      animating = true;
      requestAnimationFrame(wordFrame);
    }
  };

  const wordFrame = (now) => {
    requestAnimationFrame(wordFrame);
    if (now - lastDraw < 66) return;
    lastDraw = now;
    mark.draw(now / 1000);
  };

  const layout = () => {
    const { width, height } = panel.getBoundingClientRect();
    if (width > 0 && height > 0) pond.size(width, height);
  };

  let resizeTimer = 0;
  const onResize = () => {
    layout();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => build(), 120);
  };

  new ResizeObserver(onResize).observe(panel);
  new MutationObserver(() => pond.colors()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const fontReady = Promise.all([
    document.fonts?.load('600 12px "Geist Mono"').catch(() => {}),
    document.fonts?.load('700 72px "Archivo"').catch(() => {}),
  ]);

  layout();
  pond.start();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => build());
  });
  fontReady.then(() => {
    pond.colors();
    return build();
  });
  document.fonts?.ready?.then(() => {
    pond.colors();
    return build();
  });

  document.addEventListener("i18n:applied", () => build());
})();