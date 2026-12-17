(function initAboutProfileMarquee() {
  if (document.body.dataset.i18nPage !== 'about') return;

  const ctaPanel = document.querySelector('.footer-cta-panel');
  if (!ctaPanel || document.querySelector('.profile-marquee')) return;

  const labels = [
    'Figma',
    'Cursor',
    'Claude',
    'Design systems',
    'Design tokens',
    'React',
    'TypeScript',
    'Laravel',
    'Product discovery',
    'UX research',
    'Interaction design',
    'Accessibility',
    'FigJam',
    'Linear',
    'PostHog',
    'Storybook',
    'Prototyping in code',
  ];

  const buildGroup = () => {
    const group = document.createElement('div');
    group.className = 'profile-marquee__group';
    labels.forEach((label, index) => {
      if (index > 0) {
        const sep = document.createElement('span');
        sep.className = 'profile-marquee__sep';
        sep.setAttribute('aria-hidden', 'true');
        group.appendChild(sep);
      }
      const item = document.createElement('span');
      item.className = 'profile-marquee__item';
      item.textContent = label;
      group.appendChild(item);
    });
    return group;
  };

  const strip = document.createElement('div');
  strip.className = 'profile-marquee';
  strip.setAttribute('aria-hidden', 'true');

  const track = document.createElement('div');
  track.className = 'profile-marquee__track';
  track.append(buildGroup(), buildGroup());
  strip.append(track);

  ctaPanel.insertAdjacentElement('beforebegin', strip);
})();