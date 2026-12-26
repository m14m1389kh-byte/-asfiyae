import { getPerformanceProfile, type APELevel, type APEProfile } from '../utils/adaptive-performance';
import {
  NeutralToneMapping, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial,
  Path, PerspectiveCamera, PMREMGenerator, Scene, Shape, SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import logo from '../../data/logo-shape.json';

const MAX = Math.PI / 6; // حداکثر ۳۰ درجه
const FOLLOW = 0.25; // دنبال کردن موس: یک‌چهارم دامنه، یعنی حداکثر ۷٫۵ درجه
const FLOAT_SPEED = 0.001; // دوره‌ی شناوری حدود ۶٫۲۸ ثانیه
const FLOAT_RANGE = 0.18; // جابه‌جایی محدود در فضای مدل
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

// لوگوی لعابی: رویه‌ی براق با گرادینت آبی، پخ گرد و پهلوی فلزی سرمه‌ای
function init(host: HTMLElement) {
  const canvas = host.querySelector('canvas')!;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    host.dataset.logoMotion = document.documentElement.classList.contains('mobile-lite')
      ? 'float-only-fallback'
      : 'static-fallback';
    return; // بدون WebGL همان تصویر لوگو می‌ماند
  }
  let profile: APEProfile = getPerformanceProfile((document.documentElement.dataset.apeLevel as APELevel) || 'balanced');
  renderer.setPixelRatio(Math.min(devicePixelRatio, profile.maxDpr));
  renderer.toneMapping = NeutralToneMapping;

  const points = (list: number[][]) => list.map(([x, y]) => new Vector2(x, y));
  const shapes = logo.shapes.map((s) => {
    const shape = new Shape(points(s.outline));
    shape.holes = s.holes.map((h) => new Path(points(h)));
    return shape;
  });
  const depth = 0.55;
  const extruded = new ExtrudeGeometry(shapes, { depth, bevelThickness: 0.24, bevelSize: 0.09, bevelOffset: -0.08, bevelSegments: 10, curveSegments: 6 });
  extruded.translate(0, 0, -depth / 2);
  // نرمال‌های پیوسته تا دیواره‌ها یکدست و بدون خط برش دیده شوند
  const geometry = toCreasedNormals(extruded, Math.PI / 3);
  // رویه کاملاً صاف بماند و سایه‌ی مورب نیفتد
  for (const caps of geometry.groups.filter((g) => g.materialIndex === 0)) // هر حرف گروه رویه‌ی خودش را دارد
  for (let i = caps.start; i < caps.start + caps.count; i++) {
    geometry.attributes.normal.setXYZ(i, 0, 0, Math.sign(geometry.attributes.position.getZ(i)));
  }

  // گرادینت به‌صورت بافت (نه رنگ رأس‌ها) تا روی رویه خط مورب نیفتد
  const paint = document.createElement('canvas');
  paint.width = paint.height = 512;
  const pen = paint.getContext('2d')!;
  const gradient = pen.createLinearGradient(384, 0, 128, 512);
  gradient.addColorStop(0, '#22d3ee');
  gradient.addColorStop(0.5, '#2563eb');
  gradient.addColorStop(1, '#1e2a8a');
  pen.fillStyle = gradient;
  pen.fillRect(0, 0, 512, 512);
  const map = new CanvasTexture(paint);
  map.colorSpace = SRGBColorSpace;
  map.repeat.set(0.1, 0.1); // مختصات رویه از ۵- تا ۵ است
  map.offset.set(0.5, 0.5);

  const face = new MeshPhysicalMaterial({ map, roughness: 0.38, metalness: 0.1, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const side = new MeshPhysicalMaterial({ color: '#172a7a', roughness: 0.35, metalness: 0.45, clearcoat: 0.5 });
  const model = new Group();
  model.add(new Mesh(geometry, [face, side]));

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose(); // اتاق نور فقط برای ساخت انعکاس لازم است
  pmrem.dispose();
  scene.environmentIntensity = 0.4; // انعکاس ملایم تا رنگ در هیچ زاویه‌ای سفید نشود
  const key = new DirectionalLight('#ffffff', 1.3);
  key.position.set(-4, 6, 8);
  const rim = new DirectionalLight('#67e8f9', 0.9);
  rim.position.set(8, -2, 3);
  scene.add(model, key, rim);

  // Repaint the 3D brand mark from the active site palette, including after
  // the asynchronous public theme request completes.
  const applyBrandTheme = () => {
    const styles = getComputedStyle(document.documentElement);
    const primary = styles.getPropertyValue('--primary').trim() || '#2563eb';
    const hover = styles.getPropertyValue('--primary-hover').trim() || '#1d4ed8';
    const soft = styles.getPropertyValue('--primary-soft').trim() || '#eff6ff';
    const gradient = pen.createLinearGradient(384, 0, 128, 512);
    gradient.addColorStop(0, soft);
    gradient.addColorStop(0.5, primary);
    gradient.addColorStop(1, hover);
    pen.clearRect(0, 0, 512, 512);
    pen.fillStyle = gradient;
    pen.fillRect(0, 0, 512, 512);
    map.needsUpdate = true;
    side.color.set(hover);
    rim.color.set(soft);
  };
  applyBrandTheme();
  document.documentElement.addEventListener('asfiyae:themechange', applyBrandTheme);
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileFloatOnly = document.documentElement.classList.contains('mobile-lite');
  const pointerResponsive = !mobileFloatOnly && matchMedia('(hover: hover) and (pointer: fine)').matches;
  let tx = 0, ty = 0, moved = -1e9, visible = false, frame = 0, timer = 0, lastPointerAt = 0;

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // جا برای چرخش و حرکت معلق، تا لبه‌ها بریده نشوند
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.z = (Math.max(logo.height, logo.width / camera.aspect) * 1.28) / (2 * tan) + depth;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  const pause = () => {
    window.clearTimeout(timer);
    timer = 0;
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const play = () => {
    if (!reduced && visible && !document.hidden && !frame && !timer) frame = requestAnimationFrame(draw);
  };
  const draw = (now: number) => {
    if (mobileFloatOnly) {
      // Mobile: preserve the original 3D form, but lock orientation and float only vertically.
      model.rotation.set(0, 0, 0);
      model.position.y = Math.sin(now * FLOAT_SPEED) * FLOAT_RANGE * profile.motionScale;
    } else {
      const idle = !pointerResponsive && now - moved > 3000;
      const x = (idle ? Math.sin(now * 0.0007) * 0.5 : tx * FOLLOW) * profile.motionScale;
      const y = (idle ? Math.sin(now * 0.0005) * 0.2 : ty * FOLLOW) * profile.motionScale;
      model.rotation.y += (x * MAX - model.rotation.y) * 0.08;
      model.rotation.x += (y * MAX - model.rotation.x) * 0.08;
      model.position.y = Math.sin(now * FLOAT_SPEED) * FLOAT_RANGE * profile.motionScale;
    }
    renderer.render(scene, camera);
    frame = 0;
    if (visible && !document.hidden) {
      // The mobile logo only floats vertically; 30 FPS preserves the motion
      // while avoiding unnecessary high-frequency GPU work on touch devices.
      const targetFps = mobileFloatOnly ? Math.min(profile.maxFps, 30) : profile.maxFps;
      timer = window.setTimeout(() => {
        timer = 0;
        play();
      }, 1000 / targetFps);
    }
  };

  if (!reduced) {
    if (pointerResponsive) {
      const aim = (e: PointerEvent) => {
        if (!visible || performance.now() - lastPointerAt < 1000 / profile.pointerHz) return;
        lastPointerAt = performance.now();
        const r = host.getBoundingClientRect();
        tx = clamp((e.clientX - r.left - r.width / 2) / (innerWidth / 2));
        ty = clamp((e.clientY - r.top - r.height / 2) / (innerHeight / 2));
        moved = performance.now();
      };
      addEventListener('pointermove', aim, { passive: true });
      addEventListener('pointerdown', aim, { passive: true });
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else pause();
    }).observe(host);
  }
  new ResizeObserver(resize).observe(host);
  resize();
  window.addEventListener('ape:profilechange', (event) => {
    profile = (event as CustomEvent<APEProfile>).detail;
    renderer.setPixelRatio(Math.min(devicePixelRatio, profile.maxDpr));
    resize();
    pause();
    play();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : play());
  host.dataset.logoMotion = mobileFloatOnly ? 'float-only' : pointerResponsive ? 'pointer' : 'ambient';
  host.classList.add('ready');
}

const host = document.querySelector<HTMLElement>('[data-logo3d]');
if (host) init(host);
