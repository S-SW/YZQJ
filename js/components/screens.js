/**
 * 三个整屏：加载、题匾（开场）、结算。
 */
import { S, begin, restart } from '../store.js';
import { TITLE } from '../story.js';

export const BootScreen = {
  name: 'BootScreen',
  data() { return { S }; },
  template: `
  <div class="boot" v-if="S.phase==='boot'">
    <div class="boot-mark">廉</div>
    <div class="boot-bar"><i :style="{ width: (S.progress*100) + '%' }"></i></div>
  </div>`
};

export const TitleScreen = {
  name: 'TitleScreen',
  data() { return { S, TITLE }; },
  template: `
  <div class="title-screen" v-if="S.phase==='title'">
    <div class="title-bg"></div>
    <div class="title-inner">
      <div class="series">{{ TITLE.series }}</div>
      <img class="title-plaque" src="./assets/title.webp" alt="杨震暮夜却金" />
      <div class="title-time">{{ TITLE.time }}</div>
      <p class="title-lead">{{ TITLE.lead }}</p>
      <button class="enter" @click="begin()">{{ TITLE.enter }}</button>
      <div class="title-foot">{{ TITLE.foot }}</div>
    </div>
  </div>`
  ,
  methods: { begin }
};

export const EndScreen = {
  name: 'EndScreen',
  data() { return { S }; },
  computed: {
    e() { return S.end; },
    tone() { return this.e ? this.e.tone : 'ink'; }
  },
  template: `
  <div class="end" :class="'tone-' + tone" v-if="S.phase==='end' && e">
    <div class="end-inner">
      <div class="end-head">
        <div class="seal">{{ e.seal }}</div>
        <div class="end-title">{{ e.title }}</div>
      </div>

      <img v-if="tone==='jade'" class="end-plaque" src="./assets/plaque4.webp" alt="四知" />

      <div class="end-body">
        <p v-for="(l,i) in e.body" :key="i">{{ l }}</p>
      </div>

      <div class="witness">
        <div class="witness-head">今夜，有四个人知道</div>
        <div class="witness-grid">
          <div class="w-card" v-for="c in S.cards" :key="c.k">
            <div class="w-k">{{ c.k }}</div>
            <div class="w-h">{{ c.h }}</div>
            <div class="w-v">{{ c.v }}</div>
          </div>
        </div>
      </div>

      <div class="end-after" v-if="e.after">
        <p v-for="(l,i) in e.after" :key="i">{{ l }}</p>
      </div>

      <p class="end-foot">{{ e.foot }}</p>
      <p class="end-quote" v-if="e.quote">{{ e.quote }}</p>

      <div class="end-act">
        <button class="again" @click="restart()">再 来 一 夜</button>
        <div class="end-made">古廉新编 · AI廉创 ｜ 素材与文案均为原创</div>
      </div>
    </div>
  </div>`,
  methods: { restart }
};
