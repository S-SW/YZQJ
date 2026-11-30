/**
 * 入口：预加载素材 → 挂 Vue → 决定从哪儿开始。
 * 调试：index.html?stage=title|dark|gift|end&end=four|gold|refuse|expose|silent|dark
 */
import { createApp } from '../vendor/vue.esm-browser.prod.js';
import App from './components/App.js';
import { preload } from './assets.js';
import { S, debugJump } from './store.js';

async function boot() {
  const q = new URLSearchParams(location.search);
  try {
    await preload(p => { S.progress = p; });
  } catch (e) { /* 缺图也能跑 */ }
  S.progress = 1;
  S.ready = true;

  createApp(App).mount('#app');

  const stage = q.get('stage');
  if (stage && stage !== 'title') {
    debugJump(stage, q.get('end'));
  } else {
    S.phase = 'title';
  }
}

boot();
