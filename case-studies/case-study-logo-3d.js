import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createAppIconGeometry } from '../vendor/app-icon-3d/geometry.js';
import { createAppIconMaterials } from '../vendor/app-icon-3d/materials.js';
import { sampleEdgeColor } from '../vendor/app-icon-3d/edge-color.js';
import { updateIconRotation } from '../vendor/app-icon-3d/interaction.js';

const DISPLAY_SIZE = 96;
/** Layout bleed: canvas extends past the 96px hero slot so rotation is not clipped. */
const VIEW_BLEED = 14;
const CANVAS_SIZE = DISPLAY_SIZE + VIEW_BLEED * 2;
const DPR_CAP = 1.5;
const REST_VIEW_PADDING = 1.0;
const ROTATION_HEADROOM = 1.06;
const ROTATION_SAMPLE = { x: 0.65, y: 1.0 };
const MAX_REST_SCALE = 1.1;
const TEX_SIZE = 512;
const DEFAULT_ALBEDO_SATURATION = 1;
const DEFAULT_ALBEDO_CONTRAST = 0.8;
const REVEAL_MS = 520;
const timer = new THREE.Timer();
timer.connect(document);

const INITIAL_ROTATION = { x: -0.14, y: -0.44, velocityX: 0, velocityY: 0 };

function fitIconToCamera(camera, pivot, mesh, baseRotation) {
  const meshBox = new THREE.Box3().setFromObject(mesh);
  const center = meshBox.getCenter(new THREE.Vector3());
  mesh.position.sub(center);

  const scratch = new THREE.Box3();
  let worstDim = 0;
  const samples = [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1.35, 0],
    [1.35, 0],
    [0, -1.35],
    [0, 1.35],
  ];

  for (const [sx, sy] of samples) {
    pivot.rotation.set(
      baseRotation.x + sx * ROTATION_SAMPLE.x,
      baseRotation.y + sy * ROTATION_SAMPLE.y,
      0,
    );
    pivot.updateMatrixWorld(true);
    scratch.setFromObject(pivot);
    const size = scratch.getSize(new THREE.Vector3());
    worstDim = Math.max(worstDim, size.x, size.y, size.z);
  }

  pivot.rotation.set(baseRotation.x, baseRotation.y, 0);
  pivot.updateMatrixWorld(true);
  scratch.setFromObject(pivot);
  const restSize = scratch.getSize(new THREE.Vector3());
  const restDim = Math.max(restSize.x, restSize.y, restSize.z, 0.001);

  const fov = (camera.fov * Math.PI) / 180;
  const tanHalf = Math.tan(fov / 2);
  const fillRatio = DISPLAY_SIZE / CANVAS_SIZE;
  const restView = fillRatio * 2 * tanHalf;
  const fullView = 2 * tanHalf;

  const distRest = (restDim / restView) * REST_VIEW_PADDING;
  const distWorst = (worstDim / fullView) * ROTATION_HEADROOM;
  let dist = Math.max(distRest, distWorst);
  let scale = Math.min(dist / distRest, MAX_REST_SCALE);

  const worstFill = (worstDim * scale) / dist;
  if (worstFill > fullView * 0.92) {
    scale = 1;
    dist = (worstDim / (fullView * 0.92)) * ROTATION_HEADROOM;
  }

  pivot.scale.setScalar(scale);
  pivot.rotation.set(0, 0, 0);

  camera.position.set(0, 0, dist);
  camera.near = 0.1;
  camera.far = Math.max(40, dist * 4);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

async function decodeImage(img) {
  if (img.decode) {
    try {
      await img.decode();
    } catch {
      /* continue */
    }
  } else if (!img.complete) {
    await new Promise((resolve, reject) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', reject, { once: true });
    });
  }
}

function albedoTuneFromRoot(iconRoot) {
  const sat = Number(iconRoot?.dataset.albedoSaturation);
  const contrast = Number(iconRoot?.dataset.albedoContrast);
  return {
    saturation: Number.isFinite(sat) ? sat : DEFAULT_ALBEDO_SATURATION,
    contrast: Number.isFinite(contrast) ? contrast : DEFAULT_ALBEDO_CONTRAST,
  };
}

