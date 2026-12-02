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
