import { S, moveLight, hoverItem, inspect, lightCandle, tickTime, holdTick } from '../store.js';
import { mount, render, hitTest, tagPoint } from '../engine.js';
import { ITEMS } from '../story.js';

export default {
  name: 'SceneView',
  data() { return { S, tick: 0 }; },
  template: `
  <div class="scene"
       ref="wrap"
       @pointermove="onMove"
       @pointerdown="onDown"
       @pointerleave="onLeave">
    <canvas ref="cv" class="scene-canvas"></canvas>

    <!-- 黑暗中案角那点微光 -->
    <button v-if="!S.lit && S.phase==='dark'"
            class="flint" :style="flintStyle"
            @pointerdown.stop="lightCandle()"
            aria-label="火石"></button>

    <!-- 物件旁的竖排标注 -->
    <div class="tags" v-if="S.canTalk && !S.dlg && !S.card">
      <button v-for="t in tags" :key="t.id"
              class="tag" :class="[t.side, { on: S.hover === t.id }]"
              :style="t.style"
              @pointerdown.stop="S.hover = t.id"
              @click.stop="inspect(t.id)">
        <span class="tag-line"></span>
        <span class="tag-txt">{{ t.label }}</span>
        <span class="tag-dot" v-if="t.seen"></span>
      </button>
    </div>

    <!-- 烛的余量 -->
    <div class="candlebar" v-if="S.lit && S.phase!=='end' && !S.dlg && !S.opts.length">
      <span class="candlebar-label">烛</span>
      <span class="candlebar-track">
        <i :style="{ width: (S.candle*100).toFixed(1) + '%' }"></i>
      </span>
    </div>
  </div>`,
  computed: {
    flintStyle() {
      return { left: '82%', top: '63%' };
    },
    tags() {
      const order = ['slips', 'box', 'ingot', 'strip', 'plaque'];
      return order.map(id => {
        const it = ITEMS[id];
        const p = tagPoint(id);
        const style = p.side === 'left'
          ? { right: (100 - p.x * 100).toFixed(2) + '%', top: (p.y * 100).toFixed(2) + '%' }
          : { left: (p.x * 100).toFixed(2) + '%', top: (p.y * 100).toFixed(2) + '%' };
        return {
          id, label: it.tag, side: p.side, style,
          seen: S.notes.some(n => n.id === it.note?.id)
        };
      }).filter(t => {
        if (t.id === 'strip') return !!S.stripA;
        if (t.id === 'ingot') return !!S.ingotA;
        if (t.id === 'box') return !!S.boxA;
        return true;
      });
    }
  },
  mounted() {
    mount(this.$refs.cv);
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tickTime(dt);
      holdTick(dt);
      try { render(dt); } catch (err) {
        if (!this._err) { this._err = 1; console.error('[render]', (err && err.stack) || err); }
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  },
  unmounted() {
    cancelAnimationFrame(this.raf);
  },
  methods: {
    lightCandle, inspect,
    pos(e) {
      const r = this.$refs.wrap.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
        px: e.clientX - r.left,
        py: e.clientY - r.top
      };
    },
    onMove(e) {
      const p = this.pos(e);
      moveLight(p.x, p.y);
      if (S.phase === 'gift' || S.phase === 'night') hoverItem(hitTest(p.px, p.py));
    },
    onLeave() { hoverItem(''); },
    onDown(e) {
      const p = this.pos(e);
      moveLight(p.x, p.y);
      if (S.phase !== 'gift' || !S.canTalk || S.dlg || S.card) return;
      const id = hitTest(p.px, p.py);
      if (id) inspect(id);
    }
  }
};
