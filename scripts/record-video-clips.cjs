// Usage: serve the static build (npm run build:static) under /sea-chart/ on port 8090 (or set CLIP_BASE), then
//   node scripts/record-video-clips.cjs <output-dir> [clip-name]
// Records the app scenes for the video: Chinese interface, 1920x1080, visible cursor.
// Frames come from the Chrome screencast (sharp JPEGs); ffmpeg turns them into constant-rate MP4s.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE = process.env.CLIP_BASE || 'http://localhost:8090/sea-chart/';
const OUT = process.argv[2];
const only = process.argv[3];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const CURSOR = `
  (() => {
    if (document.getElementById('fake-cursor')) return;
    const c = document.createElement('div'); c.id = 'fake-cursor';
    c.innerHTML = '<svg width="28" height="28" viewBox="0 0 28 28"><path d="M4 2 L4 22 L9.5 17 L13 25 L16.5 23.5 L13 15.5 L20.5 15.5 Z" fill="#1d2a3a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '0px', top: '0px', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(-4px,-2px)', transition: 'transform 0.08s' });
    document.documentElement.appendChild(c);
    addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => { c.style.transform = 'translate(-4px,-2px) scale(0.82)'; }, true);
    addEventListener('mouseup', () => { c.style.transform = 'translate(-4px,-2px)'; }, true);
  })();`;

let mouse = { x: 640, y: 360 };
async function glide(page, x, y, ms = 700) {
  const steps = Math.max(8, Math.round(ms / 16));
  const from = { ...mouse };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await wait(ms / steps);
  }
  mouse = { x, y };
}
async function to(page, locator, ms) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  await wait(250);
  const b = await locator.boundingBox();
  if (!b) throw new Error('not visible: ' + locator);
  await glide(page, b.x + b.width / 2, b.y + b.height / 2, ms);
}
async function click(page, locator, ms) { await to(page, locator, ms); await wait(150); await page.mouse.down(); await wait(90); await page.mouse.up(); }
async function scroll(page, dy, ms = 1200) {
  const steps = Math.round(ms / 30);
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await wait(30); }
}

