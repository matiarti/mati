(() => {
  "use strict";
  const frame = document.querySelector(".about-hollow-frame");
  const hero = frame?.closest(".about-hero");
  if (!frame || !hero) return;

  window.addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow) return;
    if (event.data?.type !== "about-hollow-wheel") return;
    window.scrollBy({
      top: event.data.deltaY,
      left: event.data.deltaX,
      behavior: "auto",
    });
  });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    frame.removeAttribute("src");
    frame.classList.add("about-hollow-frame--static");
    return;
  }

  frame.addEventListener("load", () => {
    hero.classList.add("about-hero--hollow-ready");
  });
})();