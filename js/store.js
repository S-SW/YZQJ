/**
 * 状态与流程。整个游戏只有这里写“业务”。
 * 引擎（canvas）只读 S 来画画，组件只调用这里导出的动作。
 */
import { reactive } from '../vendor/vue.esm-browser.prod.js';
import { ITEMS, D, ENDINGS, MOOD_TEXT, CARD_HEADS } from './story.js';
import { sfx } from './audio.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

export const S = reactive({
  phase: 'boot',            // boot|title|dark|greet|gift|night|end
  ready: false,
  progress: 0,

  // 光
  light: { x: 0.46, y: 0.62 },
  hover: '',
  lit: false,
  candle: 1,
  wick: 0,                  // 拨灯芯剩余时间(秒)

  // 场景元素
  wm: 0,                    // 王密不透明度
  lifted: false,            // 是否把烛往前送过
  boxA: 0,
  boxOpen: 0,
  ingotA: 0,
  stripA: 0,
  glow: 0,

  // 交互记录
  notes: [],
  look: 0,
  mood: 0,
  hesitate: 0,
  count: 0,
  notesOpen: false,
  card: null,
  tip: '',
  tipKey: 0,
  canTalk: false,

  // 对话
  dlg: null,
  typing: false,
  opts: [],

  // 长按收金
  hold: { on: false, active: false, p: 0, t: 0 },

  // 结算
  end: null,
  cards: [],
  dark: false
});

/* ---------------- 对话原语 ---------------- */
let sayResolve = null;
let choiceResolve = null;
let gateResolve = null;
let holdResolve = null;

export function advance() {
  if (!sayResolve) return false;
  if (S.typing) { S.typing = false; return true; }
  const r = sayResolve;
  sayResolve = null;
  S.dlg = null;
  r();
  return true;
}

function line(who, text) {
  return new Promise(res => {
    S.dlg = { who, text };
    S.typing = true;
    sayResolve = res;
    sfx.line();
  });
}

function choose(opts) {
  return new Promise(res => {
    S.opts = opts;
    choiceResolve = res;
  });
}

export function pick(opt) {
  if (!choiceResolve) return;
  const r = choiceResolve;
  choiceResolve = null;
  S.opts = [];
  sfx.choice();
  r(opt);
}

export function setTip(t, ms = 0) {
  S.tip = t;
  S.tipKey++;
  if (ms) setTimeout(() => { if (S.tip === t) S.tip = ''; }, ms);
}

/* ---------------- 光 ---------------- */
export function moveLight(x, y) {
  S.light.x = Math.min(1, Math.max(0, x));
  S.light.y = Math.min(1, Math.max(0, y));
}

export function hoverItem(id) {
  if (S.hover !== id) S.hover = id;
}

/* ---------------- 开场 ---------------- */
export async function begin() {
  if (S.phase !== 'title') return;
  S.phase = 'dark';
  await wait(500);
  await line('旁白', D.prologue[0]);
  await line('旁白', D.prologue[1]);
  setTip(D.prologue2);
}

export async function lightCandle() {
  if (S.lit) return;
  S.lit = true;
  S.tip = '';
  sfx.strike();
  sfx.ambient(true);
  await line('旁白', D.flint[0]);
  await line('旁白', D.flint[1]);
  await wait(300);
  greet();
}