async function record(browser, name, setup, act) {
  if (only && only !== name) return;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  await ctx.addInitScript(() => { try { localStorage.setItem('haitu-lang', 'zh'); } catch {} });
  const page = await ctx.newPage();
  await page.goto(BASE); await page.waitForTimeout(1200);
  await page.evaluate(CURSOR);
  mouse = { x: 800, y: 470 }; await page.mouse.move(mouse.x, mouse.y);
  if (setup) await setup(page);
  await page.evaluate(CURSOR);
  await wait(300);

  const dir = path.join(OUT, 'frames-' + name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const file = path.join(dir, String(frames.length).padStart(5, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  await wait(400);
  // Nudge the mouse so the first frame is captured even on a still page.
  await page.mouse.move(mouse.x + 1, mouse.y); await page.mouse.move(mouse.x, mouse.y);
  const t0 = Date.now() / 1000;
  await act(page);
  const t1 = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  await ctx.close();

  // Concat list with real frame durations; last frame held to the end of the take.
  let list = '';
  for (let i = 0; i < frames.length; i++) {
    const end = i + 1 < frames.length ? frames[i + 1].t : Math.max(frames[i].t + 0.04, t1);
    list += `file '${frames[i].file}'\nduration ${Math.max(0.001, end - frames[i].t).toFixed(3)}\n`;
  }
  list += `file '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync(path.join(dir, 'list.txt'), list);
  const mp4 = path.join(OUT, name + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', 'fps=30,scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-movflags', '+faststart', mp4]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(name, frames.length, 'frames', (t1 - t0).toFixed(1) + 's ->', mp4);
}

const sample = (p) => p.getByRole('button', { name: '迪拜 · 蓝牙音箱' });
const chartBtn = (p) => p.getByRole('button', { name: '绘制本单海图' });
async function charted(p) { await sample(p).click(); await chartBtn(p).click(); await p.waitForTimeout(1200); }
const reef = (p, name) => p.locator('g.reefbtn', { hasText: name }).first();

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();

  // Scene 4: choose the sample, chart it, walk along the route.
  await record(browser, 'A-chart-the-deal', null, async (p) => {
    await wait(800);
    await click(p, sample(p), 900); await wait(1500);
    await to(p, p.locator('textarea'), 700); await wait(500);
    await scroll(p, 260, 1400); await wait(700); await scroll(p, -260, 900); await wait(400);
    await click(p, chartBtn(p), 900); await wait(2200);
    const stops = p.locator('svg text', { hasText: '询盘' }).first();
    await to(p, stops, 900); await wait(500);
    await to(p, p.locator('svg text', { hasText: '收款' }).first(), 2600); await wait(600);
    await to(p, p.locator('.seachart .hull'), 1100); await wait(1800);
    for (const n of ['假买家', '无单放货', '涉案资金冻卡', '收货后拒付尾款']) { await to(p, reef(p, n), 800); await wait(900); }
    await wait(1200);
  });

  // Scene 5: open the hazard, read the highlights, then the precedents.
  await record(browser, 'B-the-proof', charted, async (p) => {
    await wait(700);
    await click(p, reef(p, '无单放货'), 1000); await wait(1800);
    const marks = p.locator('mark');
    const n = await marks.count();
    for (let i = 0; i < Math.min(n, 4); i++) { await to(p, marks.nth(i), 700); await wait(700); }
    await to(p, p.getByText('别人的经历').first(), 1100); await wait(800);
    await scroll(p, 420, 1600); await wait(1200);
    await to(p, p.getByText('在知乎阅读').first(), 900); await wait(1500);
    const excerpt = p.getByText('帖子摘录').first();
    await click(p, excerpt, 800); await wait(2500);
    await scroll(p, 300, 1400); await wait(2000);
  });

  // Scene 6: what to send, then the drafted reply.
  await record(browser, 'C-what-to-send', async (p) => { await charted(p); await p.evaluate(() => window.scrollTo(0, 380)); await p.waitForTimeout(300); }, async (p) => {
    await wait(600);
    await click(p, p.getByRole('tab', { name: '怎么回复' }), 900); await wait(1600);
    await scroll(p, 260, 1200); await wait(900);
    await click(p, p.getByRole('button', { name: '起草回复' }), 1000); await wait(1800);
    await scroll(p, 520, 2200); await wait(3500);
  });

  // Scene 7: rehearse.
  await record(browser, 'D-rehearse', async (p) => { await charted(p); await p.evaluate(() => window.scrollTo(0, 380)); await p.waitForTimeout(300); }, async (p) => {
    await wait(600);
    await click(p, p.getByRole('tab', { name: '谈判演练' }), 900); await wait(1000);
    const box = p.locator('input[placeholder="你要发给客户的话"]');
    await click(p, box, 800);
    await p.keyboard.type('尾款需要在装船前付清。', { delay: 140 }); await wait(500);
    await click(p, p.getByRole('button', { name: '发送' }), 700); await wait(1500);
    await scroll(p, 380, 1800); await wait(3500);
  });

  // The voyage: sail as written into the reef, then with the countermeasures into port.
  await record(browser, 'G-voyage', async (p) => { await charted(p); await p.waitForTimeout(3500); }, async (p) => {
    await wait(600);
    await click(p, p.getByRole('button', { name: /按现有条款出航/ }), 900); await wait(5200);
    await to(p, p.locator('.voyage-status'), 800); await wait(1800);
    await click(p, p.getByRole('button', { name: '回到当前' }), 800); await wait(700);
    await click(p, p.getByRole('button', { name: /按应对条款出航/ }), 900); await wait(6500);
    await to(p, p.locator('.voyage-status'), 800); await wait(2200);
  });

  // The landing page with its animated chart.
  await record(browser, 'H-landing', null, async (p) => {
    await wait(5000); await to(p, p.getByRole('button', { name: /用一单迪拜询盘试试/ }), 1500); await wait(2500);
  });

  // The guided tour from the landing page, end to end (about 40 seconds): a ready-made walkthrough.
  await record(browser, 'I-guided-tour', null, async (p) => {
    await wait(1500);
    await click(p, p.locator('.tourbtn'), 1200);
    await p.locator('.tourbar', { hasText: '这就是海图' }).waitFor({ timeout: 90000 });
    await wait(3500);
  });

  // A pasted-style deal read in the browser: the Turkey SWIFT-copy sample, sailed into the loss.
  await record(browser, 'J-swift-copy', null, async (p) => {
    await wait(800);
    await click(p, p.getByRole('button', { name: '土耳其 · 水单放单' }), 900); await wait(1500);
    await to(p, p.locator('textarea'), 700); await wait(1200);
    await click(p, chartBtn(p), 900); await wait(3500);
    await click(p, p.getByRole('button', { name: /按现有条款出航/ }), 900); await wait(5000);
    await to(p, p.locator('.voyage-status'), 800); await wait(2500);
  });

  // Scene 8 background: the backtest page.
  await record(browser, 'E-backtest', async (p) => { await p.getByRole('link', { name: '回测' }).click(); await p.waitForTimeout(1200); }, async (p) => {
    await wait(3200); await scroll(p, 500, 3500); await wait(1500); await scroll(p, 400, 3000); await wait(1500);
  });

  // Scene 2 or 3 insert: the case base.
  await record(browser, 'F-case-base', async (p) => { await p.getByRole('link', { name: '案例库' }).click(); await p.waitForTimeout(1200); }, async (p) => {
    await wait(1500);
    await click(p, p.locator('.cb-reef').nth(1), 900); await wait(1800);
    await scroll(p, 700, 4000); await wait(1500);
  });

  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
