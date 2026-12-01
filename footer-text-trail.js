import {
  CanvasTexture,
  Clock,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

const TEXT = "Let's chat";
const FONT_FAMILY = '"Archivo", system-ui, sans-serif';
const FONT_WEIGHT = 600;

const BASE_VERTEX = /* glsl */ `
  varying vec2 v_uv;
  void main () {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    v_uv = uv;
  }
`;

const TEXT_FRAGMENT = /* glsl */ `
  uniform sampler2D sampler;
  uniform vec3 color;
  varying vec2 v_uv;
  void main () {
    vec4 texColor = texture2D(sampler, v_uv);
    if (texColor.a < 0.9) {
      discard;
    }
    gl_FragColor = vec4(color, 1.0);
  }
`;

const PERSISTENCE_FRAGMENT = /* glsl */ `
  uniform sampler2D sampler;
  uniform float time;
  uniform vec2 mousePos;
  uniform float rgbPersistFactor;
  uniform float alphaPersistFactor;
  varying vec2 v_uv;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main () {
    float a = snoise(vec3(v_uv * 1.0, time * 0.1)) * 0.0032;
    float b = snoise(vec3(v_uv * 1.0, time * 0.1 + 100.0)) * 0.0032;
    vec4 t0 = texture2D(sampler, v_uv + vec2(a, b) + mousePos * 0.0035);
    gl_FragColor = vec4(t0.xyz * rgbPersistFactor, t0.a * alphaPersistFactor);
  }
`;

function cssVarRgb01(name) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!raw) return [0.5, 0.5, 0.5];
  if (raw.startsWith('#')) {
    const n = raw.replace('#', '');
    const v = Number.parseInt(n.length === 3 ? n.split('').map((c) => c + c).join('') : n, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => c / 255);
  }
  const rgbMatch = raw.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (rgbMatch) {
    return rgbMatch.slice(1, 4).map(Number).map((c) => c / 255);
  }
  return [0.5, 0.5, 0.5];
}

function themeColors() {
  return {
    ink: cssVarRgb01('--footer-cta-ink'),
    trail: cssVarRgb01('--footer-cta-trail'),
  };
}

