// 3D theatre shell: room, curtains, stage floor, spotlight cone, parallax camera.
// Other files plug in as Layers (dust, fog, ghost) and as a moodFor() function.
import {
  AmbientLight,
  BoxGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SpotLight,
  WebGLRenderer,
  AdditiveBlending,
} from 'three';
import type { Reaction } from '../engine/types';
import type { Layer, MoodParams, Screen, Stage3D } from './types';
import { createFinale3D } from './finale3d';
import { createFpsWatch } from './perf';

export const NEUTRAL_MOOD: MoodParams = {
  lightColor: 0xfff0d0,
  lightIntensity: 1,
  flicker: 0,
  shake: 0,
  fogSurge: 0,
  calm: 0.5,
};

export interface Stage3DOptions {
  // Tests inject a fake renderer; the real one is created when this is missing.
  createRenderer?: () => WebGLRenderer;
  moodFor?: (r: Reaction) => MoodParams; // 9.4 plugs in here
  finale?: () => Promise<void>; // 9.5 plugs in here
  finaleMs?: number; // length of the built-in 3D finale, default 6000
  maxPixelRatio?: number; // default 2
  autoStart?: boolean; // default true: start the render loop
  onSlow?: () => void; // called once if frames stay too slow (9.7)
}

// Move `cur` toward `target` a little each frame (simple smoothing).
const ease = (cur: number, target: number, k: number) => cur + (target - cur) * k;

// A dead handle for browsers without WebGL: every call is safe and does nothing.
export function inert(): Stage3D {
  return {
    supported: false,
    setScreen() {},
    setMood() {},
    pulse() {},
    startFinale: () => Promise.resolve(),
    addLayer() {},
    dispose() {},
  };
}

