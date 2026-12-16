// mount ~/world — 拟物化交互像素书桌与 Wallpaper Engine 壁纸引擎
// 特性：独立精灵自由摆放、长按 0.5 秒整理、木墙可拖可收挂牌与挂钟、太阳/月亮切日夜、
//       3 拍喜剧打翻台灯、橘猫精准蘸咖啡与动态追踪、超短二进制 URL 参数分享。
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const SITE_BASE = 'https://nieyuanhong.github.io';
  const IS_HTTP = location.protocol === 'http:' || location.protocol === 'https:';
  const IS_EMBED = window.parent !== window;
  const isBanner = () => document.documentElement.dataset.banner === '1';
  function ensureExpanded() {
    if (!isBanner()) return;
    delete document.documentElement.dataset.banner;
    if (IS_EMBED) {
      try { window.parent.postMessage({ type: 'mount-world:expand' }, '*'); } catch {}
    }
  }
  const FEED_URL = IS_HTTP ? '/zh/index.json' : SITE_BASE + '/zh/index.json';
  const LAYOUT_KEY = 'mount-world-wp:layout:v2';
  const W = 640, H = 360;
  const isWebMode = () => IS_HTTP && document.documentElement.dataset.we !== 'true';

  // 全部可摆放物件目录（桌面物件全部支持放窗台；新增窗顶横梁藤蔓与风铃挂件）
  const ITEM_CATALOG = [
    // 核心物件（全部支持桌面或窗台自由摆放）
    { id: 'garden',    core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 70,  h: 66,  ax: 33, ay: 62, dx: 239, dy: 232, zh: 'node_modules', en: 'node_modules' },
    { id: 'coffee',    core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 60,  h: 50,  ax: 33, ay: 44, dx: 291, dy: 280, zh: 'Java 咖啡',    en: 'Java Mug' },
    { id: 'shell',     core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 30,  h: 22,  ax: 14, ay: 18, dx: 316, dy: 306, zh: '小贝壳',       en: 'Shell' },
    { id: 'lamp',      core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 68,  h: 124, ax: 34, ay: 116,dx: 578, dy: 262, zh: 'Ruby 台灯',    en: 'Ruby Lamp',
      tipped: { w: 132, h: 76, ax: 108, ay: 56 } },
    { id: 'library',   core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 98,  h: 50,  ax: 54, ay: 44, dx: 584, dy: 304, zh: 'B/C/D 书堆',   en: 'B/C/D Books' },
    { id: 'floppybox', core: false, defaultOn: true,  surface: 'desk-or-sill', w: 98,  h: 46,  ax: 44, ay: 42, dx: 154, dy: 282, zh: '软盘盒',       en: 'Floppy Box' },
    // 拟物墙面组件（可自由拖动、可收进物品箱）
    { id: 'clock',     core: false, widget: true, defaultOn: true,  surface: 'wall', w: 96, h: 42, ax: 48, ay: 42, dx: 578, dy: 56,  thumb: 'clock-icon',  zh: '木墙挂钟', en: 'Wall Clock' },
    { id: 'plaque',    core: false, widget: true, defaultOn: true,  surface: 'wall', w: 96, h: 44, ax: 48, ay: 44, dx: 578, dy: 106, thumb: 'plaque-icon', zh: '木墙挂牌', en: 'Wood Plaque' },
    // 仓库精选小物（桌面/窗台 + 木墙便签 + 窗梁藤蔓与风铃）
    { id: 'switch',    core: false, defaultOn: false, surface: 'desk-or-sill', w: 78,  h: 46,  ax: 39, ay: 41, dx: 210, dy: 294, zh: 'Switch 掌机',  en: 'Switch' },
    { id: 'duck',      core: false, defaultOn: false, surface: 'desk-or-sill', w: 34,  h: 34,  ax: 17, ay: 30, dx: 82,  dy: 286, zh: '小黄鸭',       en: 'Rubber Duck' },
    { id: 'speaker',   core: false, defaultOn: false, surface: 'desk-or-sill', w: 42,  h: 52,  ax: 21, ay: 48, dx: 56,  dy: 274, zh: '复古音箱',     en: 'Speaker' },
    { id: 'ferris',    core: false, defaultOn: false, surface: 'desk-or-sill', w: 38,  h: 30,  ax: 19, ay: 27, dx: 132, dy: 232, zh: 'Rust 螃蟹',    en: 'Ferris' },
    { id: 'cactus',    core: false, defaultOn: false, surface: 'desk-or-sill', w: 32,  h: 40,  ax: 16, ay: 36, dx: 86,  dy: 232, zh: '小仙人掌',     en: 'Cactus' },
    { id: 'soda',      core: false, defaultOn: false, surface: 'desk-or-sill', w: 24,  h: 34,  ax: 12, ay: 30, dx: 108, dy: 298, zh: '冰汽水',       en: 'Mint Soda' },
    { id: 'note',      core: false, defaultOn: false, surface: 'wall',         w: 44,  h: 44,  ax: 22, ay: 40, dx: 538, dy: 148, zh: '木墙便签',     en: 'Wall Note' },
    { id: 'vine-l',    core: false, defaultOn: true,  surface: 'beam',         w: 44,  h: 62,  ax: 22, ay: 0,  dx: 46,  dy: 10,  zh: '绿萝垂藤',     en: 'Hanging Vine' },
    { id: 'vine-r',    core: false, defaultOn: true,  surface: 'beam',         w: 46,  h: 56,  ax: 23, ay: 0,  dx: 140, dy: 10,  zh: '小白花藤',     en: 'Blossom Vine' },
    { id: 'chime',     core: false, defaultOn: true,  surface: 'beam',         w: 22,  h: 52,  ax: 11, ay: 0,  dx: 98,  dy: 10,  zh: '玻璃风铃',     en: 'Wind Chime' },
    { id: 'blackcat',  core: false, defaultOn: false, surface: 'desk-or-sill', w: 40,  h: 34,  ax: 20, ay: 30, dx: 176, dy: 232, zh: 'void* 黑猫',   en: 'void* Cat' },
    { id: 'calico',    core: false, defaultOn: false, surface: 'desk-or-sill', w: 44,  h: 30,  ax: 22, ay: 26, dx: 264, dy: 306, zh: '三花团子',     en: 'Calico Cat' },
  ];
  const ITEM_MAP = new Map(ITEM_CATALOG.map(it => [it.id, it]));

  const DEFAULT_POSTS = [
    { code: 'FS-01', date: '2026.12.12', slug: 'first-pass',
      zh: { title: 'SquashFS 真的比 DwarFS 慢吗？', desc: '同一个 447 ms 结果，改变缓存参数就能从慢变成快三倍。' },
      en: { title: 'Is SquashFS slower than DwarFS?', desc: 'How the exact same 447 ms result flips from slower to 3x faster.' } },
    { code: 'IO-02', date: '2026.12.12', slug: 'decompression',
      zh: { title: '1.7 MiB 怎么解压出了 959 MiB？', desc: '固定 2 MiB 块缓存乱序读小文件时，一次真实测出来的 566 倍解压放大。' },
      en: { title: 'How 1.7 MiB became 959 MiB of decompression', desc: 'A 566x decompression amplification under a 2 MiB block cache.' } },
    { code: 'ZS-03', date: '2026.12.13', slug: 'zstd-checkpoint',
      zh: { title: '一个标准 Zstd 帧，能从中间开始解压吗？', desc: '就算不借熵表，repeat offsets 也能让解码器静默吐出 20 个错误的 p。' },
      en: { title: 'Can you seek into the middle of a standard Zstd frame?', desc: 'Even without inherited tables, repeat offsets silently corrupt bytes.' } },
    { code: 'GT-04', date: '2026.12.13', slug: 'git-untracked-cache',
      zh: { title: '为什么 git status -uall 会静默废弃 untracked cache？', desc: '同一个缓存打开着，但换一个参数就能让 mtime 缓存整棵失效。' },
      en: { title: 'Why git status -uall silently discards the untracked cache', desc: 'One flag mismatch quietly invalidates the entire cached directory tree.' } },
    { code: 'DF-05', date: '2026.12.13', slug: 'append-image',
      zh: { title: '只读压缩镜像能追加修改吗？', desc: '在不改动原镜像前 2.8 MB 的前提下，往文件尾拼接增量段并用 offset 挂载。' },
      en: { title: 'Can a read-only compressed image take an append?', desc: 'Appending a delta segment and mounting both slices by byte offset.' } },
    { code: 'WB-06', date: '2026.12.13', slug: 'win-port-traps',
      zh: { title: '把 Linux 文件系统工具搬到 Windows 踩过的四个坑', desc: '文件锁定、大小写语义、句柄截断与路径边界。' },
      en: { title: 'Four traps when porting Linux filesystem tools to Windows', desc: 'Locking, case folding, 32-bit handle truncation, and path boundaries.' } },
    { code: 'AR-07', date: '2026.12.14', slug: 'archive-random-access',
      zh: { title: 'ZIP、7z、RAR5、tar.zst 谁能真正随机读？', desc: '同样 1,276 个小文件，不同压缩格式的实测随机读代价对比。' },
      en: { title: 'ZIP, 7z, RAR5, tar.zst: which formats actually support random reads?', desc: 'Measuring real random-access costs across four archive formats.' } },
    { code: 'SF-08', date: '2026.12.14', slug: 'sixteen-megabytes',
      zh: { title: '16 MiB 到底能塞下多少小文件？', desc: '块大小、压缩器与去重策略对小文件密度的真实影响。' },
      en: { title: 'How many small files fit inside 16 MiB?', desc: 'Block size, compressor choice, and dedup on dense small-file trees.' } },
  ];

  const OBJECTS = [
    { id: 'landscape', zh: '山水', en: 'Lake' },
    { id: 'lua',       zh: 'Lua 月亮', en: 'Lua Moon' },
    { id: 'studio',    zh: '工作室', en: 'Studio' },
    { id: 'machine',   zh: '电脑', en: 'CRT PC' },
    { id: 'cat',       zh: '橘猫', en: 'Cat' },
    { id: 'library',   zh: 'B/C/D 书堆', en: 'B/C/D Books' },
    { id: 'coffee',    zh: 'Java 咖啡', en: 'Java Mug' },
    { id: 'lamp',      zh: 'Ruby 台灯', en: 'Ruby Lamp' },
    { id: 'garden',    zh: 'node_modules', en: 'node_modules' },
    { id: 'mouse',     zh: '三模鼠标', en: 'Mouse' },
    { id: 'python',    zh: 'Python 蛇线', en: 'Python Cable' },
    { id: 'shell',     zh: '贝壳', en: 'Shell' },
  ];
  const OBJECT_IDS = OBJECTS.map(o => o.id);
  const ALIASES = {
    '/mnt/world': 'landscape', cable: 'python', java: 'coffee',
    ruby: 'lamp', node_modules: 'garden', node: 'garden', npm: 'garden', moon: 'lua',
    ns: 'switch', rust: 'ferris', cpp: 'library', 'c++': 'library', c: 'library', b: 'library', d: 'library',
    void: 'blackcat', cat2: 'blackcat', cat3: 'calico', pc: 'machine', computer: 'machine',
  };

  const DUCK_QUOTES_ZH = [
    '嘎！那个边界条件你真的用 0 和 1 测过了吗？',
    '嘎！先别改代码，把刚才那段逻辑再给我讲一遍。',
    '嘎！是不是忘了清缓存，或者改错 worktree 了？',
    '嘎！如果把问题拆成一半，哪一半先坏？',
  ];
  const DUCK_QUOTES_EN = [
    'Quack! Did you actually test the 0 and 1 edge cases?',
    'Quack! Explain that loop to me one more time—slowly.',
    'Quack! Are you sure you rebuilt the right binary?',
    'Quack! Bisect it in half—which half breaks first?',
  ];
  const MASH_STRINGS = [
    'jjjjjj;;;asdf', 'asdfghjkl;;;;', ':wq!  meow;;', 'sudo rm -rf /m',
    '^[[A^[[B  gggg', 'kkkkkkkkk;;;;', 'cat /dev/fish', '   ;;;;;;jjjj',
  ];

  const cfg = {
    themeMode: 'auto',
    language: 'auto',
    catBehavior: 'playful',
    showClock: true,
    showDecor: true,
    showHints: true,
    audioReactive: true,
    syncPosts: false,
  };

  function defaultLayout() {
    const items = {};
    for (const it of ITEM_CATALOG) items[it.id] = { x: it.dx, y: it.dy, on: it.defaultOn };
    return { items, switchOn: true, lampLit: true, noteText: 'ship small.', sticker: 'crooked' };
  }

  function loadLayout() {
    const base = defaultLayout();
    try {
      const raw = localStorage.getItem(LAYOUT_KEY) || localStorage.getItem('mount-world-wp:layout:v1');
      if (!raw) return base;
      const saved = JSON.parse(raw);
      if (saved && saved.items) {
        for (const it of ITEM_CATALOG) {
          const s = saved.items[it.id];
          if (s && typeof s.x === 'number' && typeof s.y === 'number') {
            base.items[it.id] = { x: Math.round(s.x), y: Math.round(s.y), on: !!s.on };
          }
        }
      }
      if (typeof saved.switchOn === 'boolean') base.switchOn = saved.switchOn;
      if (typeof saved.lampLit === 'boolean') base.lampLit = saved.lampLit;
      if (typeof saved.noteText === 'string') base.noteText = saved.noteText.slice(0, 48);
      if (['crooked', 'peeled', 'straight'].includes(saved.sticker)) base.sticker = saved.sticker;
    } catch {}
    return base;
  }

  function saveLayout() {
    if (state.viewingShared) return; // 预览朋友书桌时绝不悄悄覆盖自己的本地布局！
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(state.layout)); } catch {}
  }

  const state = {
    mounted: new Set(OBJECT_IDS),
    perch: 'monitor',
    catPhase: 'idle',       // 'idle' | 'active' | 'dip' | 'lick' | 'done'
    lampPhase: 'upright',   // 'upright' | 'aim' | 'falling' | 'tipped'
    editing: false,
    viewingShared: false,
    mode: 'usb',
    receiver: false,
    ro: false,
    layout: loadLayout(),
    posts: DEFAULT_POSTS.slice(),
    hasRemoteUpdate: false,
    syncedAt: '',
  };

  let napTimer = null, lampTimer1 = null, lampTimer2 = null, catActTimer1 = null, catActTimer2 = null, mashTimer = null, roamTimer = null, toastTimer = null;
  let history = [], histIdx = 0;

  const scene = $('#scene');
  const stage = $('#stage');
  const propsLayer = $('#props-layer');
  const catBtn = $('#cat-btn');
  const bapFx = $('#bap-fx');
  const shellPanel = $('#shell-panel');
  const notesPanel = $('#notes-panel');
  const mousePanel = $('#mouse-panel');
  const noteEditor = $('#note-editor');
  const transcript = $('#transcript');
  const cmdInput = $('#cmd-input');
  const suggestion = $('#suggestion');
  const hintPill = $('#hint-pill');
  const toastEl = $('#toast');
  const partsGrid = $('#parts-grid');

  const isEn = () => {
    if (cfg.language === 'en') return true;
    if (cfg.language === 'zh') return false;
    return !(navigator.language || 'zh').toLowerCase().startsWith('zh');
  };
  const t = (zh, en) => (isEn() ? en : zh);
  const has = id => state.mounted.has(id);
  const isNight = () => document.documentElement.dataset.theme === 'night';
  const labelOf = id => {
    const o = OBJECTS.find(x => x.id === id) || ITEM_MAP.get(id);
    return o ? (isEn() ? o.en : o.zh) : id;
  };
  const itemVisible = id => {
    const meta = ITEM_MAP.get(id);
    if (!meta) return false;
    const slot = state.layout.items[id];
    if (!slot || !slot.on) return false;
    if (id === 'clock' && !cfg.showClock) return false;
    if (id === 'plaque' && document.documentElement.dataset.we === 'true') return false;
    if (meta.core) return has(id);
    if (['floppybox', 'vine-l', 'vine-r', 'chime'].includes(id) && !cfg.showDecor && !state.editing) return false;
    if (meta.widget) return true;
    return has('studio') || state.editing;
  };

  function applyTheme() {
    let night;
    if (cfg.themeMode === 'night') night = true;
    else if (cfg.themeMode === 'day') night = false;
    else { const h = new Date().getHours(); night = h >= 19 || h < 6; }
    document.documentElement.dataset.theme = night ? 'night' : 'day';
  }

  function toggleDayNight() {
    cfg.themeMode = isNight() ? 'day' : 'night';
    applyTheme();
    if (IS_EMBED) {
      try { window.parent.postMessage({ type: 'mount-world:theme', theme: document.documentElement.dataset.theme }, '*'); } catch {}
    }
    showToast(isNight() ? t('已切换到夜空模式 ☾', 'Switched to night mode ☾') : t('已切换到清晨模式 ☀', 'Switched to day mode ☀'));
    render();
  }

  function updateClockText() {
    const clockEl = propEls.get('clock');
    if (!clockEl) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const daysZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const daysEn = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const md = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
    const timeEl = clockEl.querySelector('.clock-time');
    const subEl = clockEl.querySelector('.clock-sub');
    if (timeEl) timeEl.textContent = `${hh}:${mm}`;
    if (subEl) subEl.textContent = `${md} ${isEn() ? daysEn[now.getDay()] : daysZh[now.getDay()]} · ${state.mounted.size}/${OBJECT_IDS.length}`;
    if (cfg.themeMode === 'auto') applyTheme();
  }

  function showToast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    const stay = ms || Math.max(4800, Math.min(8200, 3400 + String(msg || '').length * 95));
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), stay);
  }

  function copyText(text, customMsg) {
    const done = () => showToast(customMsg || t('已复制到剪贴板', 'Copied to clipboard'));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove();
  }

  // === 超短稀疏二进制 + Base64url 布局编解码（直接挂 ?desk=1&d=... 一键分享！） ===
  function encodeCompactCode() {
    const changed = [];
    ITEM_CATALOG.forEach((meta, idx) => {
      const s = state.layout.items[meta.id];
      const qx = clamp(Math.round(s.x / 2), 0, 511);
      const qy = clamp(Math.round(s.y / 2), 0, 255);
      const dqx = clamp(Math.round(meta.dx / 2), 0, 511);
      const dqy = clamp(Math.round(meta.dy / 2), 0, 255);
      if (s.on !== meta.defaultOn || qx !== dqx || qy !== dqy) {
        changed.push({ idx, on: s.on ? 1 : 0, qx, qy });
      }
    });
    const noteStr = (state.layout.noteText || '').trim();
    const hasCustomNote = noteStr !== 'ship small.';
    const noteBytes = hasCustomNote ? new TextEncoder().encode(noteStr.slice(0, 48)) : new Uint8Array(0);

    const bytes = [];
    const flags = (2 << 4) | (state.layout.switchOn ? 1 : 0) | (hasCustomNote ? 2 : 0) | (isNight() ? 4 : 0) | (state.layout.lampLit === false ? 8 : 0);
    bytes.push(flags, changed.length);
    for (const c of changed) {
      // 3 字节打包：idx(5b) + on(1b) + qx(9b) + qy(8b) + 1 spare
      bytes.push(((c.idx & 31) << 3) | ((c.on & 1) << 2) | ((c.qx >> 7) & 3));
      bytes.push(((c.qx & 127) << 1) | ((c.qy >> 7) & 1));
      bytes.push(c.qy & 127);
    }
    if (hasCustomNote) {
      bytes.push(noteBytes.length);
      noteBytes.forEach(b => bytes.push(b));
    }
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeAnyLayout(input) {
    let raw = String(input || '').trim();
    if (!raw) return null;
    // 兼容直接粘贴完整分享 URL（如 https://nieyuanhong.github.io/?desk=1&d=...）
    if (raw.includes('d=')) {
      try {
        const u = new URL(raw.startsWith('http') ? raw : 'https://x.local/?' + raw.replace(/^[?#]/, ''));
        raw = u.searchParams.get('d') || new URLSearchParams(u.hash.replace(/^#/, '')).get('d') || raw;
      } catch {}
    }
    // 兼容旧版 MW1: JSON 码
    if (raw.startsWith('MW1:')) {
      try {
        const bin = atob(raw.slice(4).replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
        const data = JSON.parse(new TextDecoder().decode(bytes));
        const out = defaultLayout();
        if (data && data.i) {
          for (const it of ITEM_CATALOG) {
            const arr = data.i[it.id];
            if (Array.isArray(arr) && arr.length >= 3) {
              const pos = clampToSurface(it, Number(arr[0]) || it.dx, Number(arr[1]) || it.dy);
              out.items[it.id] = { x: pos.x, y: pos.y, on: !!arr[2] };
            }
          }
        }
        if (typeof data.s !== 'undefined') out.switchOn = !!data.s;
        if (typeof data.n === 'string') out.noteText = data.n.slice(0, 48);
        return { layout: out, theme: null };
      } catch { return null; }
    }
    // 新版超短二进制 Base64url（可选 MW2: 前缀）
    if (raw.startsWith('MW2:')) raw = raw.slice(4);
    try {
      const b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const buf = Uint8Array.from(bin, ch => ch.charCodeAt(0));
      if (buf.length < 2) return null;
      const ver = buf[0] >> 4;
      if (ver !== 2) return null;
      const switchOn = !!(buf[0] & 1);
      const hasNote = !!(buf[0] & 2);
      const nightHint = !!(buf[0] & 4);
      const lampOff = !!(buf[0] & 8);
      const count = buf[1];
      let ptr = 2;
      if (buf.length < ptr + count * 3) return null;
      const out = defaultLayout();
      out.switchOn = switchOn;
      out.lampLit = !lampOff;
      for (let k = 0; k < count; k++) {
        const b0 = buf[ptr++], b1 = buf[ptr++], b2 = buf[ptr++];
        const idx = (b0 >> 3) & 31;
        const on = !!((b0 >> 2) & 1);
        const qx = ((b0 & 3) << 7) | ((b1 >> 1) & 127);
        const qy = ((b1 & 1) << 7) | (b2 & 127);
        const meta = ITEM_CATALOG[idx];
        if (meta) {
          const pos = clampToSurface(meta, qx * 2, qy * 2);
          out.items[meta.id] = { x: pos.x, y: pos.y, on };
        }
      }
      if (hasNote && ptr < buf.length) {
        const nlen = buf[ptr++];
        const slice = buf.slice(ptr, ptr + nlen);
        out.noteText = new TextDecoder().decode(slice).slice(0, 48);
      }
      return { layout: out, theme: nightHint ? 'night' : 'day' };
    } catch { return null; }
  }

  function buildShareUrl() {
    const code = encodeCompactCode();
    const base = IS_HTTP && location.hostname === '127.0.0.1' ? location.origin : SITE_BASE;
    return `${base}/?desk=1&d=${code}`;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function clampToSurface(meta, x, y) {
    if (!has('studio')) {
      return { x: Math.round(clamp(x, 30, W - 30)), y: Math.round(clamp(y, 44, H - 30)) };
    }
    if (meta.surface === 'beam') {
      return { x: Math.round(clamp(x, 24, 496)), y: 10 };
    }
    if (meta.surface === 'wall') {
      const minX = meta.widget ? 566 : 534;
      const maxX = meta.widget ? 590 : 620;
      return { x: Math.round(clamp(x, minX, maxX)), y: Math.round(clamp(y, 46, 224)) };
    }
    if (meta.surface === 'sill') {
      return { x: Math.round(clamp(x, 38, 496)), y: 232 };
    }
    if (meta.surface === 'desk-or-sill' && y < 245) {
      return { x: Math.round(clamp(x, 38, 496)), y: 232 };
    }
    return { x: Math.round(clamp(x, 36, 606)), y: Math.round(clamp(y, 252, 310)) };
  }

  // === 动态计算橘猫坐标（精准对齐杯口液面 / 台灯 / C++书堆） ===
  function updateCatGeometry() {
    catBtn.removeAttribute('data-flip');
    let left, top, w, h;
    if (state.perch === 'monitor') {
      left = 57.97; top = 27.22; w = 17.50; h = 21.11;
    } else if (state.perch === 'keyboard') {
      left = 55.80; top = 66.20; w = 17.50; h = 21.11;
    } else if (state.perch === 'mouse') {
      left = 69.50; top = 58.60; w = 15.63; h = 23.33;
    } else if (state.perch === 'coffee') {
      const cf = state.layout.items.coffee;
      // 紧贴咖啡杯坐下（96x80 精灵），短胖猫爪精准搭进杯口液面 (局部 x=74, y=47 -> 咖啡杯口 cf.x, cf.y - 36)
      w = 15.00; h = 22.22;
      if (cf.x >= 96) {
        left = ((cf.x - 74) / W) * 100;
      } else {
        catBtn.setAttribute('data-flip', '');
        left = ((cf.x - 22) / W) * 100;
      }
      top = ((cf.y - 83) / H) * 100;
    } else if (state.perch === 'lamp') {
      const lp = state.layout.items.lamp;
      w = 15.00; h = 23.33;
      const cx = clamp(lp.x - 30, 8, W - 96);
      left = (cx / W) * 100;
      top = ((lp.y - 88) / H) * 100;
    } else if (state.perch === 'desk') {
      w = 15.20; h = 18.40;
      if (itemVisible('library')) {
        const lb = state.layout.items.library;
        left = (clamp(lb.x - 42, 10, W - 98) / W) * 100;
        top = ((lb.y - 102) / H) * 100;
      } else {
        left = 84.8; top = 63.5;
      }
    } else {
      left = 44; top = has('landscape') ? 36 : 41; w = 14; h = 22;
    }
    catBtn.style.left = left.toFixed(2) + '%';
    catBtn.style.top = top.toFixed(2) + '%';
    catBtn.style.width = w.toFixed(2) + '%';
    catBtn.style.height = h.toFixed(2) + '%';
  }

  function connection() {
    if (!has('mouse')) return t('鼠标未挂载', 'Mouse not mounted');
    if (!has('machine')) return t('电脑未挂载', 'PC not mounted');
    if (state.mode === 'usb' && !has('python')) return t('Python 蛇线已断开', 'Python cable disconnected');
    if (state.mode === '2.4g' && !state.receiver) return t('接收器还在鼠标底部', 'Receiver in storage slot');
    return '';
  }
  function mouseStatus() {
    const name = state.mode === 'bt' ? t('蓝牙', 'Bluetooth') : state.mode.toUpperCase();
    return name + ' · ' + (connection() || t('已连接', 'Connected'));
  }

  function appendLog(text, cls = '') {
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.textContent = text;
    transcript.appendChild(div);
    while (transcript.childElementCount > 70) transcript.firstChild.remove();
    transcript.scrollTop = transcript.scrollHeight;
  }

  function actionText(cmd) {
    const [verb, arg] = cmd.split(' ');
    if (arg && (verb === 'mount' || verb === 'umount')) {
      if (arg === '-a') return t('全部卸载', 'Unmount all');
      if (cmd === 'mount ~/world') return t('恢复完整世界', 'Restore world');
      if (cmd === 'mount cat') return t('请橘猫回来', 'Bring back cat');
      return verb === 'mount' ? t('挂载 ', 'Mount ') + labelOf(ALIASES[arg] || arg) : t('卸载 ', 'Unmount ') + labelOf(ALIASES[arg] || arg);
    }
    const map = {
      pspsps: t('叫猫换个地方玩', 'Call the cat'),
      'stand lamp': t('把红宝石台灯扶正', 'Right the Ruby lamp'),
      arrange: t('进入整理书桌模式', 'Arrange desk'),
      mouse: t('翻转三模鼠标', 'Flip mouse'),
      'mouse bt': t('切到蓝牙重连', 'Switch to Bluetooth'),
      'receiver in': t('插入 2.4G 接收器', 'Plug in receiver'),
      'df -h': t('查看磁盘占用', 'Disk usage'),
      neofetch: t('系统信息', 'System info'),
      'mount -o rw ~/world': t('恢复可写挂载', 'Remount rw'),
      'mount -o ro ~/world': t('切换只读锁', 'Lock read-only'),
      help: t('查看命令帮助', 'Show help'),
    };
    return map[cmd] || cmd;
  }

  function say(text, next = 'umount machine', warn = false) {
    appendLog(text, warn ? 'busy' : '');
    suggestion.dataset.run = next;
    suggestion.querySelector('span').textContent = actionText(next);
    suggestion.querySelector('code').textContent = next;
  }

  function clearLampTimers() {
    clearTimeout(lampTimer1);
    clearTimeout(lampTimer2);
    bapFx.classList.remove('show');
  }
  function wake() {
    clearTimeout(napTimer);
    scene.setAttribute('data-awake', '');
    napTimer = setTimeout(() => {
      scene.removeAttribute('data-awake');
      catBtn.toggleAttribute('data-turned');
    }, 1800);
  }
  function rest() {
    clearTimeout(napTimer);
    clearLampTimers();
    clearTimeout(catActTimer1);
    clearTimeout(catActTimer2);
    state.catPhase = 'idle';
    scene.removeAttribute('data-awake');
    catBtn.removeAttribute('data-turned');
  }

  function resetWorld(all) {
    rest();
    state.mounted = new Set(all ? OBJECT_IDS : []);
    state.lampPhase = 'upright';
    state.mode = 'usb';
    state.receiver = false;
    state.ro = false;
    state.perch = all ? 'monitor' : 'home';
  }

  function availableSpots() {
    const spots = [];
    if (has('machine')) spots.push('monitor', 'keyboard');
    if (itemVisible('coffee') && has('studio')) spots.push('coffee');
    if (has('mouse') && has('studio')) spots.push('mouse');
    if (itemVisible('lamp') && has('studio')) spots.push('lamp');
    if (has('studio')) spots.push('desk');
    if (!spots.length) spots.push('home');
    return spots;
  }

  function setCatPerch(target, announce = true) {
    if (!has('cat')) return;
    rest();
    state.perch = target;
    if (target === 'monitor' || target === 'desk' || target === 'home') {
      wake();
    } else if (target === 'coffee') {
      // 单次自然蘸咖啡节奏：伸短爪蘸一下 (0.95s) -> 收爪吐舌舔两下 (1.6s) -> 满足眯眼端坐收尾！
      state.catPhase = 'dip';
      catActTimer1 = setTimeout(() => {
        if (state.perch !== 'coffee') return;
        state.catPhase = 'lick';
        render();
        catActTimer2 = setTimeout(() => {
          if (state.perch !== 'coffee') return;
          state.catPhase = 'done';
          render();
        }, 1600);
      }, 950);
    } else if (target === 'mouse') {
      // 认真连拍 3 下鼠标后收手歪头观望
      state.catPhase = 'active';
      catActTimer1 = setTimeout(() => {
        if (state.perch !== 'mouse') return;
        state.catPhase = 'done';
        render();
      }, 2100);
    } else if (target === 'keyboard') {
      // 踩几秒敲出乱码后，心安理得在暖键盘上眯眼趴着休息
      state.catPhase = 'active';
      catActTimer1 = setTimeout(() => {
        if (state.perch !== 'keyboard') return;
        state.catPhase = 'done';
        clearInterval(mashTimer);
        render();
      }, 4600);
    } else if (target === 'lamp') {
      // 3 拍喜剧打翻动画（总长 ~1.6s，清晰看清全过程！）
      if (state.lampPhase === 'tipped') {
        // 如果台灯已经倒着，直接坐旁边装无辜
        scene.dataset.lampPhase = 'tipped';
      } else {
        state.lampPhase = 'aim';
        lampTimer1 = setTimeout(() => {
          if (state.perch !== 'lamp' || !itemVisible('lamp')) return;
          state.lampPhase = 'falling';
          const lp = state.layout.items.lamp;
          bapFx.textContent = t('啪！', 'bap!');
          bapFx.style.left = (((lp.x - 16) / W) * 100).toFixed(2) + '%';
          bapFx.style.top = (((lp.y - 68) / H) * 100).toFixed(2) + '%';
          bapFx.classList.add('show');
          render();
          lampTimer2 = setTimeout(() => {
            bapFx.classList.remove('show');
            if (state.lampPhase === 'falling') {
              state.lampPhase = 'tipped';
              render();
            }
          }, 820);
        }, 680);
      }
    }

    clearInterval(mashTimer);
    const mashEl = $('#cat-mash');
    if (target === 'keyboard' && has('machine')) {
      let i = Math.floor(Math.random() * MASH_STRINGS.length);
      mashEl.textContent = MASH_STRINGS[i];
      mashTimer = setInterval(() => {
        if (state.perch !== 'keyboard' || !has('machine')) { clearInterval(mashTimer); return; }
        i = (i + 1) % MASH_STRINGS.length;
        mashEl.textContent = MASH_STRINGS[i];
      }, 1150);
    } else {
      mashEl.textContent = '';
    }

    if (!announce) return;
    const msgs = {
      monitor: [t('橘猫跳回显示器顶上打盹。', 'Cat hopped back onto the CRT for a nap.'), 'pspsps'],
      keyboard: [t('橘猫一屁股趴在了机械键盘上：jjjjjj;;;asdf', 'Cat flopped right onto the keyboard: jjjjjj;;;asdf'), 'pspsps'],
      coffee: [t('橘猫把爪爪探进 JAVA 咖啡杯蘸水，舔得津津有味。', 'Cat dipped a paw into the JAVA mug and licked it clean.'), 'pspsps'],
      mouse: [t('橘猫正在认真拨弄三模鼠标（DPI 飙升中）。', 'Cat is batting the tri-mode mouse around.'), 'pspsps'],
      lamp: [t('橘猫盯上了 Ruby 红宝石台灯…… 啪！打翻后一脸无辜（点台灯扶正）。', 'Cat eyes the Ruby lamp... Bap! Knocked it over and looks innocent (click lamp to right it).'), 'stand lamp'],
      desk: [t('橘猫跳到 C/C++ 精装书堆上巡视领地。', 'Cat perched on the C/C++ books.'), has('machine') ? 'umount machine' : 'pspsps'],
      home: [has('landscape') ? t('橘猫飘到空位里打盹。', 'Cat drifts into an open spot.') : t('橘猫蜷在 ~ 基线上。', 'Cat curls up on the ~ baseline.'), 'mount ~/world'],
    };
    const [msg, next] = msgs[target] || msgs.home;
    say(msg, next, target === 'lamp');
  }

  function scheduleRoam() {
    clearTimeout(roamTimer);
    if (cfg.catBehavior !== 'playful') return;
    const base = itemVisible('coffee') ? 22000 : 42000;
    roamTimer = setTimeout(() => {
      if (cfg.catBehavior === 'playful' && has('cat') && !state.ro && !state.editing) {
        const spots = availableSpots().filter(s => s !== state.perch);
        if (spots.length) {
          const weighted = spots.filter(s => s !== 'lamp' || (state.lampPhase === 'upright' && Math.random() < 0.35));
          const pool = weighted.length ? weighted : spots;
          setCatPerch(pool[Math.floor(Math.random() * pool.length)], false);
          render();
        }
      }
      scheduleRoam();
    }, base + Math.floor(Math.random() * 14000));
  }

  function moveCat(specific) {
    if (state.ro) return say(t('只读文件系统：橘猫拒绝挪窝。', 'Read-only filesystem: cat refuses to budge.'), 'mount -o rw ~/world', true);
    if (!has('cat')) return say(t('猫还没有挂载。', 'No cat mounted.'), 'mount cat');
    const spots = availableSpots();
    if (specific) {
      const alias = { kb: 'keyboard', keys: 'keyboard', java: 'coffee', mug: 'coffee', ruby: 'lamp', books: 'desk' }[specific] || specific;
      if (spots.includes(alias)) { setCatPerch(alias, true); scheduleRoam(); return; }
      return say(t('橘猫去不了那里（对应物件未放上桌）。', 'Cat cannot go there (target not on desk).'), 'pspsps', true);
    }
    const idx = spots.indexOf(state.perch);
    setCatPerch(spots[(idx + 1) % spots.length], true);
    scheduleRoam();
  }

  function rebuildStep() {
    const order = ['cat', 'landscape', ...OBJECT_IDS];
    const missing = order.find(id => !has(id));
    return missing ? 'mount ' + missing : null;
  }

  function dfReport() {
    const sizes = {
      landscape: '14.8 GiB', garden: '4.8 GiB', studio: '128 MiB',
      machine: '640 KiB', library: state.posts.length + ' notes',
      coffee: '350 mL', lamp: '12 W', cat: '5.2 kg',
      mouse: '78 g', python: '1.8 m', lua: isNight() ? '1 moon' : '0 (day)',
      shell: '1 shell',
    };
    const rows = OBJECT_IDS.filter(has).map(id =>
      ('~/world/' + id).padEnd(19) + (sizes[id] || '4 KiB') +
      (id === 'garden' ? ' (node_modules)' : id === 'cat' ? ' (PID 9)' : '')
    );
    return rows.length ? rows.join('\n') : t('挂载表为空。', 'No volumes mounted.');
  }

  function changeMount(path, on) {
    if (state.ro) return say(t('只读文件系统：先执行 mount -o rw ~/world 解锁。', 'Read-only filesystem. Run mount -o rw ~/world first.'), 'mount -o rw ~/world', true);
    if (path === '-a' || path === '~/world') {
      resetWorld(on);
      return on ? say('Welcome home.', 'umount machine') : say(t('世界已拆空。先请谁回来？', 'World unmounted. Who comes back first?'), 'mount cat');
    }
    if (path === '/') return say('Cannot unmount root. You are standing on it.', 'umount -a', true);

    const raw = path.replace(/^~\/world\//, '').replace(/^~\//, '');
    const id = ALIASES[raw] || raw;
    const catItem = ITEM_MAP.get(id);
    if (catItem && !catItem.core) {
      state.layout.items[id].on = on;
      saveLayout();
      return say(labelOf(id) + (on ? t(' 已挂载到桌面。', ' mounted.') : t(' 已卸载回物品箱。', ' unmounted to inventory.')), 'df -h');
    }

    if (!OBJECT_IDS.includes(id)) return say(t('未知挂载点：', 'Unknown mount: ') + path, 'df -h', true);
    if (!on && id === 'shell') return say(t('设备忙：你正住在桌前这只贝壳里。', 'Device busy: you are inside this shell.'), 'df -h', true);
    if (!on && id === 'machine' && has('cat') && state.perch === 'monitor') {
      wake();
      return say(t('设备忙：橘猫（PID 9）还趴在显示器上。', 'Target busy: cat (PID 9) is sleeping on the CRT.'), 'pspsps', true);
    }

    if (on && has('cat')) {
      if (id === 'machine' && !has('machine')) state.perch = 'monitor';
      if (id === 'studio' && state.perch === 'home') state.perch = 'desk';
    }
    if (id === 'cat') {
      rest();
      state.perch = has('machine') ? 'monitor' : has('studio') ? 'desk' : 'home';
      if (on) wake();
    }
    if (id === 'lamp') { clearLampTimers(); state.lampPhase = 'upright'; }
    if (catItem && on) { state.layout.items[id].on = true; saveLayout(); }
    if (!on) {
      if ((id === 'machine' && (state.perch === 'monitor' || state.perch === 'keyboard')) ||
          (id === 'coffee' && state.perch === 'coffee') ||
          (id === 'mouse' && state.perch === 'mouse') ||
          (id === 'lamp' && state.perch === 'lamp') ||
          (id === 'studio' && ['desk', 'coffee', 'mouse', 'lamp'].includes(state.perch))) {
        clearInterval(mashTimer);
        state.perch = has('machine') && id !== 'machine' ? 'monitor' : has('studio') && id !== 'studio' ? 'desk' : 'home';
      }
    }

    if (on) {
      state.mounted.add(id);
      const next = rebuildStep();
      if (id === 'coffee') return say(t('JVM 预热完成，Java 咖啡已挂载。', 'JVM warmed up. Java mug mounted.'), next || 'df -h');
      return say(next ? labelOf(id) + t('已挂载。', ' mounted.') : 'Welcome home.', next || 'umount machine');
    }
    state.mounted.delete(id);
    if (id === 'coffee') return say(t('OutOfCoffeeError：咖啡因归零，世界慢半拍。', 'OutOfCoffeeError: caffeine 0, everything slows down.'), 'mount java', true);
    if (id === 'lamp') return say(isNight() ? t('Ruby 台灯已卸载，只剩 CRT 绿光和月色。', 'Ruby lamp unmounted. Only CRT glow and moonlight left.') : t('Ruby 台灯已卸载（点窗外太阳切夜间看看）。', 'Ruby lamp unmounted (click sun for night mode).'), 'mount ruby');
    if (id === 'garden') return say(t('node_modules 已卸载，释放 4.8 GiB 空间。', 'node_modules unmounted. Freed 4.8 GiB.'), 'df -h');
    if (id === 'lua') return say(isNight() ? t('Lua 月亮已卸载，窗外只剩繁星。', 'Lua moon unmounted. Only stars remain.') : t('Lua 已卸载（夜间可见差别）。', 'Lua unmounted (visible at night).'), 'mount lua');
    if (id === 'python' || id === 'mouse') {
      const next = !has('mouse') ? 'mount mouse' : !has('machine') ? 'mount machine' : connection() ? 'mouse bt' : 'mouse';
      return say((id === 'python' ? "ModuleNotFoundError: No module named 'cable'\n" : '') + mouseStatus(), next, !!connection());
    }
    if (id === 'machine') return say(t('电脑已卸载，终端还藏在贝壳里。', 'PC gone. The shell still lives in its seashell.'), has('studio') ? 'umount studio' : 'mount machine');
    if (id === 'studio') return say(t('房间已卸载，世界只剩最后一层壳了。要不要干脆全部拆空？', 'Studio unmounted. Ready to unmount everything?'), 'umount -a');
    say(labelOf(id) + t('已卸载。', ' unmounted.'), id === 'cat' ? 'umount -a' : 'mount ' + id);
  }

  // === 事务化整理模式：进编辑先拍快照，支持「保存退出」与「放弃修改」 ===
  let editSnapshot = null;
  function takeEditSnapshot() {
    return {
      layout: JSON.parse(JSON.stringify(state.layout)),
      mounted: [...state.mounted].sort(),
      lampPhase: state.lampPhase,
      perch: state.perch,
    };
  }
  function isEditDirty() {
    if (!editSnapshot) return false;
    return JSON.stringify(state.layout) !== JSON.stringify(editSnapshot.layout) ||
      JSON.stringify([...state.mounted].sort()) !== JSON.stringify(editSnapshot.mounted);
  }
  function setEditing(on) {
    if (on) {
      ensureExpanded();
      if (!state.editing) editSnapshot = takeEditSnapshot();
      state.editing = true;
      closeAllPanels();
    } else {
      finishEditing(true);
      return;
    }
    $('#edit-bar').hidden = false;
    $('#inventory-dock').hidden = false;
    $('#import-row').hidden = true;
    render();
  }
  function finishEditing(save) {
    const dirty = isEditDirty();
    if (!save && editSnapshot) {
      state.layout = JSON.parse(JSON.stringify(editSnapshot.layout));
      state.mounted = new Set(editSnapshot.mounted);
      state.lampPhase = editSnapshot.lampPhase;
      state.perch = editSnapshot.perch;
      if (dirty) showToast(t('已放弃本次修改，恢复到编辑前的书桌', 'Changes discarded — restored previous desk'));
    } else if (save && dirty) {
      saveLayout();
      showToast(t('已保存书桌布局并退出编辑', 'Desk layout saved'));
    }
    editSnapshot = null;
    state.editing = false;
    $('#edit-bar').hidden = true;
    $('#inventory-dock').hidden = true;
    $('#import-row').hidden = true;
    render();
  }

  function tryUnmountMachine(fromEdit = false) {
    if (has('cat') && state.perch === 'monitor') {
      wake();
      showToast(t('设备忙：橘猫（PID 9）还趴在显示器上！先点橘猫 × 卸载，或退出后叫走它', 'Device busy: PID 9 cat is sleeping on the monitor! Unmount or shoo the cat first'));
      render();
      return false;
    }
    state.mounted.delete('machine');
    clearInterval(mashTimer);
    if (state.perch === 'monitor' || state.perch === 'keyboard') {
      state.perch = has('studio') ? 'desk' : 'home';
    }
    if (!fromEdit) saveLayout();
    showToast(t('umount machine · 复古电脑已卸载（可在底部物品箱重新挂载）', 'umount machine · CRT PC unmounted (remount from dock)'));
    render();
    return true;
  }

  function run(raw) {
    const command = raw.trim();
    if (!command) return;
    appendLog('$ ' + command, 'prompt');
    const tokens = command.toLowerCase().split(/\s+/);
    const [verb, arg, ...extra] = tokens;

    if (verb === 'clear') { transcript.textContent = ''; return; }
    if (verb === 'arrange' || verb === 'edit') { setEditing(!state.editing); return; }
    if (verb === 'mount' && arg === '-o' && ['ro', 'rw'].includes(extra[0])) {
      state.ro = extra[0] === 'ro';
      say(state.ro ? t('~/world 已切换为只读挂载。', '~/world remounted read-only.') : t('~/world 已恢复可写挂载。', '~/world remounted read-write.'), state.ro ? 'mount -o rw ~/world' : 'df -h');
      return render();
    }
    if (verb === 'mount') {
      if (!arg) say([...state.mounted].map(id => '~/world/' + id).join('\n') || t('挂载表为空。', 'No mounts.'), state.mounted.size ? 'umount machine' : 'mount cat');
      else changeMount(arg, true);
      return render();
    }
    if (verb === 'umount') {
      if (!arg) say('umount <name> | umount -a', 'umount machine');
      else changeMount(arg, false);
      return render();
    }
    if (verb === 'stand' && (arg === 'lamp' || arg === 'ruby' || !arg)) {
      if (!has('lamp')) say(t('Ruby 台灯尚未挂载。', 'Ruby lamp is not mounted.'), 'mount ruby', true);
      else if (state.lampPhase === 'upright') say(t('Ruby 台灯正稳稳立着。', 'Ruby lamp is already upright.'), 'pspsps lamp');
      else {
        clearLampTimers();
        state.lampPhase = 'upright';
        if (state.perch === 'lamp') state.perch = has('machine') ? 'monitor' : 'desk';
        say(t('已把 Ruby 红宝石台灯扶正。', 'Set the Ruby lamp back upright.'), 'pspsps');
      }
      return render();
    }
    if (verb === 'pspsps') { moveCat(arg); return render(); }
    if (verb === 'df') { say(dfReport(), state.ro ? 'mount -o rw ~/world' : 'mount -o ro ~/world'); return render(); }
    if (verb === 'lsof' || verb === 'ps') { say(has('cat') ? 'PID 9   cat   @ ' + state.perch : t('没有橘猫进程。', 'No cat process.'), has('cat') ? 'pspsps' : 'mount cat'); return render(); }
    if (verb === 'mouse') {
      if (!arg) {
        if (!has('mouse')) say(t('鼠标未挂载。', 'Mouse not mounted.'), 'mount mouse', true);
        else { openPanel('mouse-panel'); say(mouseStatus(), connection() ? 'mouse bt' : 'umount python'); }
      } else if (['usb', 'bt', '2.4g'].includes(arg)) {
        state.mode = arg;
        say(mouseStatus(), arg === '2.4g' && !state.receiver ? 'receiver in' : 'df -h', !!connection());
      }
      return render();
    }
    if (verb === 'receiver' && (arg === 'in' || arg === 'out')) {
      state.receiver = arg === 'in';
      say(mouseStatus(), connection() ? 'mouse bt' : 'df -h', !!connection());
      return render();
    }
    if (verb === 'java') { say(itemVisible('coffee') ? t('openjdk 21 · 350 mL 热咖啡就绪。', 'openjdk 21 · 350 mL hot coffee ready.') : t('java: OutOfCoffeeError。', 'java: OutOfCoffeeError.'), has('coffee') ? 'umount java' : 'mount java', !itemVisible('coffee')); return render(); }
    if (verb === 'ruby' || verb === 'irb') { say(itemVisible('lamp') ? t('ruby 3.4 · 12W 钻石切割红宝石台灯点亮中。', 'ruby 3.4 · 12W faceted ruby lamp glowing.') : t('ruby: 屋里暗下来了。', 'ruby: dark in here.'), has('lamp') ? 'umount ruby' : 'mount ruby', !itemVisible('lamp')); return render(); }
    if (verb === 'python' || verb === 'python3') { say(has('python') ? t('Python 3.14 · 正在当鼠标线搬运数据包。', 'Python 3.14 · carrying mouse packets.') : t('python: 小蛇鼠标线溜走了。', 'python: mouse cable slithered away.'), has('python') ? 'umount python' : 'mount python', !has('python')); return render(); }
    if (verb === 'node' || verb === 'npm') { say(itemVisible('garden') ? t('npm: 已塞入 48,291 个包（4.8 GiB）。', 'npm: 48,291 packages (4.8 GiB) potted.') : t('node: 盆栽已卸载，磁盘清净多了。', 'node: plant unmounted.'), has('garden') ? 'umount node_modules' : 'mount node_modules', !itemVisible('garden')); return render(); }
    if (verb === 'lua') { say(has('lua') ? t('Lua 5.4 · 正在窗外夜空轨道运行。', 'Lua 5.4 · orbiting outside the window.') : 'lua: nil', has('lua') ? 'umount lua' : 'mount lua', !has('lua')); return render(); }
    if (verb === 'b') { say(itemVisible('library') ? t('B 语言 (1969) · 正稳稳垫在 C 和 D 最底下。', 'B (1969) · holding up C and D from the bottom of the stack.') : t('书堆已卸载。', 'Book stack unmounted.'), 'peel', !itemVisible('library')); return render(); }
    if (verb === 'd' || verb === 'dmd') {
      const msg = !itemVisible('library')
        ? t('D 语言还在书堆里没挂载。', 'D is currently unmounted with the books.')
        : state.layout.sticker === 'peeled'
          ? t('dmd 2.110 · 贴纸撕掉后终于堂堂正正露脸了！', 'dmd 2.110 · finally out from under the C++ sticker!')
          : state.layout.sticker === 'straight'
            ? t('dmd: 救命，我又被 C++ 贴纸严严实实盖住了…', 'dmd: help, stuck under a dead-straight C++ label again…')
            : t('dmd: 嘿！我正从歪掉的 C++ 贴纸底下探出半个脑袋（输入 peel 撕掉贴纸）', 'dmd: psst! peeking out under the crooked C++ sticker (run "peel")');
      say(msg, 'peel', !itemVisible('library'));
      return render();
    }
    if (verb === 'c++' || verb === 'cpp' || verb === 'g++') {
      say(t('g++ · 按字母表本来该轮到 D，结果 C 先点了后置自增（点书脊上的贴纸可撕下/贴正）。', 'g++ · D was next in the alphabet, but someone post-incremented C first (click the spine sticker).'), 'peel');
      return render();
    }
    if (verb === 'peel' || verb === 'sticker') {
      if (!itemVisible('library')) say(t('书堆未挂载，先 mount library。', 'Books unmounted—run mount library first.'), 'mount library', true);
      else { cycleSticker(arg && ['crooked', 'peeled', 'straight'].includes(arg) ? arg : null); say(stickerStatusMsg(), 'd'); }
      return render();
    }
    if (verb === 'cats') {
      const list = [];
      if (has('cat')) list.push('PID 9   orange-cat @ ' + state.perch);
      if (itemVisible('calico')) list.push('PID 10  calico-cat @ loaf');
      if (itemVisible('blackcat')) list.push('PID 11  void*-cat  @ stare');
      say(list.length ? list.join('\n') : t('桌上一只猫也没有。', 'No cats mounted.'), 'mount blackcat');
      return render();
    }
    if (verb === 'neofetch' || verb === 'fastfetch') {
      const onDesk = ITEM_CATALOG.filter(it => itemVisible(it.id)).length;
      say([
        `OS:     MountOS 0.2 (${state.ro ? 'ro' : 'rw'}) · Desk Edition`,
        `Theme:  ${isNight() ? t('夜间', 'Night') : t('白天', 'Day')} · Ruby ${itemVisible('lamp') ? (state.lampPhase === 'tipped' ? 'TIPPED' : 'ON') : 'OFF'}`,
        `Mounts: ${state.mounted.size}/${OBJECT_IDS.length} · Props: ${onDesk}/${ITEM_CATALOG.length}`,
        `Cat:    ${has('cat') ? 'PID 9 @ ' + state.perch : 'off'}`,
      ].join('\n'), 'df -h');
      return render();
    }
    if (verb === 'sudo') { say(t('guest 不在 sudoers 中。已向 PID 9（橘猫）汇报。', 'guest is not in sudoers. PID 9 notified.'), 'pspsps', true); return render(); }
    if (verb === 'rm') { say(t('文明一点，这里请用 umount -a。', 'Be civilized—use umount -a here.'), 'umount -a', true); return render(); }
    if (verb === 'help' || verb === 'man') {
      say(t('提示：长按任意物件 0.5 秒进入整理书桌；点太阳/月亮切日夜；命令支持 umount machine · pspsps · stand lamp · mount blackcat · peel · cats',
            'Tip: long-press any item 0.5s to arrange; click sun/moon for day/night; commands: umount machine · pspsps · stand lamp · mount blackcat · peel · cats'), 'umount machine');
      return render();
    }
    say(t('未知命令：', 'Unknown command: ') + command, 'help', true);
    render();
  }

  function syncBannerPanelState() {
    if (!IS_EMBED || !isBanner()) return;
    const anyOpen = ![shellPanel, notesPanel, mousePanel, noteEditor].every(p => p.hidden);
    try { window.parent.postMessage({ type: 'mount-world:panel', open: anyOpen }, '*'); } catch {}
  }

  function openPanel(id) {
    // 手机窄横幅高度不足 240px 时自动展全屏；桌面横幅就地在左侧弹出，绝不擅自劫持全屏！
    if (isBanner() && (window.innerWidth <= 720 || window.innerHeight < 280)) ensureExpanded();
    if (state.editing) setEditing(false);
    for (const p of [shellPanel, notesPanel, mousePanel, noteEditor]) p.hidden = p.id !== id;
    syncBannerPanelState();
  }
  function closeAllPanels() {
    for (const p of [shellPanel, notesPanel, mousePanel, noteEditor]) p.hidden = true;
    syncBannerPanelState();
  }

  function returnToBlog() {
    if (IS_EMBED) {
      try { window.parent.postMessage({ type: 'mount-world:close' }, '*'); } catch {}
      return;
    }
    location.href = isEn() ? '/en/' : '/zh/';
  }

  const STICKER_QUIPS = {
    peeled: {
      zh: [
        '撕下来了！破案了——这本本来叫 D 语言，当年只是 C 抢先点了个后置自增。',
        '纸包不住火，贴纸也盖不住 D。某处的 dmd 编译器正在书脊里默默流泪。',
        '真相大白：B → C → D 才是字母表正统，C++ 只是贴在封面上抢了二十年班。',
      ],
      en: [
        'Peeled off! Case closed—it was D all along; C just post-incremented before D could ship.',
        "You can't hide D forever. Somewhere, dmd is quietly tearing up.",
        'Truth revealed: B → C → D is alphabet canon. C++ just taped over the spine for 20 years.',
      ],
    },
    straight: {
      zh: [
        '强迫症极度舒适：C++ 已严丝合缝贴正！历史被成功篡改，这里从来没有过 D 语言。',
        '贴平了！只要贴纸足够正，C++26 就能假装自己是字母表里的合法公民。',
        '已强行贴正。底下的 D 语言现已被标准委员会标记为“未定义行为”，请勿深究。',
      ],
      en: [
        'OCD satisfied: C++ taped dead straight. History rewritten—there was never a D here.',
        'Flattened! As long as the tape is straight, C++26 can pretend it belongs in the alphabet.',
        'Straightened. The D language underneath is now officially Undefined Behavior.',
      ],
    },
    crooked: {
      zh: [
        '贴纸又自己翘歪了——果然工业胶水也粘不住 C++ 委员会每三年塞进来的新特性。',
        '才刚贴好又歪了！底下的 D 趁你眨眼，又偷偷往外挤出半个肩膀。',
        '斜得让人手痒对吧？这张 C++ 贴纸显然是用 void* 随便强转粘上去的。',
      ],
      en: [
        "It curled crooked again—even industrial glue can't hold every 3-year C++ committee feature.",
        'Crooked already! D waited till you blinked and nudged a shoulder back out.',
        'Maddeningly crooked, right? Clearly stuck on with a reckless void* cast.',
      ],
    },
  };
  const stickerQuipIdx = { peeled: 0, straight: 0, crooked: 0 };

  function stickerHoverHint() {
    const s = state.layout.sticker || 'crooked';
    if (s === 'crooked') return t('这张 C++ 贴纸歪得让人手痒，底下还露着 D 的一角 · 点它撕下来！', 'Maddeningly crooked C++ sticker peeking "D" underneath · click to peel!');
    if (s === 'peeled') return t('破案了，底下真的是 D 语言！· 再点一下把 C++ 贴纸强行贴正', 'Confirmed: it was D all along! · click again to tape C++ dead straight');
    return t('C++ 贴纸贴得严丝合缝（假装无事发生）· 再点一下掀开一角', 'C++ taped dead straight (nothing to see here) · click to curl a corner');
  }

  function stickerStatusMsg() {
    const s = state.layout.sticker || 'crooked';
    const bank = STICKER_QUIPS[s][isEn() ? 'en' : 'zh'];
    const msg = bank[stickerQuipIdx[s] % bank.length];
    stickerQuipIdx[s] = (stickerQuipIdx[s] + 1) % bank.length;
    return msg;
  }

  function cycleSticker(forced = null) {
    const order = ['crooked', 'peeled', 'straight'];
    const cur = state.layout.sticker || 'crooked';
    const next = forced || order[(order.indexOf(cur) + 1) % order.length];
    state.layout.sticker = next;
    if (next === 'peeled') {
      const libEl = propEls.get('library');
      const fly = libEl && libEl.querySelector('.sticker-fly');
      if (fly) { fly.classList.remove('peeling'); void fly.offsetWidth; fly.classList.add('peeling'); }
    }
    saveLayout();
    showToast(stickerStatusMsg(), 6400);
    render();
  }

  const COFFEE_QUIPS_ZH = [
    '☕ 续杯 +1 · JVM 预热完成，本次 GC 暂停 0 ms。',
    '☕ 咕嘟一口热咖啡：世界帧率瞬间丝滑，OutOfCoffeeError 警报解除。',
    '☕ JAVA 咖啡冒出一股热气（想卸载它请长按进整理模式点 ×，或在终端输 umount java）。',
  ];
  const COFFEE_QUIPS_EN = [
    '☕ Refilled! JVM warmed up, 0 ms GC pause.',
    '☕ Hot sip of JAVA—OutOfCoffeeError averted.',
    '☕ Steaming hot (to unmount it, long-press to arrange or run umount java).',
  ];
  const GARDEN_QUIPS_ZH = [
    '🌿 摇了摇 node_modules 盆栽，哗啦掉出 48,291 个间接依赖（4.8 GiB）。',
    '🌿 叶子沙沙响：放心，这次没帮你跑 npm audit fix --force。',
    '🌿 给 node_modules 浇了点水，它又默默多长出 300 MB 的 polyfill。',
  ];
  const GARDEN_QUIPS_EN = [
    '🌿 Shook node_modules—48,291 transitive packages (4.8 GiB) fell out.',
    '🌿 Leaves rustle gently. Relax, nobody ran npm audit fix --force.',
    '🌿 Watered node_modules; it silently grew another 300 MB of polyfills.',
  ];
  const BLACKCAT_QUIPS_ZH = [
    '🐈‍⬛ PID 11 · void* 黑猫：你在凝视深渊，深渊也在等你开罐头。',
    '🐈‍⬛ PID 11 · 黑猫慢悠悠眨了眨金眼：解引用之前请先确认我不是 nullptr。',
    '🐈‍⬛ PID 11 · 黑猫把尾巴卷成了一个完美的 0x00000000。',
  ];
  const BLACKCAT_QUIPS_EN = [
    '🐈‍⬛ PID 11 · void* cat: stare into the abyss and it stares back for treats.',
    '🐈‍⬛ PID 11 · Blinks slow golden eyes: check for nullptr before petting.',
    '🐈‍⬛ PID 11 · Curled its tail into a neat 0x00000000.',
  ];
  const CALICO_QUIPS_ZH = [
    '🐱 PID 10 · 三花团子：呼噜呼噜…（CPU 占用 0.0%，纯享摸鱼态）',
    '🐱 PID 10 · 三花猫翻了个暖烘烘的小身子，继续把书桌当电热毯。',
    '🐱 PID 10 · purr~ 只要我团得够圆，橘猫就抢不走我的地盘。',
  ];
  const CALICO_QUIPS_EN = [
    '🐱 PID 10 · Calico loaf: purrrrr… (0.0% CPU, peak cozy idle)',
    '🐱 PID 10 · Rolls gently and keeps using your desk as a heating pad.',
    '🐱 PID 10 · purr~ Too round to be displaced by PID 9.',
  ];
  const pickQuip = (zh, en) => { const arr = isEn() ? en : zh; return arr[Math.floor(Math.random() * arr.length)]; };
  function pulseProp(id, cls = 'hop') {
    const el = propEls.get(id);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function onPropClick(id) {
    if (state.editing) return;
    const meta = ITEM_MAP.get(id);
    if (!meta || meta.widget) return;
    if (meta.core && !has(id)) { run('mount ' + id); return; }
    switch (id) {
      case 'library':
      case 'floppybox':
        state.hasRemoteUpdate = false;
        if (isBanner() && IS_EMBED) {
          try { window.parent.postMessage({ type: 'mount-world:scroll-posts' }, '*'); } catch {}
          showToast(t('已为你滚动到下方文章列表（点「全屏书桌」可在书桌内翻阅手记）', 'Scrolled to the article shelf below (open Full Desk for inline shelf)'));
          return;
        }
        notesPanel.hidden ? openPanel('notes-panel') : closeAllPanels();
        render();
        return;
      case 'shell':
        shellPanel.hidden ? openPanel('shell-panel') : closeAllPanels();
        render();
        return;
      case 'lamp':
        if (state.lampPhase !== 'upright') { run('stand lamp'); return; }
        state.layout.lampLit = state.layout.lampLit === false ? true : false;
        saveLayout();
        showToast(state.layout.lampLit
          ? t('咔哒！拉动黄铜拉绳，Ruby 红宝石台灯重新亮起', '*click* Pulled the brass chain — Ruby lamp ON')
          : (isNight()
              ? t('咔哒！拉绳关灯——全屋暗下来，只剩 CRT 绿光与窗外月色', '*click* Ruby lamp OFF — CRT glow and moonlight only')
              : t('咔哒！拉绳关灯了（点窗外太阳切夜空看看暗房效果）', '*click* Ruby lamp OFF (click the sun for night mood)')));
        render();
        return;
      case 'garden':
        pulseProp('garden', 'rustle');
        showToast(pickQuip(GARDEN_QUIPS_ZH, GARDEN_QUIPS_EN));
        return;
      case 'coffee':
        pulseProp('coffee', 'hop');
        showToast(pickQuip(COFFEE_QUIPS_ZH, COFFEE_QUIPS_EN));
        return;
      case 'blackcat':
        pulseProp('blackcat', 'hop');
        showToast(pickQuip(BLACKCAT_QUIPS_ZH, BLACKCAT_QUIPS_EN));
        return;
      case 'calico':
        pulseProp('calico', 'hop');
        showToast(pickQuip(CALICO_QUIPS_ZH, CALICO_QUIPS_EN));
        return;
      case 'switch':
        state.layout.switchOn = !state.layout.switchOn;
        saveLayout();
        showToast(state.layout.switchOn ? t('Switch 已开机：像素草原加载中…', 'Nintendo Switch ON — pixel world ready') : t('Switch 已进入休眠待机', 'Nintendo Switch sleeping'));
        render();
        return;
      case 'duck': {
        const list = isEn() ? DUCK_QUOTES_EN : DUCK_QUOTES_ZH;
        const msg = list[Math.floor(Math.random() * list.length)];
        showToast(msg);
        appendLog('🦆 ' + msg);
        return;
      }
      case 'speaker': {
        const el = propEls.get('speaker');
        if (el) { el.classList.remove('pulse-demo'); void el.offsetWidth; el.classList.add('pulse-demo'); }
        showToast(t('复古音箱：播放音乐时会随低音一起律动', 'Retro speaker — pulses gently with your music'));
        return;
      }
      case 'ferris': showToast('🦀 cargo check: 0 errors, 1 borrow-checker hug.'); return;
      case 'cactus': showToast(t('🌵 浇水 +1 · 依然比 node_modules 省 4.8 GiB', '🌵 Watered +1 · still 4.8 GiB lighter than node_modules')); return;
      case 'soda':   showToast(t('🥤 嘶——咔嗒！气泡满格', '🥤 *psssht* Fizzy and ice cold')); return;
      case 'vine-l': showToast(t('🌿 窗边绿萝随风轻轻晃了晃', '🌿 The hanging ivy sways gently')); return;
      case 'vine-r': showToast(t('🌼 小白花藤散出一点淡淡青草味', '🌼 Tiny blossoms sway by the window')); return;
      case 'chime': {
        const el = propEls.get('chime');
        if (el) { el.classList.remove('ringing'); void el.offsetWidth; el.classList.add('ringing'); }
        showToast(t('🎐 叮铃—— 窗外吹过一阵微风', '🎐 *ting-a-ling* A gentle breeze passes'));
        return;
      }
      case 'note':
        $('#note-input').value = state.layout.noteText || '';
        openPanel('note-editor');
        $('#note-input').focus();
        return;
    }
  }

  function hintForProp(id) {
    if (!cfg.showHints) return '';
    if (state.editing) return `${labelOf(id)} · ${t('按住左键拖拽摆放，点右上角 × 收进物品箱', 'Drag to move, click × to store')}`;
    const meta = ITEM_MAP.get(id);
    if (meta && meta.core && !has(id)) return `${labelOf(id)} · ${t('点击重新挂载', 'Click to mount')}`;
    const holdTip = t('（长按 0.5 秒整理摆放）', '(hold 0.5s to arrange)');
    switch (id) {
      case 'clock':  return t('木墙像素挂钟 · 长按 0.5 秒可拖动或收起', 'Wall clock · hold 0.5s to move or hide');
      case 'plaque': return t('木墙小挂牌 · 长按 0.5 秒可拖动或收进物品箱', 'Wood plaque · hold 0.5s to move or hide');
      case 'garden': return t('node_modules 盆栽 (4.8 GiB) · 点击摇晃叶子', 'node_modules plant · click to rustle') + ' ' + holdTip;
      case 'coffee': return t('JAVA 热咖啡 · 点击续杯喝一口', 'JAVA mug · click for a hot sip') + ' ' + holdTip;
      case 'shell':  return t('桌前小贝壳 (Shell) · 点击打开终端', 'Seashell (Shell) · click for terminal');
      case 'lamp':   return state.lampPhase !== 'upright'
        ? t('被打翻的 Ruby 红宝石台灯 · 点击扶正', 'Tipped Ruby lamp · click to right it')
        : (state.layout.lampLit === false
            ? t('Ruby 红宝石台灯（已关灯）· 点击拉绳开灯', 'Ruby lamp (OFF) · click pull-chain to turn on')
            : t('Ruby 红宝石台灯 · 点击拉绳关灯', 'Ruby lamp (ON) · click pull-chain to turn off')) + ' ' + holdTip;
      case 'library':
        if (state.layout.sticker === 'peeled') return t('B / C / D 精装手记（已撕掉 C++ 贴纸！）· 点书堆翻文章，点 D 贴正 C++', 'B / C / D Field Notes (sticker peeled!) · click books to read, click D to stick C++') + ' ' + holdTip;
        if (state.layout.sticker === 'straight') return t('B / C / C++ 精装手记（贴纸已严丝合缝盖住 D）· 点书堆翻文章，点贴纸掀开一角', 'B / C / C++ Field Notes (covering D neatly) · click books to read, click label to curl corner') + ' ' + holdTip;
        return t('精装手记 · 顶本是 D，歪贴着一张 C++ 贴纸（点贴纸可撕下/贴正，点书堆翻文章）', 'Field Notes · a crooked C++ sticker peeks "D" underneath (click sticker to peel, books to read)') + ' ' + holdTip;
      case 'floppybox': return t('软盘收纳盒 · 点击翻阅手记', 'Floppy box · click to browse notes') + ' ' + holdTip;
      case 'switch': return (state.layout.switchOn ? t('Switch 掌机 (开机中) · 点击休眠', 'Switch (ON) · click to sleep') : t('Switch 掌机 (待机) · 点击开机', 'Switch (Sleep) · click to wake')) + ' ' + holdTip;
      case 'duck':   return t('小黄鸭调试器 · 点击聊聊 bug', 'Rubber Duck · click to debug') + ' ' + holdTip;
      case 'speaker':return t('复古桌面音箱 · 跟随音乐轻律动', 'Retro speaker · reacts to audio') + ' ' + holdTip;
      case 'ferris': return t('Rust 小螃蟹手办 · 点击检查借用', 'Ferris crab · click for cargo check') + ' ' + holdTip;
      case 'cactus': return t('开花小仙人掌 · 点击浇水', 'Tiny cactus · click to water') + ' ' + holdTip;
      case 'soda':   return t('薄荷冰汽水 · 点击开罐', 'Mint soda · click to pop open') + ' ' + holdTip;
      case 'vine-l': return t('绿萝垂藤 · 可沿窗顶横梁自由拖动', 'Hanging vine · drag along top beam') + ' ' + holdTip;
      case 'vine-r': return t('小白花垂藤 · 可沿窗顶横梁自由拖动', 'Blossom vine · drag along top beam') + ' ' + holdTip;
      case 'chime':  return t('日式玻璃风铃 · 点击轻摇', 'Glass wind chime · click to ring') + ' ' + holdTip;
      case 'blackcat': return t('PID 11 · void* 黑猫 · 点击对视', 'PID 11 · void* black cat · click to pet') + ' ' + holdTip;
      case 'calico': return t('PID 10 · 三花团子 · 点击听呼噜', 'PID 10 · calico loaf · click to pet') + ' ' + holdTip;
      case 'note':   return (state.layout.noteText ? `📝 ${state.layout.noteText} · ` : '') + t('点击编辑便签', 'Click to edit note') + ' ' + holdTip;
      default: return labelOf(id);
    }
  }

  function hintForFixed(key) {
    if (!cfg.showHints) return '';
    switch (key) {
      case 'orb': return isNight() ? t('Lua 弯月 · 点击切换到清晨', 'Lua Moon · click for day') : t('太阳 · 点击切换到星夜', 'Sun · click for night');
      case 'cat': return t('橘猫 (PID 9) · 点击换下一个调皮动作', 'Orange cat (PID 9) · click for next playful pose');
      case 'screen': return connection() ? t('鼠标已断连 · 点鼠标翻转切蓝牙，或点贝壳开终端', 'Mouse disconnected · flip mouse or click shell') : t('CRT 终端 · 点击打开 MountOS', 'CRT terminal · click to open MountOS');
      case 'drive': return has('landscape') ? t('退盘键 · 点击弹出山水软盘', 'Eject button · click to unmount lake') : t('山水软盘 · 点击插回软驱', 'Lake floppy · click to mount');
      case 'keyboard': return state.perch === 'keyboard' ? t('橘猫正压着键盘 · 点击把它抱回显示器', 'Cat on keyboard · click to lift off') : t('机械键盘 · 点击打开 MountOS 终端', 'Keyboard · click to open MountOS');
      case 'mouse': return t('三模鼠标 · 点击翻转切 USB / 蓝牙 / 2.4G', 'Tri-mode mouse · click to flip');
      default: return '';
    }
  }

  // === 构建所有独立物件与拟物墙面挂牌/挂钟 ===
  const propEls = new Map();
  function ensurePropsDOM() {
    if (propEls.size) return;
    for (const meta of ITEM_CATALOG) {
      const el = document.createElement(meta.widget ? 'div' : 'button');
      if (!meta.widget) el.type = 'button';
      el.className = 'prop' + (meta.widget ? ' widget' : '');
      el.dataset.prop = meta.id;

      if (meta.id === 'coffee') {
        const steam = document.createElement('span');
        steam.className = 'steam';
        steam.setAttribute('aria-hidden', 'true');
        el.appendChild(steam);
      } else if (meta.id === 'library') {
        const stk = document.createElement('span');
        stk.className = 'book-sticker';
        stk.setAttribute('role', 'button');
        stk.setAttribute('tabindex', '0');
        stk.addEventListener('pointerdown', e => { if (!state.editing) e.stopPropagation(); });
        stk.addEventListener('click', e => {
          if (state.editing) return;
          e.stopPropagation();
          cycleSticker();
        });
        stk.addEventListener('mouseenter', () => {
          if (!cfg.showHints || state.editing) return;
          hintPill.textContent = stickerHoverHint();
          hintPill.classList.add('show');
        });
        const fly = document.createElement('span');
        fly.className = 'sticker-fly';
        fly.textContent = 'C++';
        fly.setAttribute('aria-hidden', 'true');
        el.append(stk, fly);
      } else if (meta.id === 'note') {
        const tag = document.createElement('span');
        tag.className = 'note-tag';
        el.appendChild(tag);
      } else if (meta.id === 'clock') {
        el.innerHTML = '<div class="clock-time">00:00</div><div class="clock-sub">---</div>';
      } else if (meta.id === 'plaque') {
        el.innerHTML =
          '<div class="plaque-row">' +
            '<button type="button" class="plaque-btn primary" data-plaque="back"></button>' +
          '</div>' +
          '<div class="plaque-row">' +
            '<button type="button" class="plaque-btn" data-plaque="arrange"></button>' +
            '<button type="button" class="plaque-btn" data-plaque="lang"></button>' +
          '</div>';
        el.addEventListener('click', e => {
          const btn = e.target.closest('[data-plaque]');
          if (!btn) return;
          const act = btn.dataset.plaque;
          if (state.editing) {
            if (act === 'arrange') { e.stopPropagation(); finishEditing(true); }
            return;
          }
          e.stopPropagation();
          if (act === 'back') returnToBlog();
          else if (act === 'arrange') setEditing(true);
          else if (act === 'lang') { cfg.language = isEn() ? 'zh' : 'en'; render(); }
        });
      }

      // 整理模式右上角迷你卸载按钮（图形化 umount，统一收进物品箱！）
      const rm = document.createElement('span');
      rm.className = 'prop-remove';
      rm.textContent = '×';
      rm.addEventListener('pointerdown', e => e.stopPropagation());
      rm.addEventListener('click', e => {
        e.stopPropagation();
        if (!state.editing) return;
        if (meta.core) { state.mounted.delete(meta.id); state.layout.items[meta.id].on = false; }
        else state.layout.items[meta.id].on = false;
        showToast(`umount ${meta.id} · ${labelOf(meta.id)}` + t(' 已卸载回物品箱', ' unmounted to inventory'));
        render();
      });
      el.appendChild(rm);

      el.addEventListener('mouseenter', () => {
        const msg = hintForProp(meta.id);
        if (msg) { hintPill.textContent = msg; hintPill.classList.add('show'); }
      });
      el.addEventListener('mouseleave', () => hintPill.classList.remove('show'));

      attachDragAndLongPress(el, meta);
      propsLayer.appendChild(el);
      propEls.set(meta.id, el);
    }
  }

  // === 长按 0.5s 进入整理模式 + 顺滑 60fps 指针拖拽 ===
  function attachDragAndLongPress(el, meta) {
    let dragging = false, moved = false, suppressClick = false;
    let holdTimer = null, startX = 0, startY = 0, origX = 0, origY = 0, pointerId = null;

    function beginDrag(e) {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origX = state.layout.items[meta.id].x;
      origY = state.layout.items[meta.id].y;
      el.classList.remove('holding');
      el.classList.add('dragging');
      scene.dataset.dragSurface = meta.surface;
      try { el.setPointerCapture(pointerId); } catch {}
    }

    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      if (e.target.classList.contains('prop-remove')) return;
      if (state.editing && e.target.closest('[data-plaque=arrange]')) return;
      if (meta.core && !has(meta.id)) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      suppressClick = false;

      if (state.editing) {
        beginDrag(e);
        e.preventDefault();
        return;
      }

      // 非整理模式：按住左键 480ms 自动进入整理模式并无缝开始拖拽！
      el.classList.add('holding');
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        holdTimer = null;
        suppressClick = true;
        setEditing(true);
        showToast(t('已进入整理模式，拖动摆放或从底部物品箱拿取小物', 'Arrange mode active — drag to place items'));
        beginDrag(e);
      }, 480);
    });

    el.addEventListener('pointermove', e => {
      if (holdTimer && Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
        clearTimeout(holdTimer);
        holdTimer = null;
        el.classList.remove('holding');
      }
      if (!dragging) return;
      const rect = scene.getBoundingClientRect();
      const dx = ((e.clientX - startX) / rect.width) * W;
      const dy = ((e.clientY - startY) / rect.height) * H;
      if (Math.hypot(dx, dy) > 2) moved = true;
      const pos = clampToSurface(meta, origX + dx, origY + dy);
      state.layout.items[meta.id].x = pos.x;
      state.layout.items[meta.id].y = pos.y;
      positionProp(el, meta);
      if (meta.id === 'lamp') updateLampGlow();
      if (['coffee', 'lamp', 'library'].includes(meta.id)) updateCatGeometry();
    });

    const endPointer = e => {
      clearTimeout(holdTimer);
      holdTimer = null;
      el.classList.remove('holding');
      if (!dragging) return;
      dragging = false;
      el.classList.remove('dragging');
      delete scene.dataset.dragSurface;
      try { el.releasePointerCapture(e.pointerId); } catch {}
      if (moved) {
        suppressClick = true;
        if (!state.editing) saveLayout();
      }
    };
    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);

    el.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return; }
      if (state.editing) return;
      onPropClick(meta.id);
    });
  }

  // === 无损 WebP 雪碧合图精准裁剪 helper（全分辨率像素级对齐，0 额外请求） ===
  function applyAtlasFrame(el, name) {
    const atlas = window.ITEMS_ATLAS;
    if (!atlas || !atlas.frames || !atlas.frames[name]) return;
    const [sx, sy, sw, sh] = atlas.frames[name];
    const bw = (atlas.w / sw) * 100;
    const bh = (atlas.h / sh) * 100;
    const px = atlas.w > sw ? (sx / (atlas.w - sw)) * 100 : 0;
    const py = atlas.h > sh ? (sy / (atlas.h - sh)) * 100 : 0;
    el.style.backgroundSize = `${bw.toFixed(4)}% ${bh.toFixed(4)}%`;
    el.style.backgroundPosition = `${px.toFixed(4)}% ${py.toFixed(4)}%`;
  }
  function makeDockThumb(name) {
    const box = document.createElement('span');
    box.className = 'dock-thumb-box';
    const thumb = document.createElement('span');
    thumb.className = 'dock-thumb';
    const atlas = window.ITEMS_ATLAS;
    const f = atlas && atlas.frames && atlas.frames[name];
    if (f) {
      const scale = Math.min(42 / f[2], 32 / f[3]);
      thumb.style.width = Math.max(12, Math.round(f[2] * scale)) + 'px';
      thumb.style.height = Math.max(12, Math.round(f[3] * scale)) + 'px';
      applyAtlasFrame(thumb, name);
    }
    box.appendChild(thumb);
    return box;
  }

  function positionProp(el, meta) {
    const slot = state.layout.items[meta.id];
    const tipped = meta.id === 'lamp' && state.lampPhase === 'tipped' && has('lamp');
    const geom = tipped ? meta.tipped : meta;
    if (!meta.widget) {
      const stk = state.layout.sticker || 'crooked';
      const lampOff = meta.id === 'lamp' && !tipped && state.layout.lampLit === false;
      const sprite = tipped ? 'lamp-tipped'
        : (lampOff ? 'lamp-off'
        : (meta.id === 'switch' && state.layout.switchOn ? 'switch-on'
        : (meta.id === 'library' && stk !== 'crooked' ? `library-${stk}` : meta.id)));
      applyAtlasFrame(el, sprite);
    }
    el.style.left = (((slot.x - geom.ax) / W) * 100).toFixed(3) + '%';
    el.style.top = (((slot.y - geom.ay) / H) * 100).toFixed(3) + '%';
    el.style.width = ((geom.w / W) * 100).toFixed(3) + '%';
    el.style.height = ((geom.h / H) * 100).toFixed(3) + '%';
    const z = meta.id === 'note' ? 272 : meta.surface === 'beam' ? 240 : meta.surface === 'wall' ? (meta.widget ? 225 : 220) : Math.round(slot.y);
    el.style.zIndex = String(z);
  }

  function updateLampGlow() {
    const lp = state.layout.items.lamp;
    const lx = ((lp.x / W) * 100).toFixed(2) + '%';
    const ly = (((lp.y - 60) / H) * 100).toFixed(2) + '%';
    const glow = $('#audio-glow');
    const amb = $('#lamp-ambient');
    glow.style.left = lx; glow.style.top = ly;
    if (amb) { amb.style.left = lx; amb.style.top = ly; }
  }

  function renderPlaque() {
    const el = propEls.get('plaque');
    if (!el) return;
    const backBtn = el.querySelector('[data-plaque=back]');
    const arrBtn = el.querySelector('[data-plaque=arrange]');
    const langBtn = el.querySelector('[data-plaque=lang]');
    const showBack = IS_EMBED || (IS_HTTP && location.pathname.startsWith('/desk'));
    backBtn.parentElement.hidden = !showBack;
    backBtn.textContent = t('← 返回博客', '← Blog');
    backBtn.title = t('返回个人主页', 'Return to blog home');
    arrBtn.textContent = state.editing ? t('保存退出', 'Save') : t('整理书桌', 'Arrange');
    arrBtn.title = state.editing ? t('保存布局并退出整理', 'Save layout & exit') : t('自由拖拽物件与打开物品箱', 'Drag items & open inventory');
    langBtn.textContent = isEn() ? '中文' : 'EN';
    langBtn.title = isEn() ? '切换为中文' : 'Switch to English';
    // 无返回按钮行时挂牌略矮一点更紧凑
    const meta = ITEM_MAP.get('plaque');
    meta.h = showBack ? 46 : 26;
    meta.ay = meta.h;
  }

  function renderDock() {
    const list = $('#dock-list');
    list.textContent = '';
    // 先放两大核心固定挂载点：复古电脑 & 橘猫 (PID 9)，支持整理模式直接挂载/卸载！
    const fixedEntries = [
      { id: 'machine', thumb: 'machine-icon', zh: '复古电脑', en: 'CRT PC' },
      { id: 'cat',     thumb: 'cat-icon',     zh: '橘猫 PID 9', en: 'Cat PID 9' },
    ];
    for (const f of fixedEntries) {
      const on = has(f.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dock-item';
      b.setAttribute('aria-pressed', String(on));
      b.title = (isEn() ? f.en : f.zh) + (on ? t(' · 点击卸载', ' · click to umount') : t(' · 点击挂载', ' · click to mount'));
      const span = document.createElement('span');
      span.textContent = isEn() ? f.en : f.zh;
      b.append(makeDockThumb(f.thumb), span);
      b.addEventListener('click', () => {
        if (f.id === 'machine') {
          if (on) { tryUnmountMachine(true); return; }
          state.mounted.add('machine');
          if (has('cat') && state.perch === 'home') state.perch = 'monitor';
          showToast(t('mount machine · 复古电脑已重新挂载', 'mount machine · CRT PC mounted'));
        } else {
          if (on) {
            state.mounted.delete('cat');
            showToast(t('umount cat · 橘猫（PID 9）已卸载回物品箱', 'umount cat · PID 9 cat unmounted'));
          } else {
            state.mounted.add('cat');
            state.perch = has('machine') ? 'monitor' : has('studio') ? 'desk' : 'home';
            showToast(t('mount cat · 橘猫（PID 9）跳回桌上了！', 'mount cat · PID 9 cat is back!'));
          }
        }
        render();
      });
      list.appendChild(b);
    }

    for (const meta of ITEM_CATALOG) {
      if (meta.id === 'plaque' && document.documentElement.dataset.we === 'true') continue;
      const slot = state.layout.items[meta.id];
      const on = slot.on && (!meta.core || has(meta.id));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dock-item';
      b.setAttribute('aria-pressed', String(on));
      b.title = isEn() ? meta.en : meta.zh;
      const thumb = meta.thumb || (meta.id === 'switch' ? 'switch-on' : meta.id);
      const span = document.createElement('span');
      span.textContent = isEn() ? meta.en : meta.zh;
      b.append(makeDockThumb(thumb), span);
      b.addEventListener('click', () => {
        if (meta.core) {
          if (on) { state.mounted.delete(meta.id); slot.on = false; }
          else { state.mounted.add(meta.id); slot.on = true; }
        } else {
          slot.on = !slot.on;
        }
        render();
      });
      list.appendChild(b);
    }
  }

  function renderNotes() {
    const web = isWebMode();
    $('#notes-title').textContent = state.layout.sticker === 'peeled'
      ? t('B / C / D 精装手记 · Field Notes', 'B / C / D Field Notes · Bookshelf')
      : t('B / C / C++ 精装手记 · Field Notes', 'B / C / C++ Field Notes · Bookshelf');
    $('#sticker-toggle-btn').textContent = state.layout.sticker === 'crooked'
      ? t('撕掉 C++ 贴纸', 'Peel C++ sticker')
      : state.layout.sticker === 'peeled'
        ? t('贴正 C++ 贴纸', 'Stick C++ straight')
        : t('掀开贴纸一角', 'Curl sticker corner');
    $('#notes-arrange-btn').textContent = t('整理书桌', 'Arrange');
    $('#umount-library-btn').textContent = t('卸载书堆', 'Unmount');
    $('#notes-sub').textContent = web
      ? t('点击任意一篇即可直接阅读，或在底部返回博客主页。', 'Click any note to read it directly on the blog.')
      : t('桌面壁纸不支持直接拉起浏览器，点击任意一篇即可复制链接。', 'Wallpapers cannot open browser windows — click Copy to paste into your browser.');
    const list = $('#notes-list');
    list.textContent = '';
    const langPrefix = isEn() ? '/en/posts/' : '/zh/posts/';
    for (const item of state.posts) {
      const info = isEn() ? (item.en || item.zh) : (item.zh || item.en);
      const relUrl = `${langPrefix}${item.slug}/`;
      const fullUrl = `${SITE_BASE}${relUrl}`;
      const row = document.createElement('div');
      row.className = 'note-item';
      row.innerHTML = `<div><div class="note-meta">${item.code || 'NOTE'} · ${item.date || ''}</div><div class="note-title"></div><div class="note-desc"></div></div>`;
      row.querySelector('.note-title').textContent = info.title;
      row.querySelector('.note-desc').textContent = info.desc;
      if (web) {
        const a = document.createElement('a');
        a.className = 'copy-btn';
        a.href = relUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = t('新页阅读 ↗', 'Read ↗');
        row.appendChild(a);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'copy-btn';
        btn.textContent = t('复制链接', 'Copy URL');
        btn.addEventListener('click', () => copyText(fullUrl, t('已复制文章链接', 'Article URL copied')));
        row.appendChild(btn);
      }
      list.appendChild(row);
    }
    $('#sync-badge').textContent = web
      ? t('直连本站文章目录', 'Live site index')
      : (cfg.syncPosts ? (state.syncedAt ? t('已同步 · ', 'Synced · ') + state.syncedAt : t('同步已开启', 'Sync enabled')) : t('纯本地离线目录', 'Offline bundled index'));
    $('#copy-home-btn').textContent = web
      ? (IS_EMBED ? t('← 返回博客首页', '← Back to blog') : t('前往博客首页 →', 'Visit blog home →'))
      : t('复制主站 nieyuanhong.github.io', 'Copy nieyuanhong.github.io');
  }

  function renderMouse() {
    mousePanel.dataset.mode = state.mode;
    mousePanel.toggleAttribute('data-connected', !connection());
    mousePanel.toggleAttribute('data-receiver', state.receiver);
    scene.toggleAttribute('data-receiver', state.receiver && has('machine'));
    scene.toggleAttribute('data-disconnected', !!connection());
    $('#mouse-title').textContent = t('三模鼠标 · 底部开关', 'Tri-mode Mouse · Underside');
    $('#mode-bt-btn').textContent = t('蓝牙', 'Bluetooth');
    $('#mouse-conn').textContent = mouseStatus();
    for (const b of $$('.mode-row button')) b.setAttribute('aria-pressed', String(b.dataset.run === 'mouse ' + state.mode));
    const acc = $('#mouse-accessory');
    if (state.mode === '2.4g') {
      acc.dataset.run = state.receiver ? 'receiver out' : 'receiver in';
      acc.textContent = state.receiver ? t('拔出 2.4G 接收器', 'Remove 2.4G receiver') : t('插入 2.4G 接收器', 'Plug in 2.4G receiver');
    } else {
      acc.dataset.run = has('python') ? 'umount python' : 'mount python';
      acc.textContent = has('python') ? t('拔掉 Python 蛇线', 'Unplug Python cable') : t('接上 Python 蛇线', 'Plug in Python cable');
    }
  }

  function renderPartsGrid() {
    partsGrid.textContent = '';
    for (const obj of OBJECTS) {
      const on = has(obj.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'part-switch';
      b.setAttribute('aria-pressed', String(on));
      b.dataset.run = (on ? 'umount ' : 'mount ') + obj.id;
      b.textContent = isEn() ? obj.en : obj.zh;
      partsGrid.appendChild(b);
    }
  }

  function render() {
    ensurePropsDOM();
    renderPlaque();
    updateClockText();

    $('#mount-total').textContent = `${state.mounted.size}/${OBJECT_IDS.length}`;
    $('#arrange-open-btn').textContent = t('整理书桌', 'Arrange');
    $('#mounts-toggle').textContent = t('挂载表', 'Mounts');
    $('#restore-all').textContent = t('全部恢复', 'Restore');
    $('#umount-all-btn').textContent = t('全部卸载', 'Unmount all');
    $('#flip-mouse-btn').textContent = t('翻转鼠标', 'Flip mouse');
    $('#ro-toggle-btn').textContent = state.ro ? t('解锁可写 (rw)', 'Remount rw') : t('只读锁 (ro)', 'Lock ro');
    $('#ro-toggle-btn').dataset.run = state.ro ? 'mount -o rw ~/world' : 'mount -o ro ~/world';
    cmdInput.placeholder = t('点击按钮或输入命令…', 'Click buttons or type…');

    $('#edit-label').textContent = t('整理模式 · 拖拽摆放，点 × 卸载，从下方物品箱挂载（支持保存或放弃）', 'Arrange · drag to move, × to umount, dock to mount');
    $('#share-layout-btn').textContent = isWebMode() ? t('复制分享链接', 'Share URL') : t('复制布局码', 'Copy Code');
    $('#import-toggle-btn').textContent = t('导入布局', 'Import');
    $('#reset-layout-btn').textContent = t('恢复默认', 'Reset');
    $('#edit-cancel-btn').textContent = t('放弃修改', 'Discard');
    $('#edit-done-btn').textContent = t('保存退出', 'Save & Exit');
    $('#import-input').placeholder = t('粘贴分享链接或布局短码', 'Paste share URL or layout code');
    $('#import-apply-btn').textContent = t('应用', 'Apply');
    $('#note-ed-title').textContent = t('木墙小便签', 'Wall Sticky Note');
    $('#note-input').placeholder = t('写一句今日提醒或心情…', 'Write a short reminder…');
    $('#note-save-btn').textContent = t('贴上', 'Pin');

    $('#shared-banner').hidden = !state.viewingShared || state.editing;
    $('#shared-text').textContent = t('正在查看朋友分享的书桌布局', 'Viewing a shared desk layout');
    $('#shared-keep-btn').textContent = t('存为我的布局', 'Save as mine');
    $('#shared-mine-btn').textContent = t('切回我的书桌', 'Back to mine');

    const lampOn = itemVisible('lamp') && state.layout.lampLit !== false;
    stage.toggleAttribute('data-noroom', !has('studio'));
    stage.toggleAttribute('data-nolamp', !lampOn);
    stage.toggleAttribute('data-empty', !has('landscape'));
    scene.dataset.perch = has('cat') ? state.perch : '';
    scene.dataset.catPhase = state.catPhase;
    scene.dataset.lampPhase = lampOn ? state.lampPhase : 'upright';
    scene.toggleAttribute('data-editing', state.editing);
    scene.toggleAttribute('data-empty', !has('landscape'));
    scene.toggleAttribute('data-nopc', !has('machine'));
    scene.toggleAttribute('data-noroom', !has('studio'));
    scene.toggleAttribute('data-nolamp', !lampOn);
    scene.toggleAttribute('data-decaf', !itemVisible('coffee'));

    for (const layer of $$('.layer')) {
      const part = layer.dataset.part;
      let visible = has(part);
      if (part === 'landscape') visible = visible || has('studio');
      if (part === 'grid') visible = has('studio');
      if (part === 'decor-top') visible = cfg.showDecor && has('studio');
      if (part === 'cable') visible = has('machine') && has('mouse') && has('python') && state.mode === 'usb';
      layer.toggleAttribute('data-off', !visible);
    }

    for (const meta of ITEM_CATALOG) {
      const el = propEls.get(meta.id);
      const slot = state.layout.items[meta.id];
      const vis = itemVisible(meta.id);
      const rm = el.querySelector('.prop-remove');
      if (rm) rm.title = t('卸载回物品箱 (umount)', 'Unmount to inventory');
      if (meta.core && slot.on && !has(meta.id)) {
        el.hidden = false;
        el.setAttribute('data-unmounted', '');
        positionProp(el, meta);
      } else if (vis) {
        el.hidden = false;
        el.removeAttribute('data-unmounted');
        positionProp(el, meta);
        if (meta.id === 'note') el.querySelector('.note-tag').textContent = state.layout.noteText || '';
      } else {
        el.hidden = true;
      }
    }

    $('#sky-orb').hidden = !has('landscape') || (isNight() && !has('lua'));
    catBtn.hidden = !has('cat');
    $('#mouse-btn').hidden = !has('mouse');
    for (const b of $$('.drive,.screen,.keyboard')) b.hidden = !has('machine');

    const emptyWorld = state.mounted.size === 0;
    const needShellRescue = !emptyWorld && !has('machine');
    const rescueBtn = $('#void-rescue');
    rescueBtn.hidden = (!emptyWorld && !needShellRescue) || !shellPanel.hidden || state.editing;
    $('#void-rescue-text').textContent = emptyWorld
      ? 'mount ~/world'
      : t('打开贝壳终端 (Shell)', 'Open Shell Terminal');
    $('#new-post-dot').hidden = !state.hasRemoteUpdate || !has('machine');

    updateLampGlow();
    updateCatGeometry();
    renderMouse();
    renderPartsGrid();
    renderNotes();
    if (state.editing) renderDock();
  }

  async function maybeSyncPosts() {
    if (!cfg.syncPosts) return;
    try {
      const res = await fetch(FEED_URL, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data) || !data.length) return;
      const known = new Set(DEFAULT_POSTS.map(p => p.slug));
      state.posts = data;
      state.hasRemoteUpdate = data.some(p => p.slug && !known.has(p.slug));
      const now = new Date();
      state.syncedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      render();
    } catch {}
  }

  // === 事件绑定 ===
  // 长按桌面/固定热区（如电脑屏幕、键盘、软驱等）0.5 秒也可进整理模式，且松手后绝不误触发点击弹出控制台！
  let sceneHoldTimer = null, sceneHoldX = 0, sceneHoldY = 0, sceneHoldEl = null;
  let suppressNextSceneClick = false;
  function cancelSceneHold() {
    clearTimeout(sceneHoldTimer);
    sceneHoldTimer = null;
    if (sceneHoldEl) { sceneHoldEl.classList.remove('holding'); sceneHoldEl = null; }
  }
  scene.addEventListener('pointerdown', e => {
    if (e.button !== 0 || state.editing) return;
    if (e.target.closest('.prop')) return; // 可拖物件由 attachDragAndLongPress 独立处理
    suppressNextSceneClick = false;
    sceneHoldX = e.clientX;
    sceneHoldY = e.clientY;
    sceneHoldEl = e.target.closest('.hotspot');
    if (sceneHoldEl) sceneHoldEl.classList.add('holding');
    clearTimeout(sceneHoldTimer);
    sceneHoldTimer = setTimeout(() => {
      cancelSceneHold();
      suppressNextSceneClick = true;
      setEditing(true);
      showToast(t('已进入整理模式，拖动可移动物件或从底部物品箱拿取小物', 'Arrange mode active — drag items or pick from inventory'));
    }, 480);
  });
  scene.addEventListener('pointermove', e => {
    if (sceneHoldTimer && Math.hypot(e.clientX - sceneHoldX, e.clientY - sceneHoldY) > 6) cancelSceneHold();
  });
  scene.addEventListener('pointerup', () => {
    cancelSceneHold();
    if (suppressNextSceneClick) setTimeout(() => { suppressNextSceneClick = false; }, 120);
  });
  scene.addEventListener('pointercancel', cancelSceneHold);
  scene.addEventListener('click', e => {
    if (suppressNextSceneClick) {
      suppressNextSceneClick = false;
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  scene.addEventListener('contextmenu', e => {
    if (e.target.closest('.prop,.hotspot')) e.preventDefault();
  });

  for (const el of $$('.hotspot')) {
    el.addEventListener('mouseenter', () => {
      const msg = hintForFixed(el.dataset.key);
      if (msg) { hintPill.textContent = msg; hintPill.classList.add('show'); }
    });
    el.addEventListener('mouseleave', () => hintPill.classList.remove('show'));
  }

  $('#sky-orb').addEventListener('click', () => { if (!state.editing) toggleDayNight(); });
  catBtn.addEventListener('click', () => { if (!state.editing) run('pspsps'); });
  $('#drive-btn').addEventListener('click', () => { if (!state.editing) run(has('landscape') ? 'umount landscape' : 'mount landscape'); });
  $('#mouse-btn').addEventListener('click', () => {
    if (state.editing) return;
    mousePanel.hidden ? openPanel('mouse-panel') : closeAllPanels();
  });
  $('#screen-btn').addEventListener('click', () => {
    if (state.editing) return;
    if (connection()) { openPanel('mouse-panel'); showToast(t('鼠标已断连，翻过来切到蓝牙即可恢复', 'Mouse disconnected — flip it to Bluetooth')); return; }
    shellPanel.hidden ? openPanel('shell-panel') : closeAllPanels();
  });
  $('#kbd-btn').addEventListener('click', () => {
    if (state.editing) return;
    if (has('cat') && state.perch === 'keyboard') {
      setCatPerch('monitor', true);
      showToast(t('已把橘猫从键盘上抱回显示器顶', 'Gently lifted PID 9 off the keyboard'));
      render();
      return;
    }
    shellPanel.hidden ? openPanel('shell-panel') : closeAllPanels();
  });
  $('#void-rescue').addEventListener('click', () => {
    if (state.mounted.size === 0) run('mount ~/world');
    else { openPanel('shell-panel'); render(); }
  });

  for (const b of $$('.close-btn')) {
    b.addEventListener('click', () => { const target = $('#' + b.dataset.close); if (target) target.hidden = true; syncBannerPanelState(); render(); });
  }

  $('#pc-remove-btn').title = t('卸载复古电脑 (umount machine)', 'Unmount CRT PC');
  $('#pc-remove-btn').addEventListener('pointerdown', e => e.stopPropagation());
  $('#pc-remove-btn').addEventListener('click', e => {
    e.stopPropagation();
    if (state.editing) tryUnmountMachine(true);
  });
  $('#cat-remove-btn').title = t('卸载橘猫 PID 9 (umount cat)', 'Unmount PID 9 cat');
  $('#cat-remove-btn').addEventListener('pointerdown', e => e.stopPropagation());
  $('#cat-remove-btn').addEventListener('click', e => {
    e.stopPropagation();
    if (!state.editing) return;
    state.mounted.delete('cat');
    showToast(t('umount cat · 橘猫（PID 9）已卸载回物品箱', 'umount cat · PID 9 cat unmounted'));
    render();
  });
  // 整理模式下点击画布空白处：若无改动直接退出；若有改动则温和提示选择保存或放弃，防止误丢/误存
  scene.addEventListener('click', e => {
    if (!state.editing) return;
    if (e.target.closest('.prop,.fixed-remove,.cat,.screen')) return;
    if (!isEditDirty()) finishEditing(false);
    else showToast(t('有未保存的改动：点上方「保存退出」保存，或「放弃修改」撤销', 'Unsaved changes: click "Save & Exit" or "Discard" above'));
  });

  $('#arrange-open-btn').addEventListener('click', () => setEditing(true));
  $('#sticker-toggle-btn').addEventListener('click', () => cycleSticker());
  $('#notes-arrange-btn').addEventListener('click', () => setEditing(true));
  $('#edit-cancel-btn').addEventListener('click', () => finishEditing(false));
  $('#edit-done-btn').addEventListener('click', () => finishEditing(true));

  $('#share-layout-btn').addEventListener('click', () => {
    if (isWebMode()) {
      const url = buildShareUrl();
      copyText(url, t('已复制一键分享链接，发给朋友点开就能看到你的书桌！', 'Shareable desk URL copied!'));
    } else {
      copyText('MW2:' + encodeCompactCode(), t('已复制布局短码，发给朋友粘贴导入即可！', 'Layout code copied!'));
    }
  });
  $('#import-toggle-btn').addEventListener('click', () => {
    $('#import-row').hidden = !$('#import-row').hidden;
    if (!$('#import-row').hidden) $('#import-input').focus();
  });
  $('#import-row').addEventListener('submit', e => {
    e.preventDefault();
    const res = decodeAnyLayout($('#import-input').value);
    if (res) {
      state.layout = res.layout;
      state.viewingShared = false;
      if (res.theme) { cfg.themeMode = res.theme; applyTheme(); }
      saveLayout();
      $('#import-input').value = '';
      $('#import-row').hidden = true;
      showToast(t('已导入并保存书桌布局！', 'Desk layout imported!'));
      render();
    } else {
      showToast(t('链接或布局码格式无效', 'Invalid share URL or layout code'));
    }
  });
  $('#reset-layout-btn').addEventListener('click', () => {
    state.layout = defaultLayout();
    state.mounted = new Set(OBJECT_IDS);
    state.lampPhase = 'upright';
    state.viewingShared = false;
    if (!state.editing) saveLayout();
    showToast(t('已恢复默认书桌预览（点「保存退出」生效，或「放弃修改」撤销）', 'Default desk previewed (Save to keep, Discard to revert)'));
    render();
  });

  $('#shared-keep-btn').addEventListener('click', () => {
    state.viewingShared = false;
    saveLayout();
    showToast(t('已保存为你的专属书桌布局！', 'Saved as your desk layout!'));
    render();
  });
  $('#shared-mine-btn').addEventListener('click', () => {
    state.viewingShared = false;
    state.layout = loadLayout();
    showToast(t('已切回你自己的书桌', 'Restored your own desk'));
    render();
  });

  $('#note-form').addEventListener('submit', e => {
    e.preventDefault();
    state.layout.noteText = $('#note-input').value.trim().slice(0, 48);
    saveLayout();
    noteEditor.hidden = true;
    syncBannerPanelState();
    showToast(t('便签已贴在木墙上', 'Sticky note pinned'));
    render();
  });

  $('#mounts-toggle').addEventListener('click', () => {
    const show = $('#mounts-body').hidden;
    $('#mounts-toggle').setAttribute('aria-expanded', String(show));
    $('#mounts-body').hidden = !show;
    $('#mount-total').hidden = !show;
    $('#console-body').hidden = show;
    $('#shell-panel .panel-title').hidden = show;
  });
  $('#restore-all').addEventListener('click', () => run('mount ~/world'));
  $('#copy-home-btn').addEventListener('click', () => {
    if (isWebMode()) returnToBlog();
    else copyText(SITE_BASE + '/', t('已复制主站网址', 'Site URL copied'));
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-run]');
    if (!btn) return;
    const cmd = btn.dataset.run;
    if (cmd === 'umount library') notesPanel.hidden = true;
    run(cmd);
  });

  $('#cmd-form').addEventListener('submit', e => {
    e.preventDefault();
    const val = cmdInput.value.trim();
    if (!val) return;
    history.push(val);
    histIdx = history.length;
    cmdInput.value = '';
    run(val);
  });
  cmdInput.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && histIdx > 0) { e.preventDefault(); cmdInput.value = history[--histIdx]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); cmdInput.value = ++histIdx < history.length ? history[histIdx] : ''; }
    else if (e.key === 'Escape') { closeAllPanels(); render(); }
  });

  window.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'Escape') {
      const anyOpen = ![shellPanel, notesPanel, mousePanel, noteEditor].every(p => p.hidden);
      if (state.editing) finishEditing(false);
      else if (anyOpen) { closeAllPanels(); render(); }
      else if (IS_EMBED) returnToBlog();
    }
  });

  // === Wallpaper Engine 属性与音频桥接 ===
  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      document.documentElement.dataset.we = 'true';
      if (props.thememode) cfg.themeMode = props.thememode.value || 'auto';
      if (props.language) cfg.language = props.language.value || 'auto';
      if (props.catbehavior) { cfg.catBehavior = props.catbehavior.value || 'playful'; scheduleRoam(); }
      if (props.showclock) cfg.showClock = !!props.showclock.value;
      if (props.showdecor) cfg.showDecor = !!props.showdecor.value;
      if (props.showhints) cfg.showHints = !!props.showhints.value;
      if (props.audioreactive) {
        cfg.audioReactive = !!props.audioreactive.value;
        if (!cfg.audioReactive) document.documentElement.style.setProperty('--audio', '0');
      }
      if (props.syncposts) {
        cfg.syncPosts = !!props.syncposts.value;
        if (cfg.syncPosts) maybeSyncPosts();
        else { state.hasRemoteUpdate = false; state.posts = DEFAULT_POSTS.slice(); }
      }
      applyTheme();
      updateClockText();
      render();
    },
  };

  if (typeof window.wallpaperRegisterAudioListener === 'function') {
    document.documentElement.dataset.we = 'true';
    let smooth = 0;
    window.wallpaperRegisterAudioListener(arr => {
      if (!cfg.audioReactive || !arr || arr.length < 16) return;
      let bass = 0;
      for (let i = 0; i < 12; i++) bass += (arr[i] || 0) + (arr[64 + i] || 0);
      smooth = smooth * 0.82 + Math.min(1, bass / 10) * 0.18;
      document.documentElement.style.setProperty('--audio', smooth.toFixed(3));
    });
  }

  // === 父页面消息桥接（支持首页横幅 <-> 全屏书桌无感展开/收起、主题实时同步） ===
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'mount-world:theme' && (d.theme === 'day' || d.theme === 'night')) {
      cfg.themeMode = d.theme;
      applyTheme();
      render();
    } else if (d.type === 'mount-world:open-shell') {
      shellPanel.hidden ? openPanel('shell-panel') : closeAllPanels();
      render();
    } else if (d.type === 'mount-world:mode') {
      if (d.banner) {
        if (state.editing) finishEditing(false);
        closeAllPanels();
        document.documentElement.dataset.banner = '1';
      } else {
        delete document.documentElement.dataset.banner;
        if (d.openShell) openPanel('shell-panel');
        if (d.edit) setEditing(true);
      }
      render();
    }
  });

  // === 初始化 + 读取 URL / Hash 参数（支持 ?d= 或 #d= 分享布局直达！） ===
  applyTheme();
  say(t('提示：长按任意物件或屏幕 0.5 秒可整理书桌；点太阳/月亮切日夜；试着先卸载电脑看看？',
        'Tip: hold any item 0.5s to arrange; click sun/moon for day/night; try umount machine!'), 'umount machine');

  const hParams = new URLSearchParams(location.hash.replace(/^#/, ''));
  const qParams = new URLSearchParams(location.search);
  const pickParam = k => hParams.get(k) || qParams.get(k);

  if (pickParam('banner') === '1') document.documentElement.dataset.banner = '1';
  const langP = pickParam('lang');
  if (langP === 'zh' || langP === 'en') cfg.language = langP;
  const themeP = pickParam('theme');
  if (themeP === 'day' || themeP === 'night') { cfg.themeMode = themeP; applyTheme(); }

  const sharedCode = pickParam('d');
  if (sharedCode) {
    const parsed = decodeAnyLayout(sharedCode);
    if (parsed) {
      state.layout = parsed.layout;
      state.viewingShared = true;
      if (parsed.theme && !themeP) { cfg.themeMode = parsed.theme; applyTheme(); }
    }
  } else if (pickParam('showcase') === '1') {
    for (const id of ['switch', 'duck', 'speaker', 'ferris', 'cactus', 'soda', 'note', 'blackcat', 'calico']) state.layout.items[id].on = true;
  }
  if (pickParam('lamp') === 'off') state.layout.lampLit = false;
  if (pickParam('edit') === '1') setEditing(true);
  if (pickParam('empty') === '1') state.mounted.delete('landscape');
  const stkP = pickParam('sticker');
  if (stkP && ['crooked', 'peeled', 'straight'].includes(stkP)) state.layout.sticker = stkP;
  if (pickParam('cat')) setCatPerch(pickParam('cat'), false);
  if (pickParam('panel') === 'shell') openPanel('shell-panel');
  if (pickParam('toast') === 'demo') showToast(t('撕下来了！破案了——这本本来叫 D 语言，当年只是 C 抢先点了个后置自增。', 'Peeled off! Case closed—it was D all along.'), 60000);

  render();
  requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.add('ready')));
  if (isWebMode() && location.pathname.startsWith('/desk')) {
    cfg.syncPosts = true;
    maybeSyncPosts();
  }
  scheduleRoam();
  setInterval(updateClockText, 15000);
})();
