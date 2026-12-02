(function () {
  const LOCALE_PT = 'pt';
  const cache = { strings: null, page: null };

  const getScriptBase = () => {
    const el = document.currentScript;
    if (el?.getAttribute('data-base')) {
      const base = el.getAttribute('data-base');
      return base.endsWith('/') ? base : `${base}/`;
    }
    const path = (el?.src || '').replace(/\/i18n\/i18n\.js.*$/, '/');
    return path ? `${path}i18n/` : 'i18n/';
  };

  const BASE = getScriptBase();

  const getPageId = () => document.body?.getAttribute('data-i18n-page') || '';

  const flatten = (obj, prefix = '', out = {}) => {
    Object.entries(obj).forEach(([key, value]) => {
      const full = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        flatten(value, full, out);
      } else if (typeof value === 'string') {
        out[full] = value;
      }
    });
    return out;
  };

  let defaultsCaptured = false;

  const captureDefaults = () => {
    if (defaultsCaptured) return;
    defaultsCaptured = true;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      if (el.hasAttribute('data-i18n-html')) {
        el.dataset.i18nDefault = el.innerHTML;
      } else {
        el.dataset.i18nDefault = el.textContent;
      }
    });

    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      const spec = el.getAttribute('data-i18n-attr');
      if (!spec) return;
      spec.split(',').forEach((pair) => {
        const [attr] = pair.trim().split(':').map((s) => s.trim());
        if (!attr) return;
        const current = el.getAttribute(attr);
        if (current != null) el.setAttribute(`data-i18n-default-${attr}`, current);
      });
    });

    const titleEl = document.querySelector('title');
    if (titleEl) titleEl.dataset.i18nDefaultTitle = document.title;
  };

  const applyAttributes = (strings, el, restore) => {
    const spec = el.getAttribute('data-i18n-attr');
    if (!spec) return;
    spec.split(',').forEach((pair) => {
      const [attr, key] = pair.trim().split(':').map((s) => s.trim());
      if (!attr) return;
      if (restore) {
        const def = el.getAttribute(`data-i18n-default-${attr}`);
        if (def != null) el.setAttribute(attr, def);
        return;
      }
      if (!key) return;
      const value = strings[key];
      if (value != null) el.setAttribute(attr, value);
    });
  };

  const applyToDom = (locale, strings) => {
    const isPt = locale === LOCALE_PT;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!key) return;

      if (!isPt) {
        if (el.dataset.i18nDefault !== undefined) {
          if (el.hasAttribute('data-i18n-html')) {
            el.innerHTML = el.dataset.i18nDefault;
          } else {
            el.textContent = el.dataset.i18nDefault;
          }
        }
        return;
      }

      const value = strings[key];
      if (value == null) return;

      if (el.hasAttribute('data-i18n-html')) {
        el.innerHTML = value;
      } else {
        el.textContent = value;
      }
    });

    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      applyAttributes(strings, el, !isPt);
    });

    const titleEl = document.querySelector('title');
    if (titleEl) {
      if (isPt && strings['meta.title']) {
        document.title = strings['meta.title'];
      } else if (!isPt && titleEl.dataset.i18nDefaultTitle) {
        document.title = titleEl.dataset.i18nDefaultTitle;
      }
    }
  };

  const loadStrings = async (pageId) => {
    if (cache.strings && cache.page === pageId) return cache.strings;

    const [commonRes, pageRes] = await Promise.all([
      fetch(`${BASE}locales/pt/common.json`),
      pageId ? fetch(`${BASE}locales/pt/${pageId}.json`) : Promise.resolve({ ok: false }),
    ]);

    if (!commonRes.ok) throw new Error('Failed to load common translations');

    const common = flatten(await commonRes.json());
    let page = {};
    if (pageRes.ok) page = flatten(await pageRes.json());

    const merged = { ...common, ...page };
    cache.strings = merged;
    cache.page = pageId;
    return merged;
  };

  const apply = async (locale) => {
    captureDefaults();

    if (locale !== LOCALE_PT) {
      applyToDom(locale, {});
      document.dispatchEvent(new CustomEvent('i18n:applied', { detail: { locale } }));
      return;
    }

    const pageId = getPageId();
    let strings;
    try {
      strings = await loadStrings(pageId);
    } catch {
      applyToDom(locale, {});
      document.dispatchEvent(new CustomEvent('i18n:applied', { detail: { locale } }));
      return;
    }

    applyToDom(locale, strings);
    document.dispatchEvent(new CustomEvent('i18n:applied', { detail: { locale } }));
  };

  const get = (key) => (cache.strings ? cache.strings[key] : undefined);

  window.I18n = { apply, get, LOCALE_PT };
})();