async function greet() {
  S.phase = 'greet';
  S.tip = '';
  await line('旁白', D.knock);

  // 第一处判断：门外的影子，你应不应？
  const ans = await choose([
    { id: 'call', label: '应一声：「进来。」' },
    { id: 'wait', label: '不出声。让他再敲一次。' }
  ]);
  if (ans.id === 'call') {
    await line('旁白', '门轴很旧，响了一声长的。');
  } else {
    S.mood -= 1;
    await line('旁白', '你没有出声。');
    await line('旁白', '门外又敲了一下，比刚才更轻，像怕把整座院子敲醒。');
    await line('旁白', '你才起身。');
  }

  S.wm = 1;
  await wait(600);
  await line('旁白', '进来的人先低头。鞋面全是湿的，泥一直蹭到裤脚。');
  await line('王密', D.wm1);
  await line('旁白', D.wm1b);

  // 第二处判断：问他从哪儿来，还是不问？
  const from = await choose([
    { id: 'road', label: '你鞋上的泥，不是城里的泥。' },
    { id: 'none', label: '（不问。让他自己开口。）' }
  ]);
  if (from.id === 'road') {
    S.mood += 1;
    await line('王密', '……从三乡回来。堤还塌着。');
    await line('旁白', '他说得很短，像怕多一个字，就漏了什么。');
    addNote({ id: 'road', name: '三乡的泥', line: '他从堤上回来。堤还塌着。' });
  } else {
    await line('旁白', '他站着，把话咽了回去。喉结动了一下。');
  }

  await line('王密', D.wm2);

  const a = await choose([
    { id: 'seat', label: '坐吧。夜里的话，站着说不长。', mood: 1 },
    { id: 'heavy', label: '匣子沉。你抱了多久？', mood: 0 },
    { id: 'hand', label: '王密，你的手在抖。', mood: -1 }
  ]);
  S.mood += a.mood;
  await line('王密', {
    seat: '学生不敢坐。学生说完就走。',
    heavy: '……从昌邑城门口，一直抱到这儿。',
    hand: '夜里冷。'
  }[a.id]);
  await line('王密', '当年使君举茂才，学生还在抄书。抄到「清白」两个字，墨滴在纸上。');
  await line('旁白', '他说这话时，手一直按着匣盖，像怕它自己开口。');
  gift();
}

async function gift() {
  S.phase = 'gift';
  await line('旁白', D.setBox);
  S.boxA = 1;
  await wait(600);
  await line('王密', D.wm3);
  S.boxOpen = 1;
  sfx.wood();
  await wait(500);
  await line('旁白', D.openBox);
  S.ingotA = 1;
  S.stripA = 1;
  await line('旁白', '金子是凉的。匣子还留着他怀里的温度。');
  await line('王密', '学生不敢说是报恩。只求使君……收着，就当没见过我今夜来过。');
  S.canTalk = true;
  setTip(D.inspectHint);
  await new Promise(res => { gateResolve = res; });
  await night();
}

/* ---------------- 看东西 ---------------- */
export function inspect(id) {
  const it = ITEMS[id];
  if (!it || !S.canTalk || S.dlg) return;
  if (id === 'candle') { wickUp(); return; }
  S.card = it;
  if (!seen.has(id)) { seen.add(id); S.look++; }
  sfx.page();
  if (it.note) addNote(it.note);
}

const seen = new Set();

export function closeCard() {
  S.card = null;
}

function addNote(n) {
  if (S.notes.some(x => x.id === n.id)) return;
  S.notes.push({ ...n });
  sfx.note();
  setTip('已记入 · ' + n.name, 2200);
}

export function openNotes() { S.notesOpen = !S.notesOpen; }

/* ---------------- 拨灯芯 ---------------- */
export function wickUp() {
  if (S.wick > 0.5 || !S.lit) return;
  if (S.candle < 0.12) { setTip('烛快到底了。拨不得了。', 2000); return; }
  S.wick = 7;
  S.candle = Math.max(0.04, S.candle - 0.06);
  sfx.wick();
  setTip('芯拨亮了。光大了，油也费得快。', 2200);
}

/* ---------------- 数金 ---------------- */
export function countGold() {
  if (!S.canTalk) return;
  if (S.count >= 3) { setTip('三锭，十斤。数来数去，还是十斤。', 2600); return; }
  S.count++;
  sfx.coin(S.count);
  if (S.count === 3) {
    addNote({ id: 'count', name: '三锭·十斤', line: '一、二、三。三锭，十斤。' });
    setTip('三锭。十斤。你数得很慢。', 2600);
  }
}

/* 让引擎/组件知道“看够了” */
export function readyToTalk() {
  if (!S.canTalk) return;
  S.canTalk = false;
  if (gateResolve) { const r = gateResolve; gateResolve = null; r(); }
}