export function createStage3D(parent: HTMLElement, opts: Stage3DOptions = {}): Stage3D {
  let renderer: WebGLRenderer;
  try {
    renderer = opts.createRenderer ? opts.createRenderer() : new WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    return inert(); // no WebGL: caller keeps the CSS stage
  }
  renderer.setPixelRatio(Math.min(opts.maxPixelRatio ?? 2, globalThis.devicePixelRatio || 1));
  renderer.setClearColor(0x07050b, 1);

  const host = document.createElement('div');
  host.id = 'stage3d';
  host.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);
  parent.appendChild(host);
  requestAnimationFrame?.(() => host.classList.add('is-on')); // fade in

  const scene = new Scene();
  scene.background = new Color(0x07050b);
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  // Camera rests per screen. Moving between them is a smooth glide, never a cut.
  const SCREENS: Record<Screen, { y: number; z: number; open: number }> = {
    lobby: { y: 2.4, z: 11, open: 0 }, // far back, curtains shut
    stage: { y: 1.6, z: 7, open: 1 }, // close, curtains open
    finale: { y: 2.2, z: 8.5, open: 1 },
    result: { y: 3, z: 12, open: 1 }, // pulled back so the panel has room
  };
  let screen: Screen = 'lobby';
  let open = 0; // curtain openness 0..1, eased
  const CAM_HOME = { x: 0, y: SCREENS.lobby.y, z: SCREENS.lobby.z };
  camera.position.set(CAM_HOME.x, CAM_HOME.y, CAM_HOME.z);
  let extraZ = 0; // narrow screens pull back a bit more

  // Room: back wall, floor, two side curtains.
  scene.add(new AmbientLight(0x4a4062, 1.4));
  const wall = new Mesh(new PlaneGeometry(24, 12), new MeshStandardMaterial({ color: 0x2c2240, roughness: 1 }));
  wall.position.set(0, 4, -6);
  scene.add(wall);
  const floor = new Mesh(new BoxGeometry(14, 0.3, 12), new MeshStandardMaterial({ color: 0x4a3626, roughness: 0.8 }));
  floor.position.set(0, -0.15, -1);
  scene.add(floor);
  const curtainMat = new MeshStandardMaterial({ color: 0x8a1830, roughness: 0.9, side: DoubleSide });
  const curtainL = new Mesh(new PlaneGeometry(6, 12), curtainMat);
  const curtainR = new Mesh(new PlaneGeometry(6, 12), curtainMat);
  curtainL.position.set(-5.6, 4.5, -3);
  curtainR.position.set(5.6, 4.5, -3);
  scene.add(curtainL, curtainR);

  // Spotlight + a faint visible cone.
  const spot = new SpotLight(NEUTRAL_MOOD.lightColor, 90, 25, 0.5, 0.6, 1.2);
  spot.position.set(0, 9, 2);
  spot.target.position.set(0, 0, -1);
  scene.add(spot, spot.target);
  const coneMat = new MeshBasicMaterial({
    color: NEUTRAL_MOOD.lightColor,
    transparent: true,
    opacity: 0.09,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const cone = new Mesh(new ConeGeometry(3.2, 9, 32, 1, true), coneMat);
  cone.position.set(0, 4.5, 0.5);
  cone.rotation.x = Math.PI; // wide end on the floor
  scene.add(cone);

  // Mood: current values ease toward the target set by setMood().
  const moodFor = opts.moodFor ?? (() => NEUTRAL_MOOD);
  let target: MoodParams = NEUTRAL_MOOD;
  const mood: MoodParams = { ...NEUTRAL_MOOD };
  let pulseLeft = 0;
  const layers: Layer[] = [];

  // Pointer parallax: -1..1 on both axes.
  const pointer = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    pointer.y = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove);

  const resize = () => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow screens: pull the camera back so the stage still fits.
    extraZ = w / h < 1 ? 3 : 0;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  let raf = 0;
  let last = 0;
  let disposed = false;
  let time = 0;

  const fps = createFpsWatch();
  let paused = false;
  let gaveUp = false; // too slow once: never restart

  const frame = (now: number) => {
    if (disposed || paused) return;
    raf = requestAnimationFrame(frame);
    // Real gap for the fps watch; clamped gap for motion (no jumps after a stall).
    const raw = last ? (now - last) / 1000 : 0.016;
    last = now;
    if (fps.tick(raw)) {
      cancelAnimationFrame(raf); // stop: no more frames from here
      paused = gaveUp = true;
      opts.onSlow?.(); // too slow: the app drops to the CSS stage
      return;
    }
    renderFrame(Math.min(0.1, raw));
  };

  // Hidden tab: stop drawing (saves battery). Visible again: resume without a time jump.
  const onVisibility = () => {
    if (disposed || gaveUp) return;
    if (document.hidden) {
      paused = true;
      cancelAnimationFrame(raf);
    } else if (paused) {
      paused = false;
      last = 0;
      if (opts.autoStart !== false) raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  // One step of the scene. Exposed through the handle's internals for tests.
  function renderFrame(dt: number) {
    time += dt;
    const k = Math.min(1, dt * 3);
    mood.lightIntensity = ease(mood.lightIntensity, target.lightIntensity, k);
    mood.flicker = ease(mood.flicker, target.flicker, k);
    mood.shake = ease(mood.shake, target.shake, k);
    mood.fogSurge = ease(mood.fogSurge, target.fogSurge, k);
    mood.calm = ease(mood.calm, target.calm, k);
    mood.lightColor = target.lightColor; // colour snaps; blending hex values looks muddy

    // Flicker: fast noise from two sines, scaled by the mood.
    const noise = Math.sin(time * 41) * Math.sin(time * 17.3);
    pulseLeft = Math.max(0, pulseLeft - dt);
    const lamp = mood.lightIntensity * (1 - mood.flicker * 0.5 * (noise + 1)) + pulseLeft * 0.8;
    spot.intensity = 90 * lamp;
    spot.color.setHex(mood.lightColor);
    coneMat.color.setHex(mood.lightColor);
    coneMat.opacity = 0.09 * lamp;

    // Camera: gentle parallax + shake.
    const shakeX = (Math.sin(time * 63) + Math.sin(time * 37)) * 0.04 * mood.shake;
    const shakeY = Math.sin(time * 71) * 0.04 * mood.shake;
    camera.position.x = ease(camera.position.x, CAM_HOME.x + pointer.x * 0.6 + shakeX, 0.08);
    camera.position.y = ease(camera.position.y, CAM_HOME.y - pointer.y * 0.3 + shakeY, 0.08);
    const goal = SCREENS[screen];
    CAM_HOME.y = ease(CAM_HOME.y, goal.y, 0.03);
    CAM_HOME.z = ease(CAM_HOME.z, goal.z, 0.03);
    camera.position.z = CAM_HOME.z + extraZ;
    open = ease(open, goal.open, 0.025);
    curtainL.position.x = -(3 + open * 2.6);
    curtainR.position.x = 3 + open * 2.6;
    camera.lookAt(0, 2.6, -1);

    for (const l of layers) l.update(dt, time, mood);
    renderer.render(scene, camera);
  }

  function addLayer(layer: Layer) {
    layers.push(layer);
    scene.add(layer.object);
  }
  function removeLayer(layer: Layer) {
    const i = layers.indexOf(layer);
    if (i >= 0) layers.splice(i, 1);
    scene.remove(layer.object);
    layer.dispose();
  }

  if (opts.autoStart !== false) raf = requestAnimationFrame(frame);

  return {
    supported: true,
    setScreen(s) {
      screen = s;
    },
    setMood(r) {
      target = moodFor(r);
    },
    pulse() {
      pulseLeft = 0.25;
    },
    startFinale: () => {
      if (opts.finale) return opts.finale();
      if (opts.autoStart === false) return Promise.resolve(); // no loop running: nothing to wait for
      const f = createFinale3D({ ms: opts.finaleMs });
      addLayer(f);
      return f.done.then(() => removeLayer(f));
    },
    addLayer,
    dispose() {
      if (disposed) return; // safe to call twice
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const l of layers) l.dispose();
      layers.length = 0;
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose?.();
      });
      renderer.dispose();
      host.remove();
    },
  };
}
