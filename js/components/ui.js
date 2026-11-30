/**
 * UI 组件：对话框、选项、物件卡、手记、提示、长按收金。
 * 全部走 Vue 组件（没有 DOM 手写拼接）。
 */
import { S, advance, pick, closeCard, openNotes, readyToTalk, countGold, holdStart, holdCancel } from '../store.js';
import { srcOf } from '../assets.js';
import { sfx } from '../audio.js';

/* ---------------- 对话框 ---------------- */
export const DialogueBox = {
  name: 'DialogueBox',
  data() { return { S, shown: '', timer: null }; },
  computed: {
    text() { return S.dlg ? S.dlg.text : ''; },
    who() { return S.dlg ? S.dlg.who : ''; }
  },
  watch: {
    text(v) { this.type(v); }
  },
  mounted() {
    if (this.text) this.type(this.text);
  },
  unmounted() { clearInterval(this.timer); },
  template: `
  <div class="dlg" v-if="S.dlg" @click="tap">
    <div class="dlg-who" v-if="who && who !== '旁白'">{{ who }}</div>
    <div class="dlg-body" :class="{ narration: who === '旁白' }">
      <span>{{ shown }}</span>
      <i class="caret" v-if="!S.typing"></i>
    </div>
    <div class="dlg-next" v-if="!S.typing">点一下 继续</div>
  </div>`,
  methods: {
    type(t) {
      clearInterval(this.timer);
      this.shown = '';
      S.typing = true;
      let i = 0;
      this.timer = setInterval(() => {
        i += 1;
        this.shown = t.slice(0, i);
        if (i >= t.length) {
          clearInterval(this.timer);
          S.typing = false;
        }
      }, 26);
    },
    tap() {
      sfx.advance();
      if (S.typing) {
        clearInterval(this.timer);
        this.shown = this.text;
        S.typing = false;
        return;
      }
      advance();
    }
  }
};

/* ---------------- 选项 ---------------- */
export const Choices = {
  name: 'Choices',
  data() { return { S }; },
  template: `
  <div class="choices" :class="{ many: S.opts.length > 5 }" v-if="S.opts.length">
    <button v-for="(o,i) in S.opts" :key="o.id"
            class="opt" :class="[o.weight, { star: o.star }]"
            :style="{ animationDelay: (i*60) + 'ms' }"
            @click="pick(o)">
      <span class="opt-mark">{{ o.id === 'take' ? '取' : o.id === 'four' ? '知' : o.id === 'blow' ? '默' : '言' }}</span>
      <span class="opt-txt">{{ o.label }}</span>
    </button>
  </div>`,
  methods: { pick }
};

/* ---------------- 物件卡 ---------------- */
export const ItemCard = {
  name: 'ItemCard',
  data() { return { S }; },
  computed: {
    it() { return S.card; },
    img() { return this.it && this.it.asset ? srcOf(this.it.asset) : ''; }
  },
  template: `
  <div class="modal" v-if="it" @click.self="closeCard()">
    <div class="card">
      <div class="card-top">
        <div class="card-title">{{ it.title }}</div>
        <button class="card-x" @click="closeCard()">合上</button>
      </div>
      <div class="card-art" v-if="img">
        <img :src="img" :alt="it.title" />
      </div>
      <div class="card-art sealart" v-else>
        <div class="strip-visual">
          <span>昌</span><span>邑</span><span>庫</span><span>銀</span>
        </div>
      </div>
      <p class="card-line" v-for="(l,i) in it.body" :key="i">{{ l }}</p>
      <div class="card-act" v-if="it.id === 'ingot'">
        <button class="mini" @click="countGold()">数 一 数</button>
        <span class="card-count" v-if="S.count">已数 {{ S.count }} 锭</span>
      </div>
      <div class="card-foot">已写入手记</div>
    </div>
  </div>`,
  methods: { closeCard, countGold }
};

/* ---------------- 手记 ---------------- */
export const Notebook = {
  name: 'Notebook',
  data() { return { S }; },
  template: `
  <div class="modal" v-if="S.notesOpen" @click.self="openNotes()">
    <div class="note-panel">
      <div class="card-top">
        <div class="card-title">手记 · {{ S.notes.length }} 条</div>
        <button class="card-x" @click="openNotes()">合上</button>
      </div>
      <p class="note-empty" v-if="!S.notes.length">还没看清任何东西。案上的物件，光到了才算看见。</p>
      <ul class="note-list">
        <li v-for="n in S.notes" :key="n.id">
          <b>{{ n.name }}</b>
          <span>{{ n.line }}</span>
        </li>
      </ul>
      <p class="note-hint">夜话时，只有记下来的东西才说得出口。</p>
    </div>
  </div>`,
  methods: { openNotes }
};

/* ---------------- 提示条 ---------------- */
export const HintBar = {
  name: 'HintBar',
  data() { return { S }; },
  template: `<div class="hint" v-if="S.tip && !S.dlg && !S.card"><span :key="S.tipKey">{{ S.tip }}</span></div>`
};

/* ---------------- 看够了 ---------------- */
export const GateButton = {
  name: 'GateButton',
  data() { return { S }; },
  computed: {
    show() { return S.phase === 'gift' && S.canTalk && !S.dlg && !S.card && !S.notesOpen; }
  },
  template: `
  <div class="gate" v-if="show">
    <div class="gate-tip" v-if="S.notes.length < 2">案上还有你没碰过的东西。</div>
    <button class="gate-btn" @click="readyToTalk()">看够了 · 开口</button>
  </div>`,
  methods: { readyToTalk }
};

/* ---------------- 长按收金 ---------------- */
export const HoldLayer = {
  name: 'HoldLayer',
  data() { return { S }; },
  template: `
  <div class="hold" v-if="S.hold.on">
    <div class="hold-inner">
      <div class="hold-title">把金子拿起来</div>
      <div class="hold-sub">按住不放。松手，就算没拿。</div>
      <div class="hold-stage"
           @pointerdown.prevent="down"
           @pointerup.prevent="up"
           @pointerleave="up"
           @pointercancel="up">
        <div class="hold-ring" :style="{ '--p': S.hold.p }">
          <img src="./assets/ingot.webp" alt="金" class="hold-ingot" />
        </div>
        <div class="hold-pct">{{ Math.round(S.hold.p * 100) }}<i>%</i></div>
        <div class="hold-tip" v-if="S.hold.p > 0 && S.hold.p < 1">还在犹豫。手比心慢。</div>
      </div>
    </div>
  </div>`,
  methods: { holdStart, holdCancel, down(e) { this.holdStart(); }, up() { this.holdCancel(); } }
};

/* ---------------- 右上角 ---------------- */
export const Corner = {
  name: 'Corner',
  data() { return { S }; },
  template: `
  <div class="corner" v-if="S.phase!=='title' && S.phase!=='boot' && S.phase!=='end'">
    <button class="note-btn" @click="openNotes()">
      手记 <b>{{ S.notes.length }}</b>
    </button>
  </div>`,
  methods: { openNotes }
};
