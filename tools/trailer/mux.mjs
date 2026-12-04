// Builds trailer.mp4 (with voice-over + drone) and trailer-silent.mp4 (captions only).
// Inputs (assets-src/video/trailer): recording.mp4, timings.json, vo.json, vo-NN.mp3.
// Captions, title and end card are PNGs rendered with Playwright (this ffmpeg build has no drawtext/libass).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets-src/video/trailer');
const FF = '/usr/local/bin/ffmpeg';
const T = JSON.parse(fs.readFileSync(path.join(out, 'timings.json')));
const VO = JSON.parse(fs.readFileSync(path.join(out, 'vo.json')));
const ev = (name) => { const k = Object.keys(T).find((k) => k === name || k.startsWith(name + '_')); if (k === undefined) throw new Error('no event ' + name); return T[k]; };

const COLD = 14, END = 8;
const L = T.lobby, enterT = ev('click_enter'), startI = ev('interview_start'), conf = ev('confirm_done'), res = ev('result_screen'), copy = ev('click_copy'), endT = T.end;
// Recording segments: [from, to, speed]. Typing is sped up so the whole trailer fits under 3 minutes.
const SEG = [[L, startI, 1], [startI, conf, 1.7], [conf, res + 3, 1], [res + 3, copy - 1.5, 2.5], [copy - 1.5, endT, 1]];
const starts = []; let acc = COLD;
for (const [a, b, s] of SEG) { starts.push(acc); acc += (b - a) / s; }
const total = acc + END;
function outTime(rec) { // recording time -> trailer time
  for (let i = 0; i < SEG.length; i++) { const [a, b, s] = SEG[i]; if (rec <= b) return starts[i] + Math.max(0, rec - a) / s; }
  return acc;
}
const cues = VO.map((v) => ({ ...v, t: v.anchor === 'abs' ? v.at : outTime(ev(v.anchor)) + v.at }));
// Never let two clips overlap: push a clip back until the previous one has ended.
for (let i = 1; i < cues.length; i++) cues[i].t = Math.max(cues[i].t, cues[i - 1].t + cues[i - 1].duration + 0.3);
if (cues.at(-1).t + cues.at(-1).duration > acc + 1) console.warn('last clip runs into end card');

// --- PNG overlays
const html = (body) => `<body style="margin:0;width:1440px;height:810px;background:transparent;font-family:Georgia,serif">${body}</body>`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await browser.newPage({ viewport: { width: 1440, height: 810 } });
async function png(name, body, bg) {
  await pg.setContent(html(body));
  if (bg) await pg.evaluate((c) => (document.body.style.background = c), bg);
  const f = path.join(out, name);
  await pg.screenshot({ path: f, omitBackground: !bg });
  return f;
}
const caps = [];
for (const c of cues) caps.push(await png(`cap-${String(c.n).padStart(2, '0')}.png`, `<div style="position:absolute;left:0;right:0;bottom:34px;text-align:center"><span style="display:inline-block;max-width:1100px;padding:10px 26px;background:rgba(0,0,0,.62);color:#f3ece0;font-size:34px;line-height:1.3;border-radius:10px">${c.text.replace(/</g, '&lt;')}</span></div>`));
const endPng = await png('endcard.png', `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f3ece0"><div style="font-size:84px;letter-spacing:6px">THE GHOST IMPRESARIO</div><div style="margin-top:28px;font-size:30px;color:#b3ad9f">Tell him your idea. Take the plan to Kiro.</div><div style="margin-top:60px;font-size:34px;letter-spacing:4px">Kiroween 2026</div></div>`, '#0b0813');
await browser.close();