export async function night() {
  S.phase = 'night';
  await line('王密', D.night);
  setTip(D.nightHint, 3000);

  // 第三处判断：把烛往前送，还是让它摆在案心？
  const lt = await choose([
    { id: 'lift', label: '把烛往前送一送——照见他的脸。' },
    { id: 'leave', label: '烛就摆在案心。' }
  ]);
  if (lt.id === 'lift') {
    S.lifted = true;
    S.mood += 1;
    await line('旁白', '烛往前挪了半尺。他的脸一下亮起来，眼睛里全是红的。');
    await line('王密', '学生……三个月没敢睡整夜。');
    await line('旁白', '他说完就低头。灯照着他的后颈，那儿的汗还没干。');
    await line('王密', '学生把娘从三乡接出来了。她不知道这银子是哪来的。');
    await line('旁白', '他的手在膝上按了一下，像按平一张皱了的纸。');
  } else {
    await line('旁白', '烛没动。他的脸还在暗里，只有声音过来。');
    await line('旁白', '你把话说在暗里，他把话答在暗里。谁也没看清谁。');
  }

  const opt = await choose(nightOpts());
  if (opt.id === 'take') return takeFlow(opt);
  return resolveOpt(opt);
}

function nightOpts() {
  const o = [{ id: 'take', label: '收下。', weight: 'red' }];
  if (S.notes.some(n => n.id === 'strip')) {
    o.push({ id: 'expose', label: '封条上写着“昌邑库银”。官银，你也敢拿来送我？', weight: 'jade' });
  }
  if (S.notes.some(n => n.id === 'slips')) {
    o.push({ id: 'relief', label: '河决三乡的赈银，还没出库吧？', weight: 'jade' });
  }
  if (S.notes.some(n => n.id === 'strip') && S.notes.some(n => n.id === 'slips')) {
    o.push({ id: 'four', label: '天知，神知，我知，子知。何谓无知！', weight: 'jade', star: true });
  }
  if (S.notes.some(n => n.id === 'road')) {
    o.push({ id: 'mud', label: '三乡的堤还塌着。你昨夜在堤上。' });
  }
  o.push({ id: 'plane', label: '夜深了。把匣子拿回去。' });
  o.push({ id: 'blow', label: '（不答。吹熄烛。）' });
  return o;
}

async function takeFlow() {
  S.hold.on = true;
  const ok = await new Promise(res => { holdResolve = res; });
  S.hold.on = false;
  if (ok) {
    S.ingotA = 0;
    return end('gold');
  }
  await line('王密', '使君……？');
  S.hesitate = Math.round(S.hesitate * 10) / 10;
  const opt = await choose(nightOpts().filter(o => o.id !== 'take'));
  return resolveOpt(opt);
}

async function resolveOpt(opt) {
  if (opt.id === 'expose') {
    await line('王密', '……使君看见了。');
    await line('王密', '学生只是借用。三乡的赈银，明年就还上。');
    await line('旁白', '他说“明年”的时候，眼睛看着烛。');
    return end('expose');
  }
  if (opt.id === 'mud') {
    await line('王密', '……使君连堤上都看过了。');
    await line('旁白', '他往后退了半步，脚后跟撞在门槛上。');
    await line('王密', '那批赈银，学生先挪了一半。想着明年补上，就谁也看不出来。');
    await line('旁白', '灯下，他的影子比人矮一截。');
    return end('expose');
  }
  if (opt.id === 'relief') {
    await line('王密', '使君连急报都看了。');
    await line('旁白', '他把匣子往怀里收了收，像收一件烫手的东西。');
    return end('expose');
  }
  if (opt.id === 'four') {
    if (!S.lifted) await line('旁白', '你把烛往前送了送。');
    await line('杨震', '天知，神知，我知，子知。何谓无知！');
    await line('旁白', '他没有立刻动。匣子在他手里，像忽然重了十斤。');
    await line('王密', '使君……');
    await line('杨震', '回去罢。天快亮了。');
    return end('four');
  }
  if (opt.id === 'plane') {
    await line('王密', '……学生明白了。');
    await line('王密', '学生……记住了。');
    await line('旁白', '门轴响过一声，灰从门楣上落下来。');
    return end('refuse');
  }
  if (opt.id === 'blow') {
    await line('旁白', '你伸手，把烛吹了。');
    S.dark = true;
    S.candle = 0;
    return end('silent');
  }
  return end('refuse');
}