function pixelChroma(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max > 0 ? (max - min) / max : 0;
}

function enhanceAlbedo(ctx, width, height, saturation, contrast) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const intercept = 128 * (1 - contrast);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    const chroma = pixelChroma(r, g, b);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const minRgb = Math.min(r, g, b);

    if (minRgb > 226 && chroma < 0.14) {
      const clip = Math.min(1, (minRgb - 226) / 24);
      r += (255 - r) * clip;
      g += (255 - g) * clip;
      b += (255 - b) * clip;
      data[i] = Math.round(r);
      data[i + 1] = Math.round(g);
      data[i + 2] = Math.round(b);
      continue;
    }

    const colorWeight = Math.min(1, chroma * 6.5 + Math.max(0, 1 - luma / 255) * 0.35);
    const localContrast = 1 + (contrast - 1) * colorWeight;
    const localSat = 1 + (saturation - 1) * colorWeight;
    const localIntercept = 128 * (1 - localContrast);

    r = r * localContrast + localIntercept;
    g = g * localContrast + localIntercept;
    b = b * localContrast + localIntercept;
    const nextLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = nextLuma + (r - nextLuma) * localSat;
    g = nextLuma + (g - nextLuma) * localSat;
    b = nextLuma + (b - nextLuma) * localSat;
    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }
  ctx.putImageData(imageData, 0, 0);
}

function finalizeIconReveal(iconRoot, img, stage, reducedMotion) {
  const cleanup = () => {
    img.remove();
    iconRoot.classList.remove('cs-icon--logo-3d-pending', 'cs-icon--logo-3d-ready');
    iconRoot.classList.add('cs-icon--logo-3d');
  };

  if (reducedMotion) {
    cleanup();
    return;
  }

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cleanup();
  };

  stage.addEventListener(
    'transitionend',
    (e) => {
      if (e.target !== stage || e.propertyName !== 'opacity') return;
      finish();
    },
    { once: true },
  );
  window.setTimeout(finish, REVEAL_MS + 80);
}

function revealLogo3d(iconRoot, img, stage, renderer, scene, camera, reducedMotion) {
  const paint = () => renderer.render(scene, camera);
  paint();
  requestAnimationFrame(() => {
    paint();
    iconRoot.classList.add('cs-icon--logo-3d-ready');
    finalizeIconReveal(iconRoot, img, stage, reducedMotion);
  });
}

function textureFromImage(image, tune = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2d unavailable');

  const w = image.naturalWidth || TEX_SIZE;
  const h = image.naturalHeight || TEX_SIZE;
  const scale = Math.min(TEX_SIZE / w, TEX_SIZE / h);
  const dw = w * scale;
  const dh = h * scale;
  ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
  ctx.drawImage(image, (TEX_SIZE - dw) / 2, (TEX_SIZE - dh) / 2, dw, dh);

  const edgeColor = sampleEdgeColor(ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE));
  enhanceAlbedo(
    ctx,
    TEX_SIZE,
    TEX_SIZE,
    tune.saturation ?? DEFAULT_ALBEDO_SATURATION,
    tune.contrast ?? DEFAULT_ALBEDO_CONTRAST,
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return { texture, edgeColor };
}

async function loadRasterImage(src) {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });
}

async function loadLogoAssets(img, iconRoot) {
  const src = img.currentSrc || img.src;
  const tune = albedoTuneFromRoot(iconRoot);
  if (/\.(png|webp|jpe?g)$/i.test(src)) {
    const image = await loadRasterImage(src);
    return textureFromImage(image, tune);
  }
  await decodeImage(img);
  return textureFromImage(img, tune);
}

function darkenHex(hex, amount = 0.82) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(amount);
  return `#${c.getHexString()}`;
}

function resolveEdgeColor(iconRoot, sampled) {
  if (iconRoot.dataset.edgeColor) return iconRoot.dataset.edgeColor;
  return darkenHex(sampled);
}

function createStudioEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.05).texture;
  room.dispose();
  pmrem.dispose();
  scene.environment = env;
  return env;
}

