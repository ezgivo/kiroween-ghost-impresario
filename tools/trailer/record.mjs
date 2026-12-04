// Records the ToolShed trailer take with Playwright. Usage: node record.mjs [url]
// Default URL: http://127.0.0.1:<port>/kiroween-ghost-impresario/ (dev server is started if none answers).
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const out = path.join(repo, 'assets-src/video/trailer');
fs.mkdirSync(out, { recursive: true });
const FFMPEG = '/usr/local/bin/ffmpeg';
const BASE = '/kiroween-ghost-impresario/'; // from vite.config.ts
let url = process.argv[2];

const up = (u) => new Promise((res) => { http.get(u, { headers: { accept: 'text/html' } }, (r) => { r.resume(); res(r.statusCode === 200); }).on('error', () => res(false)); }); // Node 16: no global fetch
let dev = null;
if (!url) {
  // The running vite may listen on IPv6 only; Node 16 resolves localhost to IPv4, so try each literal.
  for (const h of ['[::1]:5173', '127.0.0.1:5173']) { if (await up(`http://${h}${BASE}`)) { url = `http://${h}${BASE}`; break; } }
  url ||= `http://127.0.0.1:5188${BASE}`;
}
if (!(await up(url))) {
  dev = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5188'], { cwd: repo, stdio: 'ignore' });
  for (let i = 0; i < 60 && !(await up(url)); i++) await new Promise((r) => setTimeout(r, 500));
  if (!(await up(url))) { dev.kill(); throw new Error('dev server did not start: ' + url); }
}

// Answers are tuned to the real classifier (see reactions.log in the output folder).
// expect = reaction the script promises for this beat.
const BEATS = [
  // Observed rules: VAGUE=hedge word + <3 content words; DODGE after a bad answer escalates to FURIOUS (streak 2);
  // OPEN_DOOR probe (MAIN_SCENE has no failure case) = IRRITATED; otherwise APPROVE.
  { text: 'something for neighbours maybe', expect: 'DISAPPOINTED' },
  { text: 'idk, you decide', expect: 'FURIOUS' },
  // PlantPal answers come from tests/fixtures/plantpal.ts (the "everyone" beat is skipped to save time).
  { text: "PlantPal: neighbors in one building water each other's plants when someone travels.", expect: 'APPROVE' },
  { text: 'Apartment residents who travel for work.', expect: 'APPROVE' },
  { text: 'Post a trip, a neighbor accepts, gets watering reminders.', expect: 'IRRITATED' },
  { text: 'Each watering day the neighbor sends a photo check-in; if missed, a backup neighbor is pinged.', expect: 'APPROVE' },
  { text: 'No payments, no chat, one building only.', expect: 'APPROVE' },
  { text: "Stored in the building's account; only the owner and the sitter see a trip's photos.", expect: 'APPROVE' },
  { text: 'A test posts a trip, a neighbor accepts, and three check-ins complete.', expect: 'APPROVE' },
  { text: 'yes', expect: 'APPROVE', last: true },
];

const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const browser = await chromium.launch({
  headless: true,
  // Real GPU (Metal) gives ~60 fps; SwiftShader gave ~10 fps while recording, which looked choppy.
  args: ['--no-sandbox', '--use-angle=metal', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-zero-copy', '--autoplay-policy=no-user-gesture-required'],
});
const vdir = path.join(out, 'raw');
fs.rmSync(vdir, { recursive: true, force: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, recordVideo: { dir: vdir, size: { width: 1280, height: 720 } } });
const page = await ctx.newPage();
const t0 = Date.now();
const now = () => +((Date.now() - t0) / 1000).toFixed(2);
const timings = {};
const mark = (n) => { timings[n] = now(); console.log(String(timings[n]).padStart(7), n); };
let lobbyT = 0; // script time 0 = lobby shown (page load time is not part of the take)
const until = async (s) => { const d = lobbyT + s - now(); if (d > 0) await sleep(d); }; // hold to script time
const failures = [];
const reactionsSeen = [];

// Visible cursor dot (headless has none); follows mousemove.
await page.addInitScript(() => {
  addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(255,255,255,.85);border:2px solid #222;box-shadow:0 0 8px #fff8;z-index:2147483647;pointer-events:none;transition:transform .08s,left .7s cubic-bezier(.45,0,.2,1),top .7s cubic-bezier(.45,0,.2,1)';
    document.documentElement.appendChild(d);
    addEventListener('mousemove', (e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => (d.style.transform = 'scale(.7)'), true);
    addEventListener('mouseup', () => (d.style.transform = 'scale(1)'), true);
  });
});
page.on('pageerror', (e) => failures.push('pageerror: ' + e.message));

