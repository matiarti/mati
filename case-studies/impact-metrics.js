(() => {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DURATION_MS = 1400;
  const ready = new WeakSet();

  const easeOutCubic = (t) => 1 - (1 - t) ** 3;

  const round = (n, decimals = 0) => {
    const factor = 10 ** decimals;
    return Math.round(n * factor) / factor;
  };

  const formatNumber = (value, config, part = 'to') => {
    const isFrom = part === 'from';
    const decimals = isFrom
      ? (config.fromDecimals ?? config.decimals ?? 0)
      : (config.decimals ?? 0);
    const suffix = isFrom ? (config.fromSuffix ?? config.suffix ?? '') : (config.suffix ?? '');
    const n = round(value, decimals);
    const body = decimals > 0 ? n.toFixed(decimals) : String(Math.round(n));
    let out = `${config.prefix || ''}${body}${suffix}`;
    if (!isFrom && config.affix) out += config.affix;
    return out;
  };

  const parseConfig = (raw) => {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  const inferFrom = (config) => {
    if (config.from != null) return config.from;
    const to = config.to;
    if (to == null) return 0;

    if (config.suffix === '%') {
      const delta = Math.max(8, Math.round(to * 0.18));
      return config.improve === 'down' ? Math.min(100, to + delta) : Math.max(0, to - delta);
    }
    if (config.prefix === '$' && config.suffix === 'M') {
      return round(to * 0.58, config.decimals ?? 1);
    }
    if (config.suffix === 'M') {
      return round(to * 0.56, config.decimals ?? 2);
    }
    if (config.prefix === '+') {
      return 0;
    }
    if (config.improve === 'down' && config.suffix === 's') {
      return Math.round(to * 1.65);
    }
    return round(to * 0.72, config.decimals ?? 0);
  };

  const buildMarkup = (config) => {
    const from = inferFrom(config);
    const to = config.to;
    const showFrom = config.single !== true && from != null && from !== to;

    const wrap = document.createElement('span');
    wrap.className = 'impact-metric';

    if (showFrom) {
      const fromEl = document.createElement('span');
      fromEl.className = 'impact-metric__from';
      fromEl.dataset.metricPart = 'from';
      fromEl.textContent = formatNumber(from, config, 'from');
      wrap.appendChild(fromEl);

      const arrow = document.createElement('span');
      arrow.className = 'impact-metric__arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      wrap.appendChild(arrow);
    }

    const toEl = document.createElement('span');
    toEl.className = 'impact-metric__to';
    toEl.dataset.metricPart = 'to';
    const startTo = showFrom && !hasMixedUnits(config) && !config.single ? from : 0;
    toEl.textContent = formatNumber(startTo, config, 'to');
    wrap.appendChild(toEl);

    return { wrap, from, to, showFrom };
  };

  const hasMixedUnits = (config) => {
    const fromSuffix = config.fromSuffix ?? config.suffix ?? '';
    const toSuffix = config.suffix ?? '';
    return Boolean(config.fromSuffix) && fromSuffix !== toSuffix;
  };

  const animateValue = (el, config, from, to, showFrom) => {
    if (motionQuery.matches) {
      if (showFrom) {
        const fromPart = el.querySelector('[data-metric-part="from"]');
        if (fromPart) fromPart.textContent = formatNumber(from, config, 'from');
      }
      el.querySelector('[data-metric-part="to"]').textContent = formatNumber(to, config, 'to');
      return;
    }

    const start = performance.now();
    const fromPart = el.querySelector('[data-metric-part="from"]');
    const toPart = el.querySelector('[data-metric-part="to"]');
    const mixedUnits = hasMixedUnits(config);
    const canInterp = showFrom && !mixedUnits && !config.single;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const eased = easeOutCubic(t);
      if (showFrom && fromPart) {
        fromPart.textContent = formatNumber(from, config, 'from');
      }
      const current = canInterp ? from + (to - from) * eased : to * eased;
      toPart.textContent = formatNumber(current, config, 'to');
      if (t < 1) requestAnimationFrame(tick);
      else toPart.textContent = formatNumber(to, config, 'to');
    };

    requestAnimationFrame(tick);
  };

  const mount = (host) => {
    const config = parseConfig(host.getAttribute('data-impact-metric'));
    if (!config || config.to == null) return;

    host.textContent = '';
    const { wrap, from, to, showFrom } = buildMarkup(config);
    host.appendChild(wrap);
    ready.delete(host);

    const run = () => {
      if (ready.has(host)) return;
      ready.add(host);
      animateValue(wrap, config, from, to, showFrom);
    };

    const card = host.closest('.gotherapy-metrics__card');
    if (!card) {
      run();
      return;
    }

    if (card.classList.contains('is-visible')) {
      run();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run();
          observer.disconnect();
        });
      },
      { threshold: 0.35 },
    );
    observer.observe(card);
  };

  const init = () => {
    document.querySelectorAll('.gotherapy-metrics__value[data-impact-metric]').forEach(mount);
  };

  init();
})();