async function initLogo3d(iconRoot, img) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = img.getAttribute('alt') || 'Project logo';
  const preset = iconRoot.dataset.iconPreset || 'ceramic';

  await decodeImage(img);

  img.classList.add('cs-icon-3d__fallback');
  iconRoot.classList.add('cs-icon--logo-3d-pending');

  const stage = document.createElement('div');
  stage.className = 'cs-icon-3d__stage';

  const canvas = document.createElement('canvas');
  canvas.className = 'cs-icon-3d__canvas';
  stage.appendChild(canvas);
  iconRoot.appendChild(stage);

  let texture;
  let sampledEdge;
  try {
    ({ texture, edgeColor: sampledEdge } = await loadLogoAssets(img, iconRoot));
  } catch (err) {
    console.warn('[case-study-logo-3d] logo load failed', err);
    stage.remove();
    iconRoot.classList.remove('cs-icon--logo-3d-pending');
    img.classList.remove('cs-icon-3d__fallback');
    return;
  }

  const edgeColor = resolveEdgeColor(iconRoot, sampledEdge);
  const geometry = createAppIconGeometry({
    quality: 'medium',
    depth: 0.24,
    bevel: 0.05,
    cornerRadius: 0.22,
  });
  const materials = createAppIconMaterials({
    preset,
    edgeColor,
    map: texture,
    faceEnvMapIntensity: 0.82,
    edgeEnvMapIntensity: 1.02,
    overrides: {
      face: { roughness: 0.24, clearcoat: 0.5 },
      edge: { roughness: 0.28, clearcoat: 0.52 },
    },
  });
  const mesh = new THREE.Mesh(geometry, materials.all);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const pivot = new THREE.Group();
  pivot.add(mesh);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.setSize(CANVAS_SIZE, CANVAS_SIZE, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;

  const scene = new THREE.Scene();
  const env = createStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
  fitIconToCamera(camera, pivot, mesh, INITIAL_ROTATION);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.65);
  key.position.set(3, 4, 5);
  const fill = new THREE.DirectionalLight(0xc7d4ff, 0.48);
  fill.position.set(-4, 1, 2);
  scene.add(key, fill, pivot);

  iconRoot.setAttribute('role', 'img');
  iconRoot.setAttribute('aria-label', label);

  const rotation = { ...INITIAL_ROTATION };
  let dragging = false;
  let pointer = { x: 0, y: 0 };
  let raf = 0;
  let inView = true;
  let tabActive = true;

  const applyRotation = () => {
    pivot.rotation.set(rotation.x, rotation.y, 0);
  };
  applyRotation();
  revealLogo3d(iconRoot, img, stage, renderer, scene, camera, reducedMotion);

  const onPointerDown = (e) => {
    if (reducedMotion) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = { x: e.clientX, y: e.clientY };
    dragging = true;
    canvas.classList.add('is-dragging');
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - pointer.x;
    const dy = e.clientY - pointer.y;
    pointer = { x: e.clientX, y: e.clientY };
    rotation.x += dy * 0.012;
    rotation.y += dx * 0.012;
    rotation.velocityX = dy * 0.5;
    rotation.velocityY = dx * 0.5;
    applyRotation();
  };

  const endDrag = (e) => {
    if (!dragging) return;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    dragging = false;
    canvas.classList.remove('is-dragging');
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  const tick = () => {
    raf = 0;
    if (!inView || !tabActive) return;

    const delta = Math.min(timer.update().getDelta(), 0.05);
    const next = updateIconRotation(rotation, delta, true, reducedMotion, dragging);
    Object.assign(rotation, next);
    applyRotation();
    renderer.render(scene, camera);

    if (!reducedMotion) raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (raf) return;
    timer.reset();
    if (reducedMotion) {
      renderer.render(scene, camera);
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (inView && tabActive) start();
      else stop();
    },
    { rootMargin: '64px' },
  ).observe(iconRoot);

  document.addEventListener('visibilitychange', () => {
    tabActive = document.visibilityState === 'visible';
    if (tabActive && inView) start();
    else stop();
  });

  start();
}

function boot() {
  if (!canUseWebGL()) return;
  const iconRoot = document.querySelector('.cs-icon--logo');
  const img = iconRoot?.querySelector('img');
  if (!iconRoot || !img) return;
  initLogo3d(iconRoot, img).catch((err) => console.warn('[case-study-logo-3d]', err));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}