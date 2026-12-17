(function () {
  var STORAGE_KEY = 'pixelroads-proposal-modules';
  var barReady = false;

  function formatBrl(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(value);
  }

  function readStored() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeStored(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch (e) {}
  }

  function ensureBar() {
    if (barReady) return;
    barReady = true;

    var style = document.createElement('style');
    style.textContent =
      '#pr-module-bar{position:fixed;bottom:20px;right:20px;z-index:2147483000;' +
      'font-family:"Instrument Sans",system-ui,sans-serif;pointer-events:none}' +
      '#pr-module-bar .pr-bar-inner{display:flex;align-items:center;gap:16px;' +
      'padding:14px 22px;background:rgba(11,12,14,.92);color:#F2F0EC;' +
      'border:1px solid #3D3830;border-radius:999px;backdrop-filter:blur(12px);' +
      'box-shadow:0 8px 32px rgba(0,0,0,.35);font-size:15px;line-height:1}' +
      '#pr-module-bar .pr-bar-label{font-weight:600;letter-spacing:.06em;text-transform:uppercase;' +
      'color:#C9A227;font-size:12px}' +
      '#pr-module-bar .pr-bar-meta{color:#A8A39B}' +
      '#pr-module-bar .pr-bar-total{font-weight:600;font-size:17px}' +
      '#pr-module-bar .pr-bar-price{color:#E8D48B}' +
      'label.pr-module-row{cursor:pointer;display:grid;grid-template-columns:auto 1fr auto auto;' +
      'gap:20px 28px;align-items:center;padding:22px 28px;border-bottom:1px solid #D6D2CB;' +
      'transition:background .15s}' +
      'label.pr-module-row:hover{background:rgba(201,162,39,.06)}' +
      'label.pr-module-row:has(input:checked){background:rgba(201,162,39,.1)}' +
      'label.pr-module-row input{accent-color:#C9A227;width:22px;height:22px;margin:0}' +
      '.pr-module-name{font-size:28px;font-weight:500}' +
      '.pr-module-hours{font-size:24px;color:#6E6A64;text-align:right}' +
      '.pr-module-price{font-size:24px;font-weight:600;text-align:right;min-width:7ch}' +
      '@media(max-width:900px){#pr-module-bar{left:12px;right:12px;bottom:12px}' +
      '#pr-module-bar .pr-bar-inner{justify-content:center;flex-wrap:wrap;border-radius:16px}}';

    var bar = document.createElement('aside');
    bar.id = 'pr-module-bar';
    bar.setAttribute('aria-live', 'polite');
    bar.innerHTML =
      '<div class="pr-bar-inner">' +
      '<span class="pr-bar-label">Seu pacote</span>' +
      '<span class="pr-bar-meta" data-pr-count>0 módulos</span>' +
      '<span class="pr-bar-total" data-pr-hours>0h</span>' +
      '<span class="pr-bar-total pr-bar-price" data-pr-price>R$ 0</span>' +
      '</div>';

    document.head.appendChild(style);
    document.body.appendChild(bar);
  }

  function recalc() {
    var inputs = document.querySelectorAll('input[data-pr-module]');
    if (!inputs.length) return;

    ensureBar();
    var bar = document.getElementById('pr-module-bar');
    var countEl = bar.querySelector('[data-pr-count]');
    var hoursEl = bar.querySelector('[data-pr-hours]');
    var priceEl = bar.querySelector('[data-pr-price]');

    var hours = 0;
    var brl = 0;
    var n = 0;
    var ids = [];
    inputs.forEach(function (input) {
      if (!input.checked) return;
      n++;
      hours += Number(input.getAttribute('data-hours')) || 0;
      brl += Number(input.getAttribute('data-brl')) || 0;
      ids.push(input.getAttribute('data-pr-module'));
    });
    countEl.textContent = n === 1 ? '1 módulo' : n + ' módulos';
    hoursEl.textContent = hours + 'h';
    priceEl.textContent = formatBrl(brl);
    writeStored(ids);
  }

  var restored = false;

  function restoreOnce() {
    if (restored) return;
    var inputs = document.querySelectorAll('input[data-pr-module]');
    if (!inputs.length) return;

    var stored = readStored();
    if (stored && Array.isArray(stored)) {
      inputs.forEach(function (input) {
        if (stored.indexOf(input.getAttribute('data-pr-module')) !== -1) {
          input.checked = true;
        }
      });
    }
    restored = true;
    recalc();
  }

  document.addEventListener('change', function (e) {
    if (e.target && e.target.matches && e.target.matches('input[data-pr-module]')) {
      recalc();
    }
  });

  function tick() {
    restoreOnce();
    if (!restored) requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      requestAnimationFrame(tick);
    });
  } else {
    requestAnimationFrame(tick);
  }
})();
