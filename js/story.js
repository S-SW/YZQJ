/**
 * 剧情文本 / 物件 / 结局。所有文案原创（古籍引文为公有领域）。
 * 想改台词，只改这个文件。
 */

export const TITLE = {
  name: '杨震暮夜却金',
  series: '古廉新编 · AI廉创',
  time: '东汉 · 昌邑 · 一更天',
  lead: '你叫杨震。今夜有人敲门。',
  enter: '举 烛 入 夜',
  foot: '单局 2—3 分钟 · 你的每个动作都会留下证人',
};

/** 可交互物件。pos 是归一化坐标（0—1），base 是物件落地的位置。 */
export const ITEMS = {
  plaque: {
    id: 'plaque',
    asset: 'plaque',
    tag: '四知匾',
    pos: [0.452, 0.302],
    w: 0.135,
    anchor: 'mid',
    labelSide: 'right',
    title: '旧匾 · 四知',
    body: [
      '墙上挂着块旧匾，漆色沉了，两个字还认得出来：四知。',
      '谁挂的不知道。挂了很多年了。'
    ],
    note: { id: 'plaque', name: '四知匾', line: '四知。两个字，看不出是谁挂的。' }
  },
  slips: {
    id: 'slips',
    asset: 'slips',
    tag: '急报',
    pos: [0.520, 0.766],
    w: 0.082,
    anchor: 'base',
    labelSide: 'right',
    title: '竹简 · 河决急报',
    body: [
      '昌邑以北，河决三处，三乡尽没。',
      '赈银已拨，待发。'
    ],
    note: { id: 'slips', name: '河决·三乡饥', line: '赈银还没出库。三乡的人在等。' }
  },
  box: {
    id: 'box',
    asset: 'box',
    tag: '漆匣',
    pos: [0.452, 0.714],
    w: 0.075,
    anchor: 'base',
    labelSide: 'left',
    title: '黑漆匣',
    body: [
      '匣子是旧的，边角磨出木色。',
      '这样的匣子，库房里有一排。'
    ],
    note: { id: 'box', name: '黑漆匣', line: '库房里有一排这样的匣子。' }
  },
  strip: {
    id: 'strip',
    asset: null,
    tag: '封条',
    pos: [0.497, 0.718],
    w: 0.017,
    anchor: 'base',
    labelSide: 'right',
    title: '封条 · 昌邑库银',
    body: [
      '匣盖内侧，一张封条没撕净。',
      '四个字还清楚：昌邑库银 · 封。',
      '库银，是官家的银子。'
    ],
    note: { id: 'strip', name: '昌邑库银', line: '他抱来的不是自家的钱，是官银。' }
  },
  ingot: {
    id: 'ingot',
    asset: 'ingot',
    tag: '十斤',
    pos: [0.432, 0.746],
    w: 0.046,
    anchor: 'base',
    labelSide: 'right',
    title: '金 · 十斤',
    body: [
      '十斤。够昌邑三乡吃一个冬天。',
      '也够买一个太守的名声。'
    ],
    note: { id: 'ingot', name: '十斤金', line: '十斤。压在手里，是沉的。' }
  },
  candle: {
    id: 'candle',
    asset: null,
    tag: '拨灯芯',
    pos: [0.365, 0.660],
    w: 0,
    anchor: 'mid',
    labelSide: 'right',
    title: '灯芯',
    body: ['芯结花了，光就矮。拨一拨，能亮一阵——也费油。'],
    note: null
  }
};

