// Letter-by-letter subtitle reveal
const subtitle = document.querySelector('[data-letters]');

if (subtitle) {
  const text = subtitle.textContent;
  subtitle.textContent = '';

  [...text].forEach((char) => {
    const span = document.createElement('span');
    span.className = 'letter';
    span.textContent = char === ' ' ? ' ' : char;
    subtitle.appendChild(span);
  });

  const letters = subtitle.querySelectorAll('.letter');
  letters.forEach((el, i) => {
    setTimeout(() => el.classList.add('is-in'), 300 + i * 18);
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
