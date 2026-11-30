/**
 * 音效：全部用 WebAudio 现场合成，不加载任何音频文件（原创、零素材）。
 * 浏览器要求先有用户手势才能出声：没解锁之前一律静默。
 * 结构：主增益 → 各音色（正弦/三角 + 噪声滤波）→ destination
 */
let ctx = null;
let master = null;
let unlocked = false;
let ambientNode = null;

function unlock() {
  unlocked = true;
  try {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) {
        ctx = new C();
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  } catch (e) { /* ignore */ }
}

if (typeof window !== 'undefined') {
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, unlock, { once: true, passive: true }));
}

/* 单音：频率、时长、波形、增益、滑音 */
function tone({ f = 440, d = 0.12, type = 'sine', g = 0.06, to = 0, delay = 0 }) {
  if (!unlocked || !ctx) return;
  try {
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const gn = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
    gn.gain.setValueAtTime(0, t0);
    gn.gain.linearRampToValueAtTime(g, t0 + Math.min(0.02, d * 0.3));
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(gn).connect(master);
    o.start(t0);
    o.stop(t0 + d + 0.02);
  } catch (e) { /* ignore */ }
}

/* 噪声：纸张、木头、金属摩擦都靠它 */
let noiseBuf = null;
function noiseBuffer() {
  if (noiseBuf) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.6);
  const b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
  noiseBuf = b;
  return b;
}

function noise({ d = 0.2, type = 'lowpass', f = 1200, q = 0.8, g = 0.05, delay = 0, sweepTo = 0 }) {
  if (!unlocked || !ctx) return;
  try {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(f, t0);
    if (sweepTo) filt.frequency.exponentialRampToValueAtTime(sweepTo, t0 + d);
    filt.Q.value = q;
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(0, t0);
    gn.gain.linearRampToValueAtTime(g, t0 + Math.min(0.05, d * 0.25));
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(filt).connect(gn).connect(master);
    src.start(t0);
    src.stop(t0 + d + 0.02);
  } catch (e) { /* ignore */ }
}

export const sfx = {
  /* 每一次落手：干脆的“咔”一下，只有噪声瞬态，不带音调 */
  click() {
    noise({ d: 0.016, type: 'bandpass', f: 2400, q: 1.4, g: 0.022 });
    noise({ d: 0.030, type: 'lowpass', f: 700, q: 0.7, g: 0.007 });
  },
  /* 推进一句台词：木案上一叩 + 纸边一响 */
  advance() {
    noise({ d: 0.075, type: 'lowpass', f: 430, q: 0.9, g: 0.034 });
    noise({ d: 0.16, type: 'highpass', f: 2200, g: 0.020, sweepTo: 900 });
  },
  /* 点击 / 推进 */
  tap() { tone({ f: 520, d: 0.06, type: 'triangle', g: 0.035, to: 400 }); },
  /* 翻纸：看物件卡 */
  page() { noise({ d: 0.22, type: 'highpass', f: 1800, g: 0.05, sweepTo: 4200 }); tone({ f: 260, d: 0.09, g: 0.02, to: 180 }); },
  /* 记入一条手记 */
  note() { tone({ f: 880, d: 0.1, g: 0.028 }); tone({ f: 1174, d: 0.14, g: 0.02, delay: 0.07 }); },
  /* 数金：金属脆响 */
  coin(n = 1) {
    tone({ f: 1240 + n * 40, d: 0.16, type: 'triangle', g: 0.04, to: 1720 });
    tone({ f: 2100 + n * 30, d: 0.1, g: 0.016, delay: 0.05 });
    noise({ d: 0.08, type: 'bandpass', f: 3200, q: 1.6, g: 0.012 });
  },
  /* 火石擦火：一记脆响 + 一蓬火 */
  strike() {
    noise({ d: 0.07, type: 'bandpass', f: 2600, q: 1.2, g: 0.07 });
    noise({ d: 0.5, type: 'lowpass', f: 900, g: 0.03, delay: 0.1, sweepTo: 320 });
    tone({ f: 180, d: 0.08, type: 'square', g: 0.03 });
  },
  /* 灯芯爆一下 */
  wick() {
    noise({ d: 0.18, type: 'bandpass', f: 1800, q: 0.9, g: 0.03 });
    tone({ f: 430, d: 0.28, type: 'sawtooth', g: 0.014, to: 250 });
  },
  /* 木匣开合 */
  wood() {
    noise({ d: 0.26, type: 'lowpass', f: 520, q: 1.2, g: 0.045, sweepTo: 260 });
    tone({ f: 140, d: 0.2, type: 'sine', g: 0.03, to: 90 });
  },
  /* 掀布 / 撑手 */
  cloth() { noise({ d: 0.32, type: 'bandpass', f: 900, q: 0.6, g: 0.03, sweepTo: 300 }); },
  /* 选中一个判断：一记闷响落定，不是“叮” */
  choice() {
    noise({ d: 0.30, type: 'lowpass', f: 300, q: 0.8, g: 0.05, sweepTo: 110 });
    noise({ d: 0.10, type: 'bandpass', f: 900, q: 1.4, g: 0.026 });
    tone({ f: 96, d: 0.45, type: 'sine', g: 0.012 });
  },
  /* 每一句台词：极轻的一记木鱼，别吵 */
  line() { tone({ f: 340, d: 0.05, type: 'triangle', g: 0.012 }); },
  /* 结局：红 / 玉 / 灰 三种色彩 */
  end(tone_) {
    const base = tone_ === 'red' ? 150 : tone_ === 'jade' ? 620 : 300;
    tone({ f: base, d: 1.6, type: 'sine', g: 0.035 });
    tone({ f: base * 1.5, d: 1.9, g: 0.02, delay: 0.18 });
    tone({ f: base * 2.02, d: 1.4, g: 0.012, delay: 0.42 });
    noise({ d: 1.1, type: 'lowpass', f: 700, g: 0.012, delay: 0.05, sweepTo: 260 });
    if (tone_ === 'red') tone({ f: 220, d: 0.7, type: 'triangle', g: 0.02, delay: 0.5 });
  },
  /* 夜的环境：一层极低的风声，只在点亮后响 */
  ambient(on) {
    if (!unlocked || !ctx) return;
    try {
      if (on && !ambientNode) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer();
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 420;
        const gn = ctx.createGain();
        gn.gain.value = 0.014;
        // 慢一点的风：给增益挂一个很缓的 LFO
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.13;
        lfoGain.gain.value = 0.006;
        lfo.connect(lfoGain).connect(gn.gain);
        src.connect(lp).connect(gn).connect(master);
        src.start();
        lfo.start();
        ambientNode = { src, lfo, gn };
      } else if (!on && ambientNode) {
        const { src, lfo, gn } = ambientNode;
        gn.gain.value = 0;
        try { src.stop(); lfo.stop(); } catch (e) {}
        ambientNode = null;
      }
    } catch (e) { /* ignore */ }
  }
};

/* 全局落手音：捕获阶段拦，连 @pointerdown.stop 的按钮也照样响 */
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => {
    unlock();
    const el = e.target;
    // 对话框有自己的推进音，别再叠一层通用“咔”
    if (el && el.closest && el.closest('.dlg')) return;
    sfx.click();
  }, { capture: true, passive: true });
}
