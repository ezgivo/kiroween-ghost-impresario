// Voice-over fallback: macOS `say -v Daniel` (Wiro and each::labs TTS were blocked by expired auth).
// Writes vo-01.mp3.. and vo.json {n,text,file,duration,at} into assets-src/video/trailer.
// `at` = script time (seconds, 0:00 = start of cold open). Interview lines are re-anchored by mux.sh to recorded events.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets-src/video/trailer');
const FF = '/usr/local/bin/ffmpeg', FP = '/usr/local/bin/ffprobe';
// [text, offset seconds, anchor]. 'abs' = output (trailer) time; otherwise an event from timings.json (prefix match).
const LINES = [
  ['Every software project starts the same way.', 5, 'abs'],
  ['An idea, and no plan.', 9, 'abs'],
  ['Meet the Ghost Impresario.', 15, 'abs'],
  ['A grumpy theatre ghost who will not stage your project until you can explain it.', 18, 'abs'],
  ['Step inside.', 0.3, 'stage_open'],
  ['The curtain opens.', 1.6, 'stage_open'],
  ['He has questions.', 2.6, 'stage_open'],
  ['Answer vaguely, and he is disappointed.', 0.5, 'reaction_1'],
  ['Dodge, and he loses his temper.', 0.5, 'reaction_2'],
  ['Be clear, and you earn one reluctant "Hmm."', 0.5, 'reaction_3'],
  ['Forget a case, and he will find it.', 0.5, 'reaction_5'],
  ['When every gap is closed, he approves the script.', 0.3, 'confirm_done'],
  ['His crew gets to work.', 4.2, 'confirm_done'],
  ['Requirements, design, tasks, tests.', 1, 'result_screen'],
  ['One click, and Kiro writes the whole package into your real project.', 0.3, 'click_copy'],
  ['Run it live, and Kiro itself leads the interview.', 4.8, 'click_copy'],
  ['The ghost only reacts.', 8.6, 'click_copy'],
];
const list = [];
LINES.forEach(([text, at, anchor], i) => {
  const n = String(i + 1).padStart(2, '0');
  const aiff = path.join(out, `vo-${n}.aiff`), mp3 = path.join(out, `vo-${n}.mp3`);
  execFileSync('say', ['-v', 'Daniel', '-r', '150', '-o', aiff, text]);
  // Lower and warmer: -2 semitones (asetrate + atempo), low-pass, light compression.
  execFileSync(FF, ['-y', '-loglevel', 'error', '-i', aiff, '-af', 'aresample=44100,asetrate=44100*0.9,aresample=44100,lowpass=f=5000,bass=g=4,acompressor', '-c:a', 'libmp3lame', '-q:a', '3', mp3]);
  fs.unlinkSync(aiff);
  const duration = +execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]).toString().trim();
  list.push({ n: i + 1, text, file: `vo-${n}.mp3`, duration, at, anchor, engine: 'macos-say-daniel' });
});
fs.writeFileSync(path.join(out, 'vo.json'), JSON.stringify(list, null, 2));
console.log(list.map((l) => `${l.file} ${l.duration.toFixed(1)}s ${l.text}`).join('\n'));
