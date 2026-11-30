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
