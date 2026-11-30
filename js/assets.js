/**
 * 素材表 + 预加载。
 * 所有图片都来自 ./assets（由 sc/ 原图裁切抠图而来），无外链、无 CDN。
 */
const FILES = {
  bg: './assets/bg.webp',
  wangmi: './assets/wangmi.webp',
  yangzhen: './assets/yangzhen.webp',
  ingot: './assets/ingot.webp',
  box: './assets/box.webp',
  slips: './assets/slips.webp',
  plaque: './assets/plaque4.webp',
  seal: './assets/seal.webp',
  scroll: './assets/scroll.webp',
  candle: './assets/glowc.webp',
  lantern: './assets/lantern.webp',
  title: './assets/title.webp'
};

export const IMG = {};

/** 按素材键名取真实路径（键名和文件名不一定同名，比如 plaque → plaque4.webp） */
export function srcOf(key) {
  return FILES[key] || `./assets/${key}.webp`;
}

export function preload(onProgress) {
  const keys = Object.keys(FILES);
  let done = 0;
  return Promise.all(keys.map(k => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; done++; if (onProgress) onProgress(done / keys.length); res(); };
    im.onerror = () => { done++; if (onProgress) onProgress(done / keys.length); res(); }; // 缺图不阻塞
    im.src = FILES[k];
  }))).then(() => IMG);
}