export function initFooterTextTrail(tile) {
  if (!tile || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    tile?.classList.add('footer-cta--static');
    return () => {};
  }

  let colors = themeColors();
  const persistColor = [...colors.trail];
  let targetPersistColor = [...colors.trail];
  const mousePos = [0, 0];
  const targetMousePos = [0, 0];

  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
  });
  renderer.domElement.className = 'footer-cta__canvas';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  tile.prepend(renderer.domElement);
  tile.classList.add('footer-cta--live');

  const clock = new Clock();
  const scene = new Scene();
  const fluidScene = new Scene();

  let width = 1;
  let height = 1;

  const orthoCamera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
  orthoCamera.position.set(0, 0, 1);
  orthoCamera.lookAt(new Vector3(0, 0, 0));

  let fluidRenderTarget0;
  let fluidRenderTarget1;

  let fullscreenQuadMaterial;
  let labelMesh;
  let labelMaterial;

  const texCanvas = document.createElement('canvas');
  const texCtx = texCanvas.getContext('2d');

  function drawText() {
    const maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, 2048);
    const texW = maxTextureSize;
    const texH = Math.round(maxTextureSize * 0.38);
    texCanvas.width = texW;
    texCanvas.height = texH;

    texCtx.clearRect(0, 0, texW, texH);
    texCtx.fillStyle = '#fff';
    texCtx.textAlign = 'center';
    texCtx.textBaseline = 'middle';

    const referenceFontSize = 220;
    texCtx.font = `${FONT_WEIGHT} ${referenceFontSize}px ${FONT_FAMILY}`;
    const textWidth = texCtx.measureText(TEXT).width;
    const horizontalPadding = 0.78;
    const deltaWidth = (texCanvas.width * horizontalPadding) / textWidth;
    const fontSize = referenceFontSize * deltaWidth;
    texCtx.font = `${FONT_WEIGHT} ${fontSize}px ${FONT_FAMILY}`;
    texCtx.fillText(TEXT, texCanvas.width / 2, texCanvas.height / 2);

    if (labelMaterial.uniforms.sampler.value) {
      labelMaterial.uniforms.sampler.value.dispose();
    }
    const texture = new CanvasTexture(texCanvas);
    texture.needsUpdate = true;
    labelMaterial.uniforms.sampler.value = texture;
  }

  function fitTargets() {
    const rect = tile.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);

    renderer.setSize(width, height, false);

    orthoCamera.left = -width / 2;
    orthoCamera.right = width / 2;
    orthoCamera.top = height / 2;
    orthoCamera.bottom = -height / 2;
    orthoCamera.updateProjectionMatrix();

    const planeW = Math.min(width * 0.92, 720);
    const planeH = Math.max(planeW * 0.34, height * 0.45);

    if (!fluidRenderTarget0) {
      const rtOpts = { depthBuffer: false, stencilBuffer: false };
      fluidRenderTarget0 = new WebGLRenderTarget(width, height, rtOpts);
      fluidRenderTarget1 = new WebGLRenderTarget(width, height, rtOpts);

      fullscreenQuadMaterial = new ShaderMaterial({
        uniforms: {
          sampler: { value: null },
          time: { value: 0 },
          mousePos: { value: new Vector2(-1, 1) },
          rgbPersistFactor: { value: 0.965 },
          alphaPersistFactor: { value: 0.88 },
        },
        vertexShader: BASE_VERTEX,
        fragmentShader: PERSISTENCE_FRAGMENT,
        transparent: true,
      });

      const fullscreenQuad = new Mesh(new PlaneGeometry(width, height), fullscreenQuadMaterial);
      fluidScene.add(fullscreenQuad);

      labelMaterial = new ShaderMaterial({
        uniforms: {
          sampler: { value: null },
          color: { value: new Vector3(...colors.ink) },
        },
        vertexShader: BASE_VERTEX,
        fragmentShader: TEXT_FRAGMENT,
        transparent: true,
      });

      labelMesh = new Mesh(new PlaneGeometry(planeW, planeH), labelMaterial);
      scene.add(labelMesh);
    } else {
      fluidRenderTarget0.setSize(width, height);
      fluidRenderTarget1.setSize(width, height);
      fluidScene.children[0].geometry.dispose();
      fluidScene.children[0].geometry = new PlaneGeometry(width, height);
      labelMesh.geometry.dispose();
      labelMesh.geometry = new PlaneGeometry(planeW, planeH);
    }
  }

  function onAnimLoop() {
    const dt = clock.getDelta();

    persistColor[0] += (targetPersistColor[0] - persistColor[0]) * dt;
    persistColor[1] += (targetPersistColor[1] - persistColor[1]) * dt;
    persistColor[2] += (targetPersistColor[2] - persistColor[2]) * dt;

    const mouseSpeed = dt * 5;
    mousePos[0] += (targetMousePos[0] - mousePos[0]) * mouseSpeed;
    mousePos[1] += (targetMousePos[1] - mousePos[1]) * mouseSpeed;
    fullscreenQuadMaterial.uniforms.mousePos.value.set(mousePos[0], mousePos[1]);
    fullscreenQuadMaterial.uniforms.time.value = clock.getElapsedTime();

    renderer.autoClearColor = false;

    fullscreenQuadMaterial.uniforms.sampler.value = fluidRenderTarget1.texture;
    renderer.setRenderTarget(fluidRenderTarget0);
    renderer.clearColor();
    renderer.render(fluidScene, orthoCamera);

    labelMesh.material.uniforms.color.value.set(...persistColor);
    renderer.render(scene, orthoCamera);

    renderer.setRenderTarget(null);
    renderer.clearColor();

    colors = themeColors();
    labelMesh.material.uniforms.color.value.set(...colors.ink);
    renderer.render(fluidScene, orthoCamera);
    renderer.render(scene, orthoCamera);

    const temp = fluidRenderTarget0;
    fluidRenderTarget0 = fluidRenderTarget1;
    fluidRenderTarget1 = temp;

    requestAnimationFrame(onAnimLoop);
  }

  function onPointerMove(e) {
    const rect = tile.getBoundingClientRect();
    targetMousePos[0] = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    targetMousePos[1] = (1 - (e.clientY - rect.top) / rect.height) * 2 - 1;
  }

  function onPointerLeave() {
    targetMousePos[0] = 0;
    targetMousePos[1] = 0;
  }

  const driftTrailTarget = () => {
    const { trail } = themeColors();
    const wobble = 0.035;
    targetPersistColor = trail.map((c) => c + (Math.random() - 0.5) * wobble);
  };

  const colorTimer = window.setInterval(driftTrailTarget, 4000);
  driftTrailTarget();

  const resizeObserver = new ResizeObserver(() => fitTargets());

  const themeObserver = new MutationObserver(() => {
    colors = themeColors();
    targetPersistColor = [...colors.trail];
    persistColor[0] = colors.trail[0];
    persistColor[1] = colors.trail[1];
    persistColor[2] = colors.trail[2];
    labelMesh?.material.uniforms.color.value.set(...colors.ink);
    if (fluidRenderTarget0) {
      renderer.setRenderTarget(fluidRenderTarget0);
      renderer.clearColor();
      renderer.setRenderTarget(fluidRenderTarget1);
      renderer.clearColor();
      renderer.setRenderTarget(null);
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  async function start() {
    try {
      await document.fonts.load(`${FONT_WEIGHT} 1em ${FONT_FAMILY}`);
    } catch {
      /* use fallback stack */
    }
    fitTargets();
    drawText();
    resizeObserver.observe(tile);
    tile.addEventListener('pointermove', onPointerMove);
    tile.addEventListener('pointerleave', onPointerLeave);
    onAnimLoop();
  }

  start();

  return () => {
    clearInterval(colorTimer);
    themeObserver.disconnect();
    resizeObserver.disconnect();
    tile.removeEventListener('pointermove', onPointerMove);
    tile.removeEventListener('pointerleave', onPointerLeave);
    renderer.dispose();
  };
}

const tile = document.getElementById('footer3d');
if (tile) {
  initFooterTextTrail(tile);
}