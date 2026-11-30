/**
 * Canvas 引擎：画夜、画人、画光。
 * 只读 S（store）里的状态，不写业务逻辑。
 * 关键点：暗场必须画在离屏 canvas 上用 destination-out 打洞，再整体贴回，
 * 否则会把已经画好的场景一起挖穿。
 */
import { S } from './store.js';
import { IMG } from './assets.js';
import { ITEMS } from './story.js';

let cv = null, ctx = null, mask = null, mctx = null;
let W = 0, H = 0, dpr = 1;
let bgCv = null;                 // 背景缓存（与画布同像素尺寸，只重建一次）
const V = { lx: 0.46, ly: 0.62, flick: 0, warm: 0 };
let sparks = [];
const labels = [];

export function mount(canvas) {
  cv = canvas;
  ctx = cv.getContext('2d', { alpha: false });
  mask = document.createElement('canvas');
  mctx = mask.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
}

export function resize() {
  if (!cv) return;
  const r = cv.getBoundingClientRect();
  dpr = Math.min(1.5, window.devicePixelRatio || 1);
  W = Math.max(1, Math.round(r.width));
  H = Math.max(1, Math.round(r.height));
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  mask.width = cv.width;
  mask.height = cv.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  soft = null;
  bgCv = null;
}

/* ---------- 工具 ---------- */
// 背景只做一次 cover 缩放，缓存成位图；之后每帧只 blit，省掉大图反复重采样
function bgCanvas() {
  const img = IMG.bg;
  if (!img || !img.width) return null;
  if (bgCv && bgCv.__w === cv.width && bgCv.__h === cv.height) return bgCv;
  const s = Math.max(cv.width / img.width, cv.height / img.height);
  const dw = Math.round(img.width * s), dh = Math.round(img.height * s);
  const c = document.createElement('canvas');
  c.width = cv.width; c.height = cv.height;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, Math.round((c.width - dw) / 2), Math.round((c.height - dh) / 2), dw, dh);
  c.__w = cv.width; c.__h = cv.height;
  bgCv = c;
  return c;
}