/* ---------------- 长按 ---------------- */
export function holdStart() {
  if (!S.hold.on) return;
  if (!S.hold.active) sfx.cloth();
  S.hold.active = true;
  S.hold.p = 0;
  S.hold.t = 0;
}

export function holdCancel() {
  if (!S.hold.active) return;
  S.hold.active = false;
  S.hesitate += S.hold.t;
  S.hold.p = 0;
  if (holdResolve) { const r = holdResolve; holdResolve = null; r(false); }
}

export function holdTick(dt) {
  if (!S.hold.active) return;
  S.hold.t += dt;
  S.hold.p = Math.min(1, S.hold.p + dt / 2.6);
  if (S.hold.p >= 1 && holdResolve) {
    const r = holdResolve;
    holdResolve = null;
    S.hold.active = false;
    sfx.wood();
    r(true);
  }
}

/* ---------------- 结算 ---------------- */
function buildCards(type) {
  const cards = [
    S.look ? `看过 ${S.look} 件` : '一件也没看',
    S.hesitate > 0.05 ? `迟疑 ${S.hesitate.toFixed(1)} 秒` : '没有迟疑',
    S.notes.length ? `手记 ${S.notes.length} 条` : '手记空白',
    `王密 ${MOOD_TEXT[String(Math.max(-1, Math.min(1, S.mood)))] || '半信半疑'}`
  ];
  return CARD_HEADS.map((c, i) => ({ ...c, v: cards[i] }));
}

function end(type) {
  S.phase = 'end';
  S.opts = [];
  S.dlg = null;
  S.tip = '';
  S.notesOpen = false;
  const e = ENDINGS[type] || ENDINGS.refuse;
  S.end = e;
  S.cards = buildCards(type);
  sfx.ambient(false);
  sfx.end(e.tone);
}

export function restart() {
  location.reload();
}

/* ---------------- 主循环里推进的计时 ---------------- */
export function tickTime(dt) {
  if (S.phase === 'boot' || S.phase === 'title' || S.phase === 'end') return;
  if (S.wick > 0) S.wick = Math.max(0, S.wick - dt);
  if (!S.lit) return;
  const rate = S.wick > 0 ? 2.0 : 1;
  S.candle = Math.max(0, S.candle - (dt * rate) / 360);
  if (S.candle <= 0) {
    S.lit = false;
    S.canTalk = false;
    end('dark');
  }
}

/* 调试：?stage= 直接跳场景，方便验版 */
export async function debugJump(stage, endType) {
  S.ready = true;
  if (stage === 'title' || !stage) { S.phase = 'title'; return; }
  if (stage === 'dark') { S.phase = 'dark'; S.lit = false; S.tip = D.prologue2; return; }
  S.lit = true;
  S.wm = 1;
  S.boxA = 1;
  S.boxOpen = 1;
  S.ingotA = 1;
  S.stripA = 1;
  S.phase = 'gift';
  S.canTalk = true;
  ['plaque', 'slips', 'strip', 'ingot'].forEach(id => addNote(ITEMS[id].note));
  S.look = 4;
  S.mood = 0;
  if (stage === 'talk') {
    S.phase = 'night';
    S.dlg = { who: '王密', text: '暮夜无知者。' };
    S.typing = false;
    return;
  }
  if (stage === 'opts') {
    S.phase = 'night';
    S.dlg = null;
    S.opts = nightOpts();
    return;
  }
  if (stage === 'card') {
    S.phase = 'gift';
    S.card = ITEMS.strip;
    return;
  }
  if (stage === 'end') { end(endType || 'four'); }
}
