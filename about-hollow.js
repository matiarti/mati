(() => {
  "use strict";
  const frame = document.querySelector(".about-hollow-frame");
  if (!frame) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    frame.removeAttribute("src");
    frame.classList.add("about-hollow-frame--static");
    return;
  }

  const hero = frame.closest(".about-hero");
  if (!hero) return;

  frame.addEventListener("load", () => {
    hero.classList.add("about-hero--hollow-ready");
  });
})();