// 人物名牌：竖排两字，带一点描黑，暗处也读得出
function drawName(cx, topY, text, alpha = 1) {
  const size = Math.min(H, W) * (H > W ? 0.028 : 0.020);
  const step = size * 1.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `500 ${size}px "STKaiti","KaiTi","Songti SC","Noto Serif SC",serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...text].forEach((ch, i) => {
    const y = topY + i * step;
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillText(ch, cx + size * 0.045, y + size * 0.045);
    ctx.fillStyle = 'rgba(236,223,199,0.92)';
    ctx.fillText(ch, cx, y);
  });
  ctx.restore();
}

function cover(img, alpha = 1, mode = 'source-over') {
  if (!img) return;
  const s = Math.max(W / img.width, H / img.height);
  const dw = img.width * s, dh = img.height * s;
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function itemBox(it) {
  const img = IMG[it.asset];
  const w = W * it.w * (H > W ? 1.68 : 1);
  const h = img ? w * (img.height / img.width) : w * 3.4;
  const cx = it.pos[0] * W;
  const y = it.pos[1] * H;
  return it.anchor === 'base'
    ? { x: cx - w / 2, y: y - h, w, h, cx, cy: y - h * 0.45 }
    : { x: cx - w / 2, y: y - h / 2, w, h, cx, cy: y };
}

function drawItem(it, alpha = 1) {
  const img = IMG[it.asset];
  if (!img) return;
  const b = itemBox(it);
  // 影子
  ctx.save();
  ctx.globalAlpha = 0.35 * alpha;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(b.cx, b.y + b.h * 0.97, b.w * 0.52, Math.max(3, b.h * 0.075), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.globalAlpha = alpha;
  ctx.drawImage(img, b.x, b.y, b.w, b.h);
  ctx.globalAlpha = 1;
}

let soft = null;
function softCircle() {
  if (soft) return soft;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  soft = c;
  return c;
}

export function lightRadius() {
  const base = Math.min(W, H);
  const portrait = H > W;
  if (!S.lit) return base * 0.115;
  let r = base * (portrait ? 0.15 + 0.45 * S.candle : 0.10 + 0.36 * S.candle);
  if (S.wick > 0) r *= 1 + 0.30 * Math.min(1, S.wick / 3);
  return r;
}

/* ---------- 主渲染 ---------- */
export function render(dt) {
  if (!ctx) return;
  const t = performance.now() / 1000;
  V.flick = Math.sin(t * 9.3) * 0.5 + Math.sin(t * 17.7) * 0.3 + Math.sin(t * 3.1) * 0.2;
  V.lx += (S.light.x - V.lx) * Math.min(1, dt * 7);
  V.ly += (S.light.y - V.ly) * Math.min(1, dt * 7);

  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, W, H);

  // 1 背景（先缓存成一张与画布同尺寸的位图，避免每帧缩放 2000px 大图）
  const bgc = bgCanvas();
  ctx.globalAlpha = S.lit ? 1 : 0.9;
  if (bgc) ctx.drawImage(bgc, 0, 0, W, H);
  else cover(IMG.bg, S.lit ? 1 : 0.9);
  ctx.globalAlpha = 1;

  // 2 匾
  const plaque = itemBox(ITEMS.plaque);
  if (IMG.plaque) {
    ctx.globalAlpha = 0.9;
    ctx.drawImage(IMG.plaque, plaque.x, plaque.y, plaque.w, plaque.h);
    ctx.globalAlpha = 1;
  }

  // 3 杨震（案左，见客之前一直站着）
  if (IMG.yangzhen) {
    const portrait = H > W;
    const h = H * (portrait ? 0.43 : 0.74);
    const w = h * (IMG.yangzhen.width / IMG.yangzhen.height);
    const cx = W * (portrait ? 0.045 : 0.210);
    const base = H * (portrait ? 0.900 : 0.940);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, base, w * 0.46, h * 0.026, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(IMG.yangzhen, cx - w / 2, base - h, w, h);
    labels.push({ x: W * (portrait ? 0.145 : 0.295), y: H * (portrait ? 0.43 : 0.185), t: '杨震', a: 0.92 });
  }

  // 4 王密
  if (S.wm > 0.01 && IMG.wangmi) {
    const portrait = H > W;
    let h = H * (portrait ? 0.41 : 0.72);
    let w = h * (IMG.wangmi.width / IMG.wangmi.height);
    const maxW = W * (portrait ? 0.46 : 0.58);
    if (w > maxW) { w = maxW; h = w * (IMG.wangmi.height / IMG.wangmi.width); }
    const cx = W * (portrait ? 0.960 : 0.755);
    const base = H * (portrait ? 0.930 : 1.05);
    ctx.globalAlpha = S.wm;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, base, w * 0.46, h * 0.028, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(IMG.wangmi, cx - w / 2, base - h, w, h);
    labels.push({ x: W * (portrait ? 0.855 : 0.612), y: H * (portrait ? 0.500 : 0.352), t: '王密', a: 0.92 * S.wm });
    ctx.globalAlpha = 1;
  }

  // 4 案上的东西
  if (S.boxA) drawItem(ITEMS.box, Math.min(1, S.boxA));
  if (S.stripA) drawItem(ITEMS.strip, S.stripA);
  if (S.ingotA) drawItem(ITEMS.ingot, Math.min(1, S.ingotA));
  drawItem(ITEMS.slips, 1);

  // 封条上的字（贴在物件上，用 canvas 现画）
  if (S.stripA > 0) drawStrip(S.stripA);

  // 5 暖光（必须在暗场之前，才会被光圈裁住）
  if (S.lit) {
    const r = lightRadius();
    const g = ctx.createRadialGradient(V.lx * W, V.ly * H, 0, V.lx * W, V.ly * H, r * 1.15);
    g.addColorStop(0, 'rgba(255,196,124,0.20)');
    g.addColorStop(0.35, 'rgba(255,170,96,0.08)');
    g.addColorStop(0.7, 'rgba(255,150,80,0.02)');
    g.addColorStop(1, 'rgba(255,140,70,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(V.lx * W, V.ly * H, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  // 6 暗场
  const r = lightRadius();
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mctx.clearRect(0, 0, W, H);
  mctx.globalCompositeOperation = 'source-over';
  mctx.fillStyle = S.dark ? 'rgba(2,3,5,1)' : 'rgba(3,4,7,0.94)';
  mctx.fillRect(0, 0, W, H);
  mctx.globalCompositeOperation = 'destination-out';
  const mg = mctx.createRadialGradient(V.lx * W, V.ly * H, 0, V.lx * W, V.ly * H, r);
  mg.addColorStop(0, 'rgba(0,0,0,1)');
  mg.addColorStop(0.45, 'rgba(0,0,0,0.96)');
  mg.addColorStop(0.72, 'rgba(0,0,0,0.62)');
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = mg;
  if (r > 0.1) {
    mctx.beginPath();
    mctx.arc(V.lx * W, V.ly * H, r, 0, Math.PI * 2);
    mctx.fill();
  }
  mctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(mask, 0, 0, W, H);

  // 7 烛（画在暗场之后，才不会被自己吃掉）
  if (S.lit && !S.dark) drawCandle();

  // 8 名牌（在暗场之上，任何亮度都读得清）
  for (const l of labels) drawName(l.x, l.y, l.t, l.a);
  labels.length = 0;

  // 9 火星
  drawSparks(dt);
}

function drawStrip(a) {
  if (a <= 0) return;
  const it = ITEMS.strip;
  const b = itemBox(it);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(b.cx, b.y + b.h + 4);
  ctx.rotate(-0.10);
  const w = b.w, h = b.h;
  ctx.fillStyle = '#d8c69a';
  ctx.fillRect(-w / 2, -h, w, h);
  // 边与折痕
  ctx.strokeStyle = 'rgba(110,84,48,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-w / 2, -h, w, h);
  ctx.strokeStyle = 'rgba(110,84,48,0.22)';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 3, -h + 3);
  ctx.lineTo(w / 2 - 3, -h + 3);
  ctx.stroke();

  ctx.fillStyle = 'rgba(34,26,16,0.9)';
  const fs = Math.max(8, Math.floor(w * 0.56));
  ctx.font = `${fs}px "KaiTi","STKaiti","KaiTi SC",serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const chars = '昌邑庫銀';
  const gap = h / (chars.length + 0.9);
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], 0, -h + gap * (0.45 + i));
  }
  ctx.restore();
}

