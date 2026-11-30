// Nav dropdowns
const dropdowns = document.querySelectorAll('[data-dropdown]');

function closeAllDropdowns(except) {
  dropdowns.forEach((dd) => {
    if (dd === except) return;
    dd.querySelector('[data-dropdown-menu]').classList.remove('is-open');
    dd.querySelector('[data-dropdown-trigger]').setAttribute('aria-expanded', 'false');
  });
}

dropdowns.forEach((dd) => {
  const trigger = dd.querySelector('[data-dropdown-trigger]');
  const menu = dd.querySelector('[data-dropdown-menu]');

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains('is-open');
    closeAllDropdowns(isOpen ? null : dd);
    menu.classList.toggle('is-open', !isOpen);
    trigger.setAttribute('aria-expanded', String(!isOpen));
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeAllDropdowns());
  });
});

document.addEventListener('click', () => closeAllDropdowns());
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllDropdowns();
});

// Theme toggle
const themeToggle = document.getElementById('themeToggle');
const root = document.documentElement;

function applyStoredTheme() {
  try {
    const stored = localStorage.getItem('theme');
    if (stored) root.setAttribute('data-theme', stored);
  } catch (e) { /* storage unavailable, ignore */ }
}
applyStoredTheme();

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
  });
}

// Local time
const localTimeEl = document.getElementById('localTime');
if (localTimeEl) {
  const updateTime = () => {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    localTimeEl.textContent = `${hours}:${minutes}${ampm} Local`;
  };
  updateTime();
  setInterval(updateTime, 30000);
}

// Year
document.getElementById('year').textContent = `© ${new Date().getFullYear()}`;

// Scroll reveal
const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

revealEls.forEach((el) => observer.observe(el));

// Footer tile: soft parallax dot field reacting to pointer, as a light
// stand-in for a WebGL scene.
const canvas = document.getElementById('footerCanvas');
const ctx = canvas.getContext('2d');
const tile = document.getElementById('footer3d');

let dots = [];
let pointer = { x: 0.5, y: 0.5 };

function resizeCanvas() {
  const rect = tile.getBoundingClientRect();
  canvas.width = rect.width * devicePixelRatio;
  canvas.height = rect.height * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

  const cols = 14;
  const rows = 6;
  dots = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      dots.push({
        x: (x + 0.5) / cols,
        y: (y + 0.5) / rows,
      });
    }
  }
}

function draw() {
  const rect = tile.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);

  dots.forEach((d) => {
    const dx = (d.x - pointer.x);
    const dy = (d.y - pointer.y);
    const dist = Math.sqrt(dx * dx + dy * dy);
    const push = Math.max(0, 0.22 - dist) * 60;

    const px = d.x * rect.width + dx * push;
    const py = d.y * rect.height + dy * push;
    const r = 2 + Math.max(0, 0.22 - dist) * 14;

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(60, 60, 60, 0.12)';
    ctx.fill();
  });

  requestAnimationFrame(draw);
}

tile.addEventListener('pointermove', (e) => {
  const rect = tile.getBoundingClientRect();
  pointer.x = (e.clientX - rect.left) / rect.width;
  pointer.y = (e.clientY - rect.top) / rect.height;
});

tile.addEventListener('pointerleave', () => {
  pointer = { x: 0.5, y: 0.5 };
});

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
draw();