export const D = {
  prologue: [
    '屋里没有灯。',
    '只有一线月光，从窗缝里漏下来，落在你手背上。'
  ],
  prologue2: '动一动——光跟着你走。案角有一块火石。',
  flint: [
    '火石在案角。你摸到它时，它比屋里任何东西都凉。',
    '嚓。莲花座上的烛亮了。一寸火苗，站得笔直。'
  ],
  knock: '门外有人。影子先到，比脚快。',
  wm1: '杨公，深夜叨扰。学生王密，昌邑令。',
  wm1b: '他怀里抱着一只黑漆匣，匣盖扣得死紧，指节发白。',
  wm2: '当年您举茂才，学生才有今天。学生没什么能报的——只有这一匣子心意。',
  chooseHint: '你可以先说什么。说什么，他都会记着。',
  setBox: '他把匣子放在案上。放得很轻，像怕吵醒什么。',
  wm3: '杨公，匣子里是十斤。',
  openBox: '匣盖开了。红绸上，一锭金。',
  inspectHint: '看看案上的东西。看够了，再开口。',
  night: '暮夜无知者。',
  nightHint: '这一句，是他替你找的台阶。'
};

export const MOOD_TEXT = { '-1': '几分戒备', '0': '半信半疑', '1': '信你三分' };

export const ENDINGS = {
  four: {
    key: 'four',
    seal: '四知',
    title: '天知 · 神知 · 我知 · 子知',
    tone: 'jade',
    body: [
      '照见他的脸，也照见匣子里那层红绸。',
      '「天知，神知，我知，子知。何谓无知！」',
      '他把匣子抱回去，退了两步，退到门外，才想起行礼。',
      '烛没有灭。它把这一夜，照到了天亮。'
    ],
    quote: '——《后汉书·杨震传》',
    foot: '你什么也没多拿。你只是把灯举高了一点。'
  },
  expose: {
    key: 'expose',
    seal: '却金',
    title: '封条上写着官银',
    tone: 'ink',
    body: [
      '你把匣子推回去。推得很慢，让每一寸都推得实。',
      '「这是昌邑的库银。河决三乡的赈银，还没出库。」',
      '他没有再说话。匣子在他怀里，比来时更沉。',
      '门关上。烛还在烧。'
    ],
    foot: '你没有骂他。你只是把账，摆在了灯下。'
  },
  refuse: {
    key: 'refuse',
    seal: '却金',
    title: '夜深了，拿回去',
    tone: 'ink',
    body: [
      '「夜深了。把匣子拿回去。」',
      '他站着没动。烛焰歪了一下，又站直。',
      '「……学生明白了。」',
      '门轴响过一声，夜又回到原来的样子。'
    ],
    foot: '有些话不必说得重。东西推回去，就够了。'
  },
  gold: {
    key: 'gold',
    seal: '受金',
    title: '你收下了',
    tone: 'red',
    body: [
      '你伸手，把红绸裹紧，塞进袖里。',
      '金子是温的。',
      '他松了一口气，笑得很轻，像卸下了什么。',
      '后来你常想起这一夜——不是想起金子，是想起那只手。'
    ],
    after: [
      '三个月后，荆州。',
      '有人敲门，敲得比王密还轻。'
    ],
    foot: '十斤金子买不走一个人。它只是让你每天都要重新选一次。'
  },
  silent: {
    key: 'silent',
    seal: '默',
    title: '你什么也没说',
    tone: 'grey',
    body: [
      '你伸手，把烛吹了。',
      '黑暗里，他站了很久，才听见门轴响。',
      '第二天早上，匣子还在案上。',
      '封条被人撕走了一半。'
    ],
    foot: '不表态也是一种表态。夜替你记着。'
  },
  dark: {
    key: 'dark',
    seal: '烛尽',
    title: '烛尽了',
    tone: 'grey',
    body: [
      '烛一寸一寸矮下去，屋子里跟着黑下去。',
      '那包金子还在案上。',
      '谁也没有伸手。',
      '天快亮的时候，鸡叫了第一声。'
    ],
    foot: '你什么也没做。天亮了，账还在。'
  }
};

export const CARD_HEADS = [
  { k: '天', h: '天知', hint: '灯下所见' },
  { k: '神', h: '神知', hint: '你迟疑了多久' },
  { k: '我', h: '我知', hint: '你记下了什么' },
  { k: '子', h: '子知', hint: '他信你几分' }
];