const reaction = () => page.evaluate(() => document.querySelector('#ghost [data-reaction]')?.dataset.reaction ?? null);
async function moveTo(sel) {
  // One real mouse move; the dot glides there with a CSS ease (0.9 s). Many mouse.move steps are very slow
  // while recording, which was the cause of the long idle stretches in the first take.
  const b = await page.locator(sel).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await sleep(0.8);
  return b;
}

try {
  await page.goto(url);
  mark('lobby');
  lobbyT = timings.lobby;
  await page.mouse.move(1100, 650);
  await sleep(6.5); // live lobby: title and drifting ghost play while the narrator speaks (real seconds, no freeze)
  mark('lobby_hold_end');
  await moveTo('#enter-btn');
  mark('click_enter');
  await page.mouse.down(); await sleep(0.1); await page.mouse.up();
  await page.waitForSelector('#answer-input', { state: 'visible', timeout: 15000 }).catch((e) => failures.push('chat not visible: ' + e.message));
  mark('stage_open');
  await sleep(3);
  mark('interview_start');
  const input = page.locator('#answer-input');
  let i = 0;
  for (const b of BEATS) {
    i++;
    await input.click();
    await sleep(0.4);
    mark(`type_${i}_start`);
    for (const ch of b.text) { await page.keyboard.type(ch); await sleep(0.045 + (ch === ' ' ? 0.02 : 0) + (Math.random() < 0.05 ? 0.15 : 0)); } // ~70 ms/key incl. automation overhead
    await sleep(0.4 + Math.random() * 0.2);
    await page.keyboard.press('Enter');
    mark(`type_${i}_sent`);
    // Observe the reaction once his reply is on screen.
    const seen = new Set();
    let final = null;
    const start = Date.now();
    await sleep(0.8);
    while (Date.now() - start < 25000) {
      const typingHidden = await page.evaluate(() => { const t = document.getElementById('typing'); return !t || t.hidden || getComputedStyle(t).display === 'none' || getComputedStyle(t).visibility === 'hidden' || t.offsetParent === null; });
      const r = await reaction();
      if (r) seen.add(r);
      if (typingHidden && r && r !== 'LISTENING' && r !== 'WAITING') { final = r; if (b.last) break; await sleep(1.5); break; }
      await sleep(0.1);
    }
    mark(`reaction_${i}_${final}`);
    reactionsSeen.push({ n: i, text: b.text, expect: b.expect, seen: [...seen], final, ok: final === b.expect });
    if (final !== b.expect) failures.push(`beat ${i} "${b.text}": expected ${b.expect}, saw ${final}`);
    // Hold the script's interview window: first four beats end by ~1:20 (rec 66).
  }
  mark('confirm_done');
  // Finale: wait for result screen.
  await page.waitForSelector('#copy-btn', { state: 'visible', timeout: 60000 }).catch((e) => failures.push('result not shown: ' + e.message));
  mark('result_screen');
  await sleep(1.5);
  // Show the file list live for the narrator (list of eight files), slow glide over it.
  const fl = await page.locator('#file-list').boundingBox().catch(() => null);
  if (fl) { await page.mouse.move(fl.x + fl.width / 2, fl.y + 30); await sleep(1.2); await page.mouse.move(fl.x + fl.width / 2, fl.y + Math.min(fl.height - 10, 160)); }
  await sleep(6.5);
  mark('files_shown');
  await moveTo('#copy-btn'); // glide 0.9 s + 1.0 s: click about 2 s after the result screen shows
  mark('click_copy');
  await page.mouse.down(); await sleep(0.1); await page.mouse.up();
  await sleep(9);
  mark('end');
} catch (e) {
  failures.push('fatal: ' + e.message);
  mark('aborted');
}
const video = page.video();
await ctx.close();
await browser.close();
if (dev) dev.kill();
const src = await video.path();
const dest = path.join(out, 'recording.webm');
fs.copyFileSync(src, dest);
fs.writeFileSync(path.join(out, 'timings.json'), JSON.stringify(timings, null, 2));
fs.writeFileSync(path.join(out, 'reactions.log.json'), JSON.stringify({ reactions: reactionsSeen, failures }, null, 2));
// webm -> mp4 (constant 30 fps)
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', dest, '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(out, 'recording.mp4')]);
console.log('reactions', JSON.stringify(reactionsSeen.map((r) => [r.n, r.expect, r.final])));
console.log('failures', failures);
