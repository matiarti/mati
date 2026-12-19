(function initPixelroadsImprovementMap() {
  const root = document.querySelector('[data-improvement-map]');
  if (!root) return;

  const viewport = root.querySelector('[data-improvement-map-viewport]');
  const stage = root.querySelector('[data-improvement-map-stage]');
  const img = root.querySelector('[data-improvement-map-image]');
  if (!viewport || !stage || !img) return;

  const loadAnchors = async () => {
    const anchorsEl = document.getElementById('pixelroads-improvement-map-anchors');
    if (anchorsEl?.textContent?.trim()) {
      try {
        return JSON.parse(anchorsEl.textContent);
      } catch {
        return { lanes: [], improvements: [] };
      }
    }
    const url = root.getAttribute('data-improvement-map-anchors');
    if (!url) return { lanes: [], improvements: [] };
    try {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) return { lanes: [], improvements: [] };
      return await res.json();
    } catch {
      return { lanes: [], improvements: [] };
    }
  };

  loadAnchors().then((anchors) => {
    boot(root, viewport, stage, img, anchors);
  });
})();

function boot(root, viewport, stage, img, anchors) {
  const minScale = 0.06;
  const maxScale = 8;
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let pointerId = null;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const applyTransform = () => {
    stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  };

  const imagePixelSize = () => {
    const aw = Number(img.getAttribute('width'));
    const ah = Number(img.getAttribute('height'));
    if (aw > 0 && ah > 0) return { iw: aw, ih: ah };
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (nw > 0 && nh > 0) return { iw: nw, ih: nh };
    return { iw: 1, ih: 1 };
  };

  const syncImageLayoutSize = () => {
    const { iw, ih } = imagePixelSize();
    img.style.width = `${iw}px`;
    img.style.height = `${ih}px`;
  };

  const getBaseFit = () => {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const { iw, ih } = imagePixelSize();
    const pad = 12;
    const fit = Math.min((vw - pad * 2) / iw, (vh - pad * 2) / ih);
    return { fit, iw, ih, vw, vh };
  };

  const fitToView = () => {
    const { fit, iw, ih, vw, vh } = getBaseFit();
    scale = clamp(fit, minScale, maxScale);
    tx = (vw - iw * scale) / 2;
    ty = (vh - ih * scale) / 2;
    applyTransform();
  };

  const focusNormalized = (nx, ny, targetScale) => {
    const { iw, ih, vw, vh } = getBaseFit();
    const nextScale = clamp(targetScale ?? Math.max(scale, 1.15), minScale, maxScale);
    const px = nx * iw;
    const py = ny * ih;
    scale = nextScale;
    tx = vw / 2 - px * scale;
    ty = vh / 2 - py * scale;
    applyTransform();
  };

  const zoomAt = (clientX, clientY, delta) => {
    const rect = viewport.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    const prev = scale;
    const factor = delta > 0 ? 1.12 : 1 / 1.12;
    const next = clamp(prev * factor, minScale, maxScale);
    if (next === prev) return;
    const wx = (cx - tx) / prev;
    const wy = (cy - ty) / prev;
    scale = next;
    tx = cx - wx * scale;
    ty = cy - wy * scale;
    applyTransform();
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    pointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    viewport.setPointerCapture(e.pointerId);
    stage.classList.add('is-dragging');
  };

  const onPointerMove = (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    tx += e.clientX - lastX;
    ty += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    applyTransform();
  };

  const endDrag = (e) => {
    if (!dragging || (e.pointerId !== undefined && e.pointerId !== pointerId)) return;
    dragging = false;
    pointerId = null;
    stage.classList.remove('is-dragging');
    try {
      viewport.releasePointerCapture(e.pointerId);
    } catch { /* already released */ }
  };

  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, -e.deltaY);
    },
    { passive: false }
  );

  root.querySelectorAll('[data-improvement-map-zoom]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const dir = btn.getAttribute('data-improvement-map-zoom');
      zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, dir === 'in' ? 1 : -1);
    });
  });

  root.querySelector('[data-improvement-map-fit]')?.addEventListener('click', fitToView);

  root.querySelectorAll('[data-improvement-map-lane]').forEach((btn) => {
    const id = btn.getAttribute('data-improvement-map-lane');
    const lane = anchors.lanes?.find((l) => l.id === id);
    if (lane?.label) btn.setAttribute('title', lane.label);
    btn.addEventListener('click', () => {
      if (!lane) return;
      focusNormalized(lane.x, lane.y, 1.05);
      root.querySelectorAll('[data-improvement-map-lane]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
    });
  });

  const impSelect = root.querySelector('[data-improvement-map-improvement]');
  if (impSelect) {
    anchors.improvements
      ?.slice()
      .sort((a, b) => Number(a.id) - Number(b.id))
      .forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.label;
        impSelect.appendChild(opt);
      });
    impSelect.addEventListener('change', () => {
      const item = anchors.improvements?.find((i) => i.id === impSelect.value);
      if (!item) return;
      focusNormalized(item.x, item.y, 1.35);
    });
  }

  root.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 48 : 24;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      tx += step;
      applyTransform();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      tx -= step;
      applyTransform();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      ty += step;
      applyTransform();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      ty -= step;
      applyTransform();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1);
    } else if (e.key === '-') {
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, -1);
    } else if (e.key === '0') {
      e.preventDefault();
      fitToView();
    }
  });

  const onReady = () => {
    syncImageLayoutSize();
    fitToView();
    root.classList.add('is-ready');
  };

  if (img.complete) onReady();
  else img.addEventListener('load', onReady, { once: true });
}