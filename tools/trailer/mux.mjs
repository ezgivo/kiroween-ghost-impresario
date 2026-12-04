// Builds trailer.mp4 (narration + ambience) and trailer-silent.mp4 (captions only). v3.
// Inputs (assets-src/video/trailer): recording.mp4 (30 fps, 1280x720), timings.json, vo.json (+ `order`), vo-NN.mp3, ambience.mp3.
// Clips are laid out in `order`; the recording is retimed between clip anchors (0.9x-1.4x, never frozen).
// Scenes (lobby / interview / finale / result) are joined with 0.3 s crossfades; reactions get a slow push-in,
// the FURIOUS beat a face close-up, the file list a crop. Captions/cards are PNGs (this ffmpeg has no drawtext).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets-src/video/trailer');
const FF = '/usr/local/bin/ffmpeg';
const T = JSON.parse(fs.readFileSync(path.join(out, 'timings.json')));
const VO = JSON.parse(fs.readFileSync(path.join(out, 'vo.json'))).sort((a, b) => (a.order ?? a.n) - (b.order ?? b.n));
// The headless recorder's video clock can run slower than wall clock (video 136 s for 111 s of script), so
// event times are scaled by (video duration / wall duration) to land on the right frames.
const vdur = +execFileSync('/usr/local/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(out, 'recording.mp4')]).toString().trim();
const SC = vdur / (T.end + 0.4);
console.log('video/wall scale', SC.toFixed(3));
for (const k of Object.keys(T)) T[k] *= SC;
const ev = (name) => { const k = Object.keys(T).find((k) => k === name || k.startsWith(name + '_')); if (k === undefined) throw new Error('no event ' + name); return T[k]; };
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

const COLD = 5, END = 6, XF = 0.3, GAP = 0.4, W = 1280, H = 720;
const cuesAbs = VO.filter((v) => v.anchor === 'abs');
const cuesRec = VO.filter((v) => v.anchor !== 'abs');
// Pieces of the recording, one per anchored clip; scene = crossfade group.
const ra = cuesRec.map((c) => ev(c.anchor));
const sceneOf = (c) => (c.anchor === 'stage_open' ? 0 : c.anchor === 'confirm_done' ? 2 : c.anchor === 'result_screen' || c.anchor === 'click_copy' ? 3 : 1);
const pieces = [{ scene: 0, a: T.lobby, b: ev('stage_open'), speed: 1, fx: 'none', lobby: true }];
cuesRec.forEach((c, i) => {
  const b = i + 1 < ra.length ? ra[i + 1] : T.end;
  const fx = c.anchor === 'reaction_2' ? 'face' : /^reaction_/.test(c.anchor) ? 'push' : c.anchor === 'result_screen' ? 'files' : 'none';
  pieces.push({ scene: sceneOf(c), a: ra[i], b, clip: c, at: c.at, fx });
});
// Layout: sequential. Narration cannot overlap; the video slows (>=0.9x) to make room, a later clip is pushed if it still does not fit.
const cues = [];
let prevEnd = -1;
const place = (c, t) => { const s = Math.max(t, prevEnd + GAP); cues.push({ ...c, t: s }); prevEnd = s + c.duration; return s; };
place(cuesAbs[0], 1.5); place(cuesAbs[1], 0);
let cursor = COLD, sceneIdx = 0;
pieces.forEach((p) => {
  if (p.scene !== sceneIdx) { cursor -= XF * (p.scene - sceneIdx); sceneIdx = p.scene; }
  const R = p.b - p.a;
  if (p.clip) p.speed = clamp(R / (p.clip.duration + p.at + GAP), 0.9, 1.25);
  p.len = R / p.speed; p.t0 = cursor;
  if (p.clip) place(p.clip, cursor + p.at);
  cursor += p.len;
});
const lastPiece = pieces.at(-1);
let vidLen = cursor; // end of the recording part (before end card), crossfades already subtracted
if (prevEnd + 0.6 > vidLen) { lastPiece.pad = prevEnd + 0.6 - vidLen; vidLen = prevEnd + 0.6; console.warn('holding last frame', lastPiece.pad.toFixed(1), 's'); }
const total = vidLen + END;
console.log('planned length', total.toFixed(1), 's; speeds', pieces.map((p) => p.speed.toFixed(2)).join(' '));
if (total > 170) console.warn('LONGER THAN 2:50');

// --- PNG overlays
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await browser.newPage({ viewport: { width: W, height: H } });
async function png(name, body, bg) {
  await pg.setContent(`<body style="margin:0;width:${W}px;height:${H}px;background:${bg || 'transparent'};font-family:Georgia,serif">${body}</body>`);
  const f = path.join(out, name);
  await pg.screenshot({ path: f, omitBackground: !bg });
  return f;
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const blank = await png('cap-blank.png', '');
const capFiles = [];
for (const c of cues) capFiles.push(await png(`cap-${String(c.n).padStart(2, '0')}.png`, `<div style="position:absolute;left:0;right:0;top:18px;text-align:center"><span style="display:inline-block;max-width:760px;padding:8px 22px;background:rgba(0,0,0,.6);color:#fff;font-size:24px;line-height:1.3;border-radius:14px">${esc(c.text)}</span></div>`));
const endPng = await png('endcard.png', `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f3ece0"><div style="font-size:74px;letter-spacing:5px">THE GHOST IMPRESARIO</div><div style="margin-top:24px;font-size:27px;color:#b3ad9f">Tell him your idea. Take the plan to Kiro.</div><div style="margin-top:52px;font-size:30px;letter-spacing:4px">Kiroween 2026</div></div>`, '#0b0813');
await browser.close();
let list = 'ffconcat version 1.0\n', cur = 0;
const gap = (to) => { if (to > cur + 0.001) { list += `file '${blank}'\nduration ${(to - cur).toFixed(3)}\n`; cur = to; } };
cues.forEach((c, i) => { gap(c.t); const d = c.duration + 0.3; list += `file '${capFiles[i]}'\nduration ${d.toFixed(3)}\n`; cur += d; });
gap(total + 1);
list += `file '${blank}'\n`;
fs.writeFileSync(path.join(out, 'captions.ffconcat'), list);

// --- video graph
const inputs = ['-f', 'lavfi', '-t', String(COLD), '-i', `color=c=0x2a1d0c:s=${W}x${H}:r=30`, '-i', path.join(out, 'recording.mp4'), '-loop', '1', '-framerate', '30', '-t', String(END), '-i', endPng,
  '-f', 'concat', '-safe', '0', '-i', path.join(out, 'captions.ffconcat')];
const n = pieces.length;
let g = `[0:v]vignette=angle=PI/3:mode=backward,eq=brightness='-0.95+0.95*gt(t,1.5)*(0.5+0.5*abs(sin(t*29))*abs(sin(t*7)))':eval=frame,fade=t=in:st=1.5:d=0.2,format=yuv420p,setsar=1[cold];`;
g += `[1:v]fps=30,scale=${W}:${H},format=yuv420p,setsar=1,split=${n}${pieces.map((_, i) => `[r${i}]`).join('')};`;
pieces.forEach((p, i) => {
  const base = `[r${i}]trim=${p.a.toFixed(3)}:${p.b.toFixed(3)},setpts=(PTS-STARTPTS)/${p.speed.toFixed(4)}`;
  const pad = p.pad ? `,tpad=stop_mode=clone:stop_duration=${p.pad.toFixed(3)}` : '';
  let fx = '';
  if (p.fx === 'push') fx = `,scale=w='${W}*(1+0.12*t/${p.len.toFixed(2)})':h=-2:eval=frame,crop=${W}:${H}:x='min(max(0.62*iw-${W / 2},0),iw-${W})':y='min(max(0.42*ih-${H / 2},0),ih-${H})'`;
  if (p.fx === 'face') fx = `,crop=520:292:x=500:y=60,scale=${W}:${H}`; // close-up of the ghost's face
  if (p.fx === 'files') fx = `,scale=w='${W}*(1+0.1*t/${p.len.toFixed(2)})':h=-2:eval=frame,crop=${W}:${H}:x='min(max(0.6*iw-${W / 2},0),iw-${W})':y='min(max(0.5*ih-${H / 2},0),ih-${H})'`;
  g += `${base}${fx}${pad},setsar=1,format=yuv420p,fps=30[s${i}];`;
});
// Scene chains joined by 0.3 s crossfades.
const scenes = [0, 1, 2, 3].map((k) => pieces.map((p, i) => ({ p, i })).filter((x) => x.p.scene === k));
scenes.forEach((sc, k) => { g += `${sc.map((x) => `[s${x.i}]`).join('')}concat=n=${sc.length}:v=1:a=0[sc${k}];`; });
const slen = scenes.map((sc) => sc.reduce((a, x) => a + x.p.len + (x.p.pad || 0), 0));
let acc = slen[0], last = 'sc0';
for (let k = 1; k < 4; k++) { g += `[${last}][sc${k}]xfade=transition=fade:duration=${XF}:offset=${(acc - XF).toFixed(3)}[x${k}];`; last = `x${k}`; acc += slen[k] - XF; }
g += `[2:v]format=yuv420p,setsar=1,fade=t=in:st=0:d=1.2,fade=t=out:st=${END - 1.5}:d=1.5[end];`;
g += `[cold][${last}][end]concat=n=3:v=1:a=0[base];`;
g += `[3:v]fps=30,format=rgba[caps];[base]format=yuv420p[b2];[b2][caps]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`;
const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30'];
const vidOnly = path.join(out, 'trailer-video-only.mp4');
fs.writeFileSync(path.join(out, 'mux-plan.json'), JSON.stringify({ total, pieces: pieces.map((p) => ({ ...p, clip: p.clip?.n })), cues: cues.map((c) => ({ n: c.n, t: +c.t.toFixed(2), d: c.duration, text: c.text })) }, null, 2));
execFileSync(FF, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', g, '-map', '[vout]', ...enc, '-t', total.toFixed(3), vidOnly], { stdio: 'inherit' });

// --- audio: looped eerie ambience (about -22 dB, slow fade) under the narration
const aIn = ['-stream_loop', '-1', '-i', path.join(out, 'ambience.mp3')];
cues.forEach((c) => aIn.push('-i', path.join(out, c.file)));
let ag = `[0:a]atrim=0:${total.toFixed(2)},asetpts=N/SR/TB,volume=0.08,afade=t=in:st=0:d=3,afade=t=out:st=${(total - 4).toFixed(2)}:d=4[amb];`;
cues.forEach((c, i) => { const ms = Math.round(c.t * 1000); ag += `[${i + 1}:a]adelay=${ms}|${ms},volume=1.3[a${i}];`; });
ag += `[amb]${cues.map((_, i) => `[a${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=longest,atrim=0:${total.toFixed(2)},volume=2.0,alimiter=limit=0.8:level=0[aout]`;
const audio = path.join(out, 'trailer-audio.m4a');
execFileSync(FF, ['-y', '-loglevel', 'error', ...aIn, '-filter_complex', ag, '-map', '[aout]', '-c:a', 'aac', '-b:a', '160k', audio], { stdio: 'inherit' });
const withAudio = path.join(out, 'trailer.mp4'), silent = path.join(out, 'trailer-silent.mp4');
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', vidOnly, '-i', audio, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', withAudio]);
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', vidOnly, '-c', 'copy', '-an', '-movflags', '+faststart', silent]);
for (const f of fs.readdirSync(out)) if (/^cap-.*\.png$/.test(f) || f === 'trailer-video-only.mp4' || f === 'trailer-audio.m4a' || f === 'captions.ffconcat') fs.unlinkSync(path.join(out, f));
console.log('done', total.toFixed(1) + 's', withAudio, silent);