/* 量出精灵图真正不透明的范围（归一化 0—1）。
   新台灯素材是整幅 1280x720 带大透明边，不能按整图比例缩放，
   否则灯体被缩得很小、火苗却按光点画，就飘在灯的上方。 */
function spriteBox(img) {
  if (img.__box) return img.__box;
  const fallback = { l: 0, t: 0, r: 1, b: 1 };
  try {
    const s = Math.min(1, 256 / Math.max(img.width, img.height));
    const cw = Math.max(1, Math.round(img.width * s));
    const chh = Math.max(1, Math.round(img.height * s));
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = chh;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, cw, chh);
    const d = c.getImageData(0, 0, cw, chh).data;
    let l = cw, r = -1, t = chh, b = -1;
    for (let y = 0; y < chh; y++) {
      for (let x = 0; x < cw; x++) {
        if (d[(y * cw + x) * 4 + 3] > 60) {
          if (x < l) l = x; if (x > r) r = x;
          if (y < t) t = y; if (y > b) b = y;
        }
      }
    }
    if (r < 0) img.__box = fallback;
    else img.__box = { l: l / cw, t: t / chh, r: (r + 1) / cw, b: (b + 1) / chh };
  } catch (e) {
    img.__box = fallback;
  }
  return img.__box;
}

