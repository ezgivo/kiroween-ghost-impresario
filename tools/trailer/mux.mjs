// Builds trailer.mp4 (voice-over + drone) and trailer-silent.mp4 (captions only).
// Inputs (assets-src/video/trailer): recording.mp4, timings.json, vo.json, vo-NN.mp3.
// Captions, title and end card are PNGs rendered with Playwright (this ffmpeg build has no drawtext/libass).
// Speed: all captions go into ONE overlay input (ffconcat of PNGs), x264 preset veryfast.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets-src/video/trailer');
const FF = '/usr/local/bin/ffmpeg';
const T = JSON.parse(fs.readFileSync(path.join(out, 'timings.json')));
const VO = JSON.parse(fs.readFileSync(path.join(out, 'vo.json')));
// Anchor lookup: exact name or "name_*" (e.g. reaction_3 -> reaction_3_APPROVE). Falls back to the nearest earlier reaction.
const ev = (name) => {
  const k = Object.keys(T).find((k) => k === name || k.startsWith(name + '_'));
  if (k !== undefined) return T[k];
  const m = name.match(/^reaction_(\d+)$/);
  if (m) { for (let n = +m[1]; n > 0; n--) { const kk = Object.keys(T).find((k) => k.startsWith(`reaction_${n}_`)); if (kk) { console.warn('anchor fallback', name, '->', kk); return T[kk]; } } }
  throw new Error('no event ' + name);
};

const COLD = 14, END = 8, LOBBY_OUT = 14, SPEED = 1.25;
const L = T.lobby, holdEnd = T.lobby_hold_end, startI = ev('interview_start'), conf = ev('confirm_done'), copy = ev('click_copy'), endT = T.end;
// Recording segments. `out` = fixed output length (slow-motion + freeze) for the lobby; typing runs at 1.25x at most.
const SEG = [
  { a: L, b: holdEnd, speed: 0.4, out: LOBBY_OUT }, // lobby: slow-mo then freeze so the title scene lasts 14 s
  { a: holdEnd, b: startI, speed: 1 },
  { a: startI, b: conf, speed: SPEED },
  { a: conf, b: endT, speed: 1 },
];
let acc = COLD;
for (const s of SEG) { s.t0 = acc; s.len = s.out ?? (s.b - s.a) / s.speed; acc += s.len; }
function outTime(rec) {
  for (const s of SEG) if (rec <= s.b) return s.t0 + Math.max(0, rec - s.a) / s.speed;
  return acc;
}
const cues = VO.map((v) => ({ ...v, t: v.anchor === 'abs' ? v.at : outTime(ev(v.anchor)) + v.at }));
// A clip never overlaps the previous one.
for (let i = 1; i < cues.length; i++) cues[i].t = Math.max(cues[i].t, cues[i - 1].t + cues[i - 1].duration + 0.25);
// The last clip must end before the end card: hold the final frame longer if needed.
const lastEnd = cues.at(-1).t + cues.at(-1).duration + 0.5;
if (lastEnd > acc) { const extra = lastEnd - acc; SEG.at(-1).pad = extra; acc += extra; }
const total = acc + END;
console.log('planned length', total.toFixed(1), 's');

// --- PNG overlays
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await browser.newPage({ viewport: { width: 1440, height: 810 } });
async function png(name, body, bg) {
  await pg.setContent(`<body style="margin:0;width:1440px;height:810px;background:${bg || 'transparent'};font-family:Georgia,serif">${body}</body>`);
  const f = path.join(out, name);
  await pg.screenshot({ path: f, omitBackground: !bg });
  return f;
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const blank = await png('cap-blank.png', '');
const capFiles = [];
for (const c of cues) capFiles.push(await png(`cap-${String(c.n).padStart(2, '0')}.png`, `<div style="position:absolute;left:0;right:0;top:22px;text-align:center"><span style="display:inline-block;max-width:700px;padding:10px 24px;background:rgba(0,0,0,.6);color:#fff;font-size:30px;line-height:1.3;border-radius:16px">${esc(c.text)}</span></div>`));
const endPng = await png('endcard.png', `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f3ece0"><div style="font-size:84px;letter-spacing:6px">THE GHOST IMPRESARIO</div><div style="margin-top:28px;font-size:30px;color:#b3ad9f">Tell him your idea. Take the plan to Kiro.</div><div style="margin-top:60px;font-size:34px;letter-spacing:4px">Kiroween 2026</div></div>`, '#0b0813');
await browser.close();
// One caption track: blank until each cue, then its PNG for duration + 0.4 s.
let list = 'ffconcat version 1.0\n', cur = 0;
const gap = (to) => { if (to > cur + 0.001) { list += `file '${blank}'\nduration ${(to - cur).toFixed(3)}\n`; cur = to; } };
cues.forEach((c, i) => { gap(c.t); const d = c.duration + 0.4; list += `file '${capFiles[i]}'\nduration ${d.toFixed(3)}\n`; cur += d; });
gap(total);
list += `file '${blank}'\n`;
fs.writeFileSync(path.join(out, 'captions.ffconcat'), list);

// --- video graph
const inputs = ['-f', 'lavfi', '-t', String(COLD), '-i', 'color=c=0x2a1d0c:s=1440x810:r=30', '-i', path.join(out, 'recording.mp4'), '-loop', '1', '-t', String(END), '-i', endPng,
  '-f', 'concat', '-safe', '0', '-i', path.join(out, 'captions.ffconcat')];
const n = SEG.length;
let g = `[0:v]vignette=angle=PI/3:mode=backward,eq=brightness='-0.95+0.95*gt(t,9)*(0.55+0.45*abs(sin(t*29))*abs(sin(t*7)))':eval=frame,fade=t=in:st=9:d=0.2,format=yuv420p,setsar=1[cold];`;
g += `[1:v]fps=30,format=yuv420p,setsar=1,split=${n}${SEG.map((_, i) => `[r${i}]`).join('')};`;
SEG.forEach((s, i) => {
  const pad = s.out ? `,tpad=stop_mode=clone:stop_duration=${Math.max(0, s.out - (s.b - s.a) / s.speed).toFixed(3)}` : s.pad ? `,tpad=stop_mode=clone:stop_duration=${s.pad.toFixed(3)}` : '';
  g += `[r${i}]trim=${s.a}:${s.b},setpts=(PTS-STARTPTS)/${s.speed}${pad}[s${i}];`;
});
g += `[2:v]format=yuv420p,setsar=1,fade=t=in:st=0:d=1.5,fade=t=out:st=${END - 1.5}:d=1.5[end];`;
g += `[cold]${SEG.map((_, i) => `[s${i}]`).join('')}[end]concat=n=${n + 2}:v=1:a=0[base];`;
g += `[3:v]fps=30,format=rgba[caps];[base]format=yuv420p[b2];[b2][caps]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[vout]`;
const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30'];
const vidOnly = path.join(out, 'trailer-video-only.mp4');
fs.writeFileSync(path.join(out, 'mux-plan.json'), JSON.stringify({ total, segments: SEG, cues: cues.map((c) => ({ n: c.n, t: +c.t.toFixed(2), d: c.duration, text: c.text })) }, null, 2));
execFileSync(FF, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', g, '-map', '[vout]', ...enc, '-t', String(total), vidOnly], { stdio: 'inherit' });

// --- audio: wind in the cold open, very low drone, voice-over clips
const aIn = [];
cues.forEach((c) => aIn.push('-i', path.join(out, c.file)));
let ag = `anoisesrc=d=${total}:c=brown:a=0.5,bandpass=f=500:w=300,tremolo=f=0.18:d=0.7,volume='0.5*lt(t,${COLD})+0.08':eval=frame[wind];` +
  `sine=f=55:d=${total}[d1];sine=f=82.5:d=${total}[d2];[d1][d2]amix=inputs=2:normalize=0,volume=0.035,lowpass=f=200[drone];[wind]volume=0.5[w];[w][drone]amix=inputs=2:normalize=0[bed];`;
cues.forEach((c, i) => { const ms = Math.round(c.t * 1000); ag += `[${i}:a]adelay=${ms}|${ms},volume=1.5[a${i}];`; });
ag += `[bed]${cues.map((_, i) => `[a${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=longest,afade=t=out:st=${total - 2}:d=2,atrim=0:${total}[aout]`;
const audio = path.join(out, 'trailer-audio.m4a');
execFileSync(FF, ['-y', '-loglevel', 'error', ...aIn, '-filter_complex', ag, '-map', '[aout]', '-c:a', 'aac', '-b:a', '160k', audio], { stdio: 'inherit' });
// Both files are overwritten in place.
const withAudio = path.join(out, 'trailer.mp4'), silent = path.join(out, 'trailer-silent.mp4');
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', vidOnly, '-i', audio, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', withAudio]);
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', vidOnly, '-c', 'copy', '-an', '-movflags', '+faststart', silent]);
for (const f of fs.readdirSync(out)) if (/^cap-.*\.png$/.test(f) || f === 'trailer-video-only.mp4' || f === 'trailer-audio.m4a' || f === 'captions.ffconcat') fs.unlinkSync(path.join(out, f));
console.log('done', total.toFixed(1) + 's', withAudio, silent);
