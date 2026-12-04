// Submission screenshots (photo stage via ?flat) and a 3:2 cover image.
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:5173/kiroween-ghost-impresario/';
const OUT = new URL('../../docs/submission/', import.meta.url).pathname;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto(BASE + '?flat&demo=plantpal');
await p.waitForTimeout(1500);
await p.screenshot({ path: OUT + 'shot-1-lobby.png' });
const times = [12000, 30000, 30000];
const names = ['shot-2-interview.png', 'shot-3-angry.png', 'shot-4-late.png'];
for (let i = 0; i < times.length; i++) { await p.waitForTimeout(times[i]); await p.screenshot({ path: OUT + names[i] }); }
await p.waitForSelector('#result:not([hidden])', { timeout: 120000 }).catch(() => {});
await p.waitForTimeout(1500);
await p.screenshot({ path: OUT + 'shot-5-result.png' });
// Cover: theatre photo + approving ghost + title.
const c = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await c.goto(BASE);
await c.setContent(`<html><body style="margin:0;width:1500px;height:1000px;background:#000 url('${BASE}assets/images/stage.png') center/cover;font-family:Georgia,serif;overflow:hidden">
<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 62% 45%,rgba(0,0,0,0) 0%,rgba(0,0,0,.75) 75%)"></div>
<img src="${BASE}assets/images/ghost-waiting.png" style="position:absolute;right:40px;bottom:-30px;height:960px;mix-blend-mode:screen">
<div style="position:absolute;left:80px;top:300px;color:#f3ead7;max-width:720px">
<div style="font-size:84px;letter-spacing:4px;line-height:1.05;text-shadow:0 0 30px rgba(140,200,255,.45)">THE GHOST<br>IMPRESARIO</div>
<div style="font-size:34px;margin-top:28px;color:#d9c48a">Tell him your idea.<br>Take the plan to Kiro.</div>
<div style="font-size:24px;margin-top:40px;color:#bbb;letter-spacing:3px">KIROWEEN 2026 · COSTUME CONTEST</div></div></body></html>`);
await c.waitForTimeout(1500);
await c.screenshot({ path: OUT + 'cover.png' });
await b.close();