function drawCandle() {
  const img = IMG.candle;
  if (!img) return;
  const min = Math.min(H, W);
  const box = spriteBox(img);
  const bh = Math.max(0.02, box.b - box.t);

  // 灯体净高（按不透明内容算，与透明边无关）
  const lampH = min * (H > W ? 0.135 : 0.115);
  const kp = lampH / (bh * img.height);    // 素材 1 像素 → 画布像素
  // 莲灯跟着指尖走：花心略低于光标，火苗正对光圈圆心
  const fx = V.lx * W;
  const mouthY = V.ly * H - lampH * 0.42;   // 不透明内容的上沿
  const cxN = (box.l + box.r) / 2;
  const dx = fx - cxN * img.width * kp;
  const dy = mouthY - box.t * img.height * kp;

  // 灯体：正面叠加，保住花瓣的金色，不再叠成一片白
  ctx.globalAlpha = 0.95;
  ctx.drawImage(img, dx, dy, img.width * kp, img.height * kp);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // 火苗：根部插进花心那道白尖，不留缝
  const sc = 1 + V.flick * 0.10;
  const fh = min * 0.040 * sc;
  const fw = fh * 0.40;
  const fb = mouthY + lampH * 0.32;         // 火苗根部（花心白尖的位置）
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(fx, fb - fh, fx, fb + fh * 0.2);
  g.addColorStop(0, 'rgba(255,244,208,0.78)');
  g.addColorStop(0.45, 'rgba(255,192,92,0.70)');
  g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(fx, fb - fh);
  ctx.bezierCurveTo(fx + fw, fb - fh * 0.35, fx + fw * 0.7, fb + fh * 0.15, fx, fb + fh * 0.22);
  ctx.bezierCurveTo(fx - fw * 0.7, fb + fh * 0.15, fx - fw, fb - fh * 0.35, fx, fb - fh);
  ctx.fill();

  // 白芯（收小收淡）
  const coreY = fb - fh * 0.32;
  const c = ctx.createRadialGradient(fx, coreY, 0, fx, coreY, fw * 0.44);
  c.addColorStop(0, 'rgba(255,255,244,0.52)');
  c.addColorStop(1, 'rgba(255,255,244,0)');
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(fx, coreY, fw * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // 大光晕（原来 0.20 叠加会过曝，收到一半）
  const hr = min * 0.19;
  const halo = ctx.createRadialGradient(fx, coreY, 0, fx, coreY, hr);
  halo.addColorStop(0, 'rgba(255,178,104,0.10)');
  halo.addColorStop(0.55, 'rgba(255,166,96,0.04)');
  halo.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(fx, coreY, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // 产火星（从火苗根部飘出）
  if (Math.random() < 0.35 && sparks.length < 16) {
    sparks.push({
      x: fx + (Math.random() - 0.5) * fw * 0.5,
      y: fb - fh * 0.55,
      vx: (Math.random() - 0.5) * 8,
      vy: -14 - Math.random() * 18,
      life: 1
    });
  }
}

function drawSparks(dt) {
  if (!sparks.length) return;
  const c = softCircle();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt * 0.55;
    if (p.life <= 0) { sparks.splice(i, 1); continue; }
    const s = 3.2 * p.life;
    ctx.globalAlpha = Math.max(0, p.life) * 0.55;
    ctx.drawImage(c, p.x - s, p.y - s, s * 2, s * 2);
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* 光附近有没有可点的东西 → 决定标签亮不亮 */
export function tagPoint(id) {
  const it = ITEMS[id];
  const b = itemBox(it);
  const side = it.labelSide || 'right';
  return {
    x: side === 'right' ? (b.x + b.w) / W + 0.006 : b.x / W - 0.004,
    y: (b.y + b.h * 0.10) / H,
    side
  };
}

export function hitTest(px, py) {
  const r = lightRadius() * 0.85;
  let best = '', bd = 1e9;
  for (const id in ITEMS) {
    if (id === 'candle') continue;
    if (id === 'ingot' && !S.ingotA) continue;
    if (id === 'strip' && !S.stripA) continue;
    if (id === 'slips' && !S.boxA) continue;
    if (id === 'box' && !S.boxA) continue;
    const b = itemBox(ITEMS[id]);
    const d = Math.hypot(b.cx - px, b.cy - py);
    if (d < Math.max(r, b.w * 0.55) && d < bd) { bd = d; best = id; }
  }
  return best;
}

export const stageSize = () => ({ W, H });
