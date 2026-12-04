// Measures real rAF fps for chromium arg sets (diagnostic).
import { chromium } from 'playwright';
const url = 'http://127.0.0.1:5173/kiroween-ghost-impresario/';
const sets = { swift: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'], metal: ['--use-angle=metal','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-zero-copy'], headlessnew: null };
for (const [k, args] of Object.entries(sets)) {
  if (!args) continue;
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox', ...args] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: process.argv[2] ? { dir: '/tmp/fpsv', size: { width: 1280, height: 720 } } : undefined });
  const p = await ctx.newPage(); await p.goto(url); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) res(n / 3); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const gl = await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl'); const e = c && c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; });
  console.log(k, 'rAF fps', r.toFixed(1), gl);
  await b.close();
}
