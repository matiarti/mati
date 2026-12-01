/* ASCII Koi embed — https://github.com/pursurer/ascii-koi (MIT) */
(() => {
  "use strict";
  const { createPond, AsciiMark } = window.AsciiKoi ?? {};
  const card = document.querySelector(".hero-card--right");
  const canvas = document.getElementById("heroKoi");
  const box = document.getElementById("heroKoiIntroBox");
  const titleCanvas = document.getElementById("heroKoiTime");
  const tagCanvas = document.getElementById("heroKoiWeekday");
  const dateLine = document.getElementById("heroKoiDate");
  const srTitle = document.getElementById("heroKoiSr");
  if (!card || !canvas || !createPond || !box || !titleCanvas || !tagCanvas || !dateLine) return;

  const TZ = "America/Sao_Paulo";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cssVar = (name) => getComputedStyle(card).getPropertyValue(name).trim();
  const palette = () => ({
    water: cssVar("--pond"),
    ink: cssVar("--ink"),
    accent: cssVar("--accent"),
    koiLight: cssVar("--koi-light"),
    koiDark: cssVar("--koi-dark"),
    dark: cssVar("color-scheme").includes("dark"),
  });

  const canvasRect = () => canvas.getBoundingClientRect();
  const pond = createPond({
    canvas,
    palette,
    reduce,
    most: 10,
    dim: () => {
      const r = box.getBoundingClientRect();
      const c = canvasRect();
      if (!r.width) return null;
      return {
        left: r.left - c.left,
        top: r.top - c.top,
        right: r.right - c.left,
        bottom: r.bottom - c.top,
        width: r.width,
        height: r.height,
      };
    },
  });

  const look = {
    tint: (px, py) => pond.tint(px - canvasRect().left, py - canvasRect().top),
    light: (px, py) => pond.light(px - canvasRect().left, py - canvasRect().top),
  };

  const cardW = () => card.getBoundingClientRect().width;
  const narrow = () => cardW() < 520;
  const display = `"Archivo", system-ui, sans-serif`;

  const words = () => {
    const now = new Date();
    const date = now.toLocaleDateString("en-US", {
      timeZone: TZ,
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const time = now.toLocaleTimeString("en-US", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const tag = now.toLocaleDateString("en-US", { timeZone: TZ, weekday: "long" });
    return { title: time, tag, date: `${date} · GMT-3` };
  };

  let current = words();
  const title = AsciiMark(
    titleCanvas,
    () => ({
      text: current.title,
      font: `700 ${narrow() ? 96 : 128}px ${display}`,
      cw: narrow() ? 4 : 6,
      ch: narrow() ? 5 : 7,
      maxW: cardW() * (narrow() ? 0.92 : 0.85),
      edge: true,
      glow: 1,
    }),
    look
  );
  const tag = AsciiMark(
    tagCanvas,
    () => ({
      text: current.tag || " ",
      font: `700 ${narrow() ? 52 : 64}px ${display}`,
      cw: narrow() ? 3 : 4,
      ch: narrow() ? 4 : 5,
      maxW: cardW() * (narrow() ? 0.75 : 0.55),
      tone: 0.88,
      edge: !narrow(),
      glow: 0.7,
    }),
    look
  );

  const clock = () => performance.now() / 1000;
  const buildWords = () => {
    dateLine.textContent = current.date;
    srTitle.textContent = `${current.title}, ${current.tag}, ${current.date}`;
    return Promise.all([title.build(clock()), tag.build(clock() + 0.35)]);
  };

  let lastWords = 0;
  const wordFrame = (now) => {
    requestAnimationFrame(wordFrame);
    if (now - lastWords < 66) return;
    lastWords = now;
    const s = now / 1000;
    title.draw(s);
    tag.draw(s);
    const w = words();
    if (w.title !== current.title || w.tag !== current.tag || w.date !== current.date) {
      current = w;
      buildWords();
    }
  };

  const layout = () => {
    const { width, height } = card.getBoundingClientRect();
    if (width > 0 && height > 0) pond.size(width, height);
  };

  const local = (clientX, clientY) => {
    const rect = canvasRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const skipTarget = (target) => target.closest?.(".hero-right-content a, .hero-right-content button");

  let held = null;
  let fedAt = 0;
  const feedAt = (x, y) => {
    const now = performance.now();
    if (now - fedAt < 500) return;
    fedAt = now;
    pond.feed(x, y);
  };

  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || skipTarget(e.target)) return;
    const { x, y } = local(e.clientX, e.clientY);
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      clearTimeout(held?.timer);
      held = {
        x,
        y,
        timer: setTimeout(() => {
          if (held) {
            feedAt(held.x, held.y);
            held = null;
          }
        }, 450),
      };
      return;
    }
    pond.paw(x, y);
  });

  card.addEventListener("pointermove", (e) => {
    if (!held) return;
    const { x, y } = local(e.clientX, e.clientY);
    if (Math.hypot(x - held.x, y - held.y) > 14) {
      clearTimeout(held.timer);
      held = null;
    }
  });

  card.addEventListener("pointerup", () => {
    if (!held) return;
    clearTimeout(held.timer);
    pond.paw(held.x, held.y);
    held = null;
  });

  card.addEventListener("pointercancel", () => {
    if (held) clearTimeout(held.timer);
    held = null;
  });

  card.addEventListener("contextmenu", (e) => {
    if (skipTarget(e.target)) return;
    e.preventDefault();
    if (held) {
      clearTimeout(held.timer);
      held = null;
    }
    const { x, y } = local(e.clientX, e.clientY);
    feedAt(x, y);
  });

  let resizeTimer = 0;
  const onResize = () => {
    layout();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => buildWords(), 120);
  };

  new ResizeObserver(onResize).observe(card);
  new MutationObserver(() => pond.colors()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  layout();
  pond.start();
  Promise.all([
    document.fonts?.load('600 12px "Geist Mono"'),
    document.fonts?.load(`700 128px "Archivo"`),
  ]).then(() => pond.colors());
  buildWords().then(() => {
    box.classList.add("go");
    requestAnimationFrame(wordFrame);
  });
})();