// --- ffmpeg graph
const inputs = ['-f', 'lavfi', '-t', String(COLD), '-i', 'color=c=0x2a1d0c:s=1440x810:r=30', '-i', path.join(out, 'recording.mp4'), '-loop', '1', '-t', String(END), '-i', endPng];
caps.forEach((f) => inputs.push('-loop', '1', '-framerate', '30', '-i', f));
const vo0 = 3 + caps.length;
cues.forEach((c) => inputs.push('-i', path.join(out, c.file)));
const nSeg = SEG.length;
let g = `[0:v]vignette=angle=PI/3:mode=backward,eq=brightness='-0.95+0.95*gt(t,9)*(0.55+0.45*abs(sin(t*29))*abs(sin(t*7)))':eval=frame,fade=t=in:st=9:d=0.2,format=yuv420p,setsar=1[cold];`;
g += `[1:v]fps=30,format=yuv420p,setsar=1,split=${nSeg}${SEG.map((_, i) => `[r${i}]`).join('')};`;
SEG.forEach(([a, b, s], i) => { g += `[r${i}]trim=${a}:${b},setpts=(PTS-STARTPTS)/${s}[s${i}];`; });
g += `[2:v]format=yuv420p,setsar=1,fade=t=in:st=0:d=1.5,fade=t=out:st=${END - 1.5}:d=1.5[end];`;
g += `[cold]${SEG.map((_, i) => `[s${i}]`).join('')}[end]concat=n=${nSeg + 2}:v=1:a=0[base];`;
let last = 'base';
cues.forEach((c, i) => {
  g += `[${last}][${3 + i}:v]overlay=0:0:enable='between(t,${c.t.toFixed(2)},${(c.t + c.duration + 0.4).toFixed(2)})':eof_action=repeat[v${i}];`; last = `v${i}`;
});
const vmap = `[${last}]`;
// Audio: wind (first 14 s) + low drone, plus the voice-over clips.
const A = `anoisesrc=d=${total}:c=brown:a=0.5,bandpass=f=500:w=300,tremolo=f=0.18:d=0.7,volume='0.5*lt(t,${COLD})+0.08':eval=frame[wind];` +
  `sine=f=55:d=${total}[d1];sine=f=82.5:d=${total}[d2];[d1][d2]amix=inputs=2:normalize=0,volume=0.035,lowpass=f=200[drone];[wind]volume=0.5[w];[w][drone]amix=inputs=2:normalize=0[bed];`;
let ag = A;
cues.forEach((c, i) => { ag += `[${vo0 + i}:a]adelay=${Math.round(c.t * 1000)}|${Math.round(c.t * 1000)},volume=1.6[a${i}];`; });
ag += `[bed]${cues.map((_, i) => `[a${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=longest,afade=t=out:st=${total - 2}:d=2,atrim=0:${total}[aout]`;
const enc = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30'];
const withAudio = path.join(out, 'trailer.mp4'), silent = path.join(out, 'trailer-silent.mp4');
fs.writeFileSync(path.join(out, 'mux-plan.json'), JSON.stringify({ total, segments: SEG, starts, cues: cues.map((c) => ({ n: c.n, t: +c.t.toFixed(2), d: c.duration, text: c.text })) }, null, 2));
// Gap: the filter graph cannot be shared between the two outputs with different audio, so build the video once and mux twice.
const vidOnly = path.join(out, 'trailer-video-only.mp4');
execFileSync(FF, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', g.replace(/;$/, ''), '-map', vmap, ...enc, '-t', String(total), vidOnly], { stdio: 'inherit' });
execFileSync(FF, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', ag, '-map', '[aout]', '-vn', '-c:a', 'aac', '-b:a', '160k', path.join(out, 'trailer-audio.m4a')], { stdio: 'inherit' });
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', vidOnly, '-i', path.join(out, 'trailer-audio.m4a'), '-c', 'copy', '-shortest', '-movflags', '+faststart', withAudio]);
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', vidOnly, '-c', 'copy', '-an', '-movflags', '+faststart', silent]);
for (const f of fs.readdirSync(out)) if (/^cap-\d+\.png$/.test(f) || f === 'trailer-video-only.mp4' || f === 'trailer-audio.m4a') fs.unlinkSync(path.join(out, f));
console.log('done', total.toFixed(1) + 's', withAudio, silent);
