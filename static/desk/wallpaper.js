// mount ~/world — Wallpaper Engine 交互像素壁纸引擎（含自由摆放 + 物品箱 + 活泼橘猫动态追踪）
// 默认 100% 本地离线运行；仅在用户主动勾选同步选项时才请求 nieyuanhong.github.io/zh/index.json。
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const SITE_BASE = 'https://nieyuanhong.github.io';
  const IS_HTTP = location.protocol === 'http:' || location.protocol === 'https:';
  const IS_EMBED = window.parent !== window;
  const FEED_URL = IS_HTTP ? '/zh/index.json' : SITE_BASE + '/zh/index.json';
  const LAYOUT_KEY = 'mount-world-wp:layout:v1';
  const W = 640, H = 360;
  const isWebMode = () => IS_HTTP && document.documentElement.dataset.we !== 'true';

  // 独立精灵元数据（与 art/items/manifest.json 精确同步）
  const ITEM_CATALOG = [
    // 核心桌面物件（默认全部在桌上）
    { id: 'garden',    core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 70,  h: 66,  ax: 33, ay: 62, dx: 239, dy: 232, zh: 'node_modules', en: 'node_modules' },
    { id: 'coffee',    core: true,  defaultOn: true,  surface: 'desk',         w: 60,  h: 50,  ax: 33, ay: 44, dx: 291, dy: 280, zh: 'Java 咖啡',    en: 'Java Mug' },
    { id: 'shell',     core: true,  defaultOn: true,  surface: 'desk-or-sill', w: 30,  h: 22,  ax: 14, ay: 18, dx: 316, dy: 306, zh: '小贝壳',       en: 'Shell' },
    { id: 'lamp',      core: true,  defaultOn: true,  surface: 'desk',         w: 134, h: 144, ax: 72, ay: 128,dx: 578, dy: 262, zh: 'Ruby 台灯',    en: 'Ruby Lamp',
      tipped: { w: 196, h: 116, ax: 158, ay: 72 } },
    { id: 'library',   core: true,  defaultOn: true,  surface: 'desk',         w: 82,  h: 44,  ax: 40, ay: 38, dx: 584, dy: 304, zh: '精装书堆',     en: 'Books' },
    { id: 'floppybox', core: false, defaultOn: true,  surface: 'desk',         w: 98,  h: 46,  ax: 44, ay: 42, dx: 154, dy: 282, zh: '软盘盒',       en: 'Floppy Box' },
    // 仓库精选小物（含 Nintendo Switch，默认收纳在物品箱里，随时点击拿上桌！）
    { id: 'switch',    core: false, defaultOn: false, surface: 'desk',         w: 78,  h: 46,  ax: 39, ay: 41, dx: 210, dy: 294, zh: 'Switch 掌机',  en: 'Switch' },
    { id: 'duck',      core: false, defaultOn: false, surface: 'desk-or-sill', w: 34,  h: 34,  ax: 17, ay: 30, dx: 82,  dy: 286, zh: '小黄鸭',       en: 'Rubber Duck' },
    { id: 'speaker',   core: false, defaultOn: false, surface: 'desk',         w: 42,  h: 52,  ax: 21, ay: 48, dx: 56,  dy: 274, zh: '复古音箱',     en: 'Speaker' },
    { id: 'ferris',    core: false, defaultOn: false, surface: 'desk-or-sill', w: 38,  h: 30,  ax: 19, ay: 27, dx: 132, dy: 232, zh: 'Rust 螃蟹',    en: 'Ferris' },
    { id: 'cactus',    core: false, defaultOn: false, surface: 'desk-or-sill', w: 32,  h: 40,  ax: 16, ay: 36, dx: 86,  dy: 232, zh: '小仙人掌',     en: 'Cactus' },
    { id: 'soda',      core: false, defaultOn: false, surface: 'desk',         w: 24,  h: 34,  ax: 12, ay: 30, dx: 108, dy: 298, zh: '冰汽水',       en: 'Mint Soda' },
    { id: 'note',      core: false, defaultOn: false, surface: 'wall',         w: 44,  h: 44,  ax: 22, ay: 40, dx: 578, dy: 126, zh: '木墙便签',     en: 'Wall Note' },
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
    { id: 'library',   zh: '文章库', en: 'Books' },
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
    ns: 'switch', rust: 'ferris',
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
    for (const it of ITEM_CATALOG) {
      items[it.id] = { x: it.dx, y: it.dy, on: it.defaultOn };
    }
    return { items, switchOn: true, noteText: 'ship small.' };
  }

  function loadLayout() {
    const base = defaultLayout();
    try {
      const raw = localStorage.getItem(LAYOUT_KEY);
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
      if (typeof saved.noteText === 'string') base.noteText = saved.noteText.slice(0, 48);
    } catch {}
    return base;
  }

  function saveLayout() {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(state.layout));
    } catch {}
  }

  const state = {
    mounted: new Set(OBJECT_IDS),
    perch: 'monitor',
    lampTipped: false,
    editing: false,
    mode: 'usb',
    receiver: false,
    ro: false,
    layout: loadLayout(),
    posts: DEFAULT_POSTS.slice(),
    hasRemoteUpdate: false,
    syncedAt: '',
  };

  let napTimer = null, bapTimer = null, mashTimer = null, roamTimer = null, toastTimer = null;
  let history = [], histIdx = 0;

  const scene = $('#scene');
  const stage = $('#stage');
  const propsLayer = $('#props-layer');
  const catBtn = $('#cat-btn');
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
    if (meta.core) return has(id);
    if (id === 'floppybox') return cfg.showDecor && has('studio');
    return has('studio') || state.editing;
  };

  function applyTheme() {
    let night;
    if (cfg.themeMode === 'night') night = true;
    else if (cfg.themeMode === 'day') night = false;
    else { const h = new Date().getHours(); night = h >= 19 || h < 6; }
    document.documentElement.dataset.theme = night ? 'night' : 'day';
  }

  function updateClock() {
    const now = new Date();
    $('#clock-time').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const daysZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const daysEn = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    $('#clock-date').textContent = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${isEn() ? daysEn[now.getDay()] : daysZh[now.getDay()]}`;
    $('#clock-mounts').textContent = `${state.mounted.size}/${OBJECT_IDS.length}`;
    if (cfg.themeMode === 'auto') applyTheme();
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  function copyText(text, customMsg) {
    const done = () => showToast(customMsg || t('已复制链接，可粘贴到浏览器打开', 'Link copied — paste into your browser'));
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

  // === 布局短分享码编解码 ===
  function encodeShareCode() {
    const compact = {};
    for (const it of ITEM_CATALOG) {
      const s = state.layout.items[it.id];
      compact[it.id] = [Math.round(s.x), Math.round(s.y), s.on ? 1 : 0];
    }
    const json = JSON.stringify({ i: compact, s: state.layout.switchOn ? 1 : 0, n: state.layout.noteText });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return 'MW1:' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeShareCode(code) {
    const clean = code.trim();
    if (!clean.startsWith('MW1:')) return false;
    try {
      const b64 = clean.slice(4).replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
      const data = JSON.parse(new TextDecoder().decode(bytes));
      if (!data || !data.i) return false;
      for (const it of ITEM_CATALOG) {
        const arr = data.i[it.id];
        if (Array.isArray(arr) && arr.length >= 3) {
          const pos = clampToSurface(it, Number(arr[0]) || it.dx, Number(arr[1]) || it.dy);
          state.layout.items[it.id] = { x: pos.x, y: pos.y, on: !!arr[2] };
        }
      }
      if (typeof data.s !== 'undefined') state.layout.switchOn = !!data.s;
      if (typeof data.n === 'string') state.layout.noteText = data.n.slice(0, 48);
      saveLayout();
      render();
      return true;
    } catch {
      return false;
    }
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function clampToSurface(meta, x, y) {
    if (!has('studio')) {
      return { x: Math.round(clamp(x, 30, W - 30)), y: Math.round(clamp(y, 44, H - 30)) };
    }
    if (meta.surface === 'wall') {
      return { x: Math.round(clamp(x, 534, 622)), y: Math.round(clamp(y, 110, 224)) };
    }
    if (meta.surface === 'sill') {
      return { x: Math.round(clamp(x, 38, 496)), y: 232 };
    }
    if (meta.surface === 'desk-or-sill' && y < 245) {
      return { x: Math.round(clamp(x, 38, 496)), y: 232 };
    }
    return { x: Math.round(clamp(x, 36, 606)), y: Math.round(clamp(y, 252, 310)) };
  }

  // === 动态计算橘猫坐标（跟随咖啡杯 / 台灯 / 书堆的新摆放位置！） ===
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
      w = 17.50; h = 23.33;
      if (cf.x >= 106) {
        left = ((cf.x - 88) / W) * 100;
      } else {
        // 咖啡被拖到最左边时，橘猫自动翻到右边往左伸爪！
        catBtn.setAttribute('data-flip', '');
        left = ((cf.x - 24) / W) * 100;
      }
      top = ((cf.y - 77) / H) * 100;
    } else if (state.perch === 'lamp') {
      const lp = state.layout.items.lamp;
      w = 15.00; h = 23.33;
      const cx = clamp(lp.x - 36, 8, W - 96);
      left = (cx / W) * 100;
      top = ((lp.y - 88) / H) * 100;
    } else if (state.perch === 'desk') {
      w = 15.20; h = 18.40;
      if (itemVisible('library')) {
        const lb = state.layout.items.library;
        left = (clamp(lb.x - 42, 10, W - 98) / W) * 100;
        top = ((lb.y - 96) / H) * 100;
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
    clearTimeout(bapTimer);
    scene.removeAttribute('data-awake');
    scene.removeAttribute('data-bapping');
    catBtn.removeAttribute('data-turned');
  }

  function resetWorld(all) {
    rest();
    state.mounted = new Set(all ? OBJECT_IDS : []);
    state.lampTipped = false;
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
    } else if (target === 'lamp') {
      scene.setAttribute('data-bapping', '');
      state.lampTipped = true;
      bapTimer = setTimeout(() => scene.removeAttribute('data-bapping'), 900);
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
      coffee: [t('橘猫把爪爪伸进了 JAVA 咖啡杯，蘸了一口舔得津津有味。', 'Cat dipped a paw into the JAVA mug and licked it clean.'), 'pspsps'],
      mouse: [t('橘猫正在认真拨弄三模鼠标（DPI 飙升中）。', 'Cat is batting the tri-mode mouse around.'), 'pspsps'],
      lamp: [t('啪！橘猫一巴掌打翻了 Ruby 台灯，然后无辜地看着你（点台灯扶正）。', 'Bap! Cat knocked over the Ruby lamp and looks innocent (click lamp to right it).'), 'stand lamp'],
      desk: [t('橘猫跳到精装书堆上巡视领地。', 'Cat perched on the stack of field notes.'), has('machine') ? 'umount machine' : 'pspsps'],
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
          const weighted = spots.filter(s => s !== 'lamp' || (!state.lampTipped && Math.random() < 0.35));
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
    // 允许终端也直接拿取/收起仓库小物（如 mount switch / umount duck）
    const catItem = ITEM_MAP.get(id);
    if (catItem && !catItem.core) {
      state.layout.items[id].on = on;
      saveLayout();
      return say(labelOf(id) + (on ? t(' 已摆上桌。', ' placed on desk.') : t(' 已收回物品箱。', ' stored in inventory.')), 'arrange');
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
    if (id === 'lamp') state.lampTipped = false;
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
    if (id === 'lamp') return say(isNight() ? t('Ruby 台灯已卸载，只剩 CRT 绿光和月色。', 'Ruby lamp unmounted. Only CRT glow and moonlight left.') : t('Ruby 台灯已卸载（切到夜间模式差别更明显）。', 'Ruby lamp unmounted (switch to night mode to feel the dark).'), 'mount ruby');
    if (id === 'garden') return say(t('node_modules 已卸载，释放 4.8 GiB 空间。', 'node_modules unmounted. Freed 4.8 GiB.'), 'df -h');
    if (id === 'lua') return say(isNight() ? t('Lua 月亮已卸载，窗外只剩繁星。', 'Lua moon unmounted. Only stars remain.') : t('Lua 已卸载（夜间可见差别）。', 'Lua unmounted (visible at night).'), 'mount lua');
    if (id === 'python' || id === 'mouse') {
      const next = !has('mouse') ? 'mount mouse' : !has('machine') ? 'mount machine' : connection() ? 'mouse bt' : 'mouse';
      return say((id === 'python' ? "ModuleNotFoundError: No module named 'cable'\n" : '') + mouseStatus(), next, !!connection());
    }
    if (id === 'machine') return say(t('电脑已卸载，终端还藏在贝壳里。', 'PC gone. The shell still lives in its seashell.'), has('studio') ? 'umount studio' : 'mount machine');
    if (id === 'studio') return say(t('房间已卸载。现在连拖拽都摆脱重力限制了！', 'Studio unmounted. Even drag-and-drop now ignores gravity!'), 'arrange');
    say(labelOf(id) + t('已卸载。', ' unmounted.'), id === 'cat' ? 'umount -a' : 'mount ' + id);
  }

  function setEditing(on) {
    state.editing = on;
    if (on) closeAllPanels();
    $('#edit-bar').hidden = !on;
    $('#inventory-dock').hidden = !on;
    $('#import-row').hidden = true;
    $('#pv-edit').setAttribute('aria-pressed', String(on));
    render();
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
      else if (!state.lampTipped) say(t('Ruby 台灯正稳稳立着。', 'Ruby lamp is already upright.'), 'pspsps lamp');
      else {
        state.lampTipped = false;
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
    if (verb === 'neofetch' || verb === 'fastfetch') {
      const onDesk = ITEM_CATALOG.filter(it => itemVisible(it.id)).length;
      say([
        `OS:     MountOS 0.2 (${state.ro ? 'ro' : 'rw'}) · Wallpaper Edition`,
        `Theme:  ${isNight() ? t('夜间', 'Night') : t('白天', 'Day')} · Ruby ${itemVisible('lamp') ? (state.lampTipped ? 'TIPPED' : 'ON') : 'OFF'}`,
        `Mounts: ${state.mounted.size}/${OBJECT_IDS.length} · Props on desk: ${onDesk}/${ITEM_CATALOG.length}`,
        `Cat:    ${has('cat') ? 'PID 9 @ ' + state.perch : 'off'}`,
      ].join('\n'), 'arrange');
      return render();
    }
    if (verb === 'sudo') { say(t('guest 不在 sudoers 中。已向 PID 9（橘猫）汇报。', 'guest is not in sudoers. PID 9 notified.'), 'pspsps', true); return render(); }
    if (verb === 'rm') { say(t('文明一点，这里请用 umount -a。', 'Be civilized—use umount -a here.'), 'umount -a', true); return render(); }
    if (verb === 'help' || verb === 'man') {
      say(t('试试：arrange（整理书桌与物品箱）· pspsps [keyboard|coffee|mouse|lamp] · stand lamp · mount switch · umount studio · mount ~/world',
            'Try: arrange (desk editor & inventory) · pspsps [keyboard|coffee|mouse|lamp] · stand lamp · mount switch · umount studio · mount ~/world'), 'arrange');
      return render();
    }
    say(t('未知命令：', 'Unknown command: ') + command, 'help', true);
    render();
  }

  function openPanel(id) {
    if (state.editing) setEditing(false);
    for (const p of [shellPanel, notesPanel, mousePanel, noteEditor]) p.hidden = p.id !== id;
  }
  function closeAllPanels() {
    for (const p of [shellPanel, notesPanel, mousePanel, noteEditor]) p.hidden = true;
  }

  // === 点击独立物件触发的行为 ===
  function onPropClick(id) {
    if (state.editing) return;
    const meta = ITEM_MAP.get(id);
    if (!meta) return;
    if (meta.core && !has(id)) {
      run('mount ' + id);
      return;
    }
    switch (id) {
      case 'library':
      case 'floppybox':
        state.hasRemoteUpdate = false;
        notesPanel.hidden ? openPanel('notes-panel') : (notesPanel.hidden = true);
        render();
        return;
      case 'shell':
        shellPanel.hidden ? openPanel('shell-panel') : (shellPanel.hidden = true);
        render();
        return;
      case 'lamp':
        if (state.lampTipped) run('stand lamp');
        else run('umount lamp');
        return;
      case 'garden':
      case 'coffee':
        run('umount ' + id);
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
        const el = propsLayer.querySelector('[data-prop=speaker]');
        if (el) { el.classList.remove('pulse-demo'); void el.offsetWidth; el.classList.add('pulse-demo'); }
        showToast(t('复古音箱：播放音乐时会随低音一起律动', 'Retro speaker — pulses gently with your music'));
        return;
      }
      case 'ferris':
        showToast('🦀 cargo check: 0 errors, 1 borrow-checker hug.');
        return;
      case 'cactus':
        showToast(t('🌵 浇水 +1 · 依然比 node_modules 省 4.8 GiB', '🌵 Watered +1 · still 4.8 GiB lighter than node_modules'));
        return;
      case 'soda':
        showToast(t('🥤 嘶——咔嗒！气泡满格', '🥤 *psssht* Fizzy and ice cold'));
        return;
      case 'note':
        $('#note-input').value = state.layout.noteText || '';
        openPanel('note-editor');
        $('#note-input').focus();
        return;
    }
  }

  function hintForProp(id) {
    if (!cfg.showHints) return '';
    if (state.editing) return `${labelOf(id)} · ${t('按住左键拖拽摆放', 'Drag to move')}`;
    const meta = ITEM_MAP.get(id);
    if (meta && meta.core && !has(id)) return `${labelOf(id)} · ${t('点击重新挂载', 'Click to mount')}`;
    switch (id) {
      case 'garden': return t('node_modules 盆栽 (4.8 GiB) · 点击卸载', 'node_modules plant (4.8 GiB) · click to umount');
      case 'coffee': return t('JAVA 热咖啡 · 点击卸载（会变慢）', 'JAVA mug · click to umount (decaf)');
      case 'shell':  return t('桌前小贝壳 (Shell) · 随时打开终端', 'Seashell (Shell) · click for terminal');
      case 'lamp':   return state.lampTipped ? t('被打翻的 Ruby 台灯 · 点击扶正', 'Tipped Ruby lamp · click to right it') : t('Ruby 红宝石台灯 · 点击关灯/卸载', 'Ruby lamp · click to umount');
      case 'library':return t('精装技术手记 · 点击翻阅 / 复制链接', 'Field Notes · click to browse / copy URL');
      case 'floppybox': return t('软盘收纳盒 · 点击翻阅手记', 'Floppy box · click to browse field notes');
      case 'switch': return state.layout.switchOn ? t('Nintendo Switch (开机中) · 点击休眠', 'Nintendo Switch (ON) · click to sleep') : t('Nintendo Switch (待机) · 点击开机', 'Nintendo Switch (Sleep) · click to wake');
      case 'duck':   return t('小黄鸭调试器 · 点击聊聊 bug', 'Rubber Duck · click to debug');
      case 'speaker':return t('复古桌面音箱 · 跟随音乐轻律动', 'Retro speaker · reacts to desktop audio');
      case 'ferris': return t('Rust 小螃蟹手办 · 点击检查借用', 'Ferris the crab · click for cargo check');
      case 'cactus': return t('小仙人掌 · 点击浇浇水', 'Tiny cactus · click to water');
      case 'soda':   return t('薄荷冰汽水 · 点击开罐', 'Mint soda · click to pop open');
      case 'note':   return (state.layout.noteText ? `📝 ${state.layout.noteText} · ` : '') + t('点击编辑便签', 'Click to edit note');
      default: return labelOf(id);
    }
  }

  function hintForFixed(key) {
    if (!cfg.showHints) return '';
    switch (key) {
      case 'cat': return t('橘猫 (PID 9) · 点击换下一个调皮动作', 'Orange cat (PID 9) · click for next playful pose');
      case 'screen': return connection() ? t('鼠标已断连 · 点鼠标翻转切蓝牙，或点贝壳开终端', 'Mouse disconnected · flip mouse or click shell') : t('CRT 终端 · 点击打开 MountOS', 'CRT terminal · click to open MountOS');
      case 'drive': return has('landscape') ? t('退盘键 · 点击弹出山水软盘', 'Eject button · click to unmount lake') : t('山水软盘 · 点击插回软驱', 'Lake floppy · click to mount');
      case 'keyboard': return state.perch === 'keyboard' ? t('橘猫正压着键盘 · 点击把它抱回显示器', 'Cat on keyboard · click to lift off') : t('机械键盘 · 点击打开 MountOS 终端', 'Keyboard · click to open MountOS');
      case 'mouse': return t('三模鼠标 · 点击翻转切 USB / 蓝牙 / 2.4G', 'Tri-mode mouse · click to flip');
      default: return '';
    }
  }

  // === 构建与渲染所有独立摆放物件 ===
  const propEls = new Map();
  function ensurePropsDOM() {
    if (propEls.size) return;
    for (const meta of ITEM_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'prop';
      btn.dataset.prop = meta.id;
      if (meta.id === 'coffee') {
        const steam = document.createElement('span');
        steam.className = 'steam';
        steam.setAttribute('aria-hidden', 'true');
        btn.appendChild(steam);
      }
      if (meta.id === 'note') {
        const tag = document.createElement('span');
        tag.className = 'note-tag';
        btn.appendChild(tag);
      }
      btn.addEventListener('mouseenter', () => {
        const msg = hintForProp(meta.id);
        if (msg) { hintPill.textContent = msg; hintPill.classList.add('show'); }
      });
      btn.addEventListener('mouseleave', () => hintPill.classList.remove('show'));
      attachDragOrClick(btn, meta);
      propsLayer.appendChild(btn);
      propEls.set(meta.id, btn);
    }
  }

  function attachDragOrClick(btn, meta) {
    let dragging = false, moved = false, startX = 0, startY = 0, origX = 0, origY = 0;

    btn.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !state.editing) return;
      if (meta.core && !has(meta.id)) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origX = state.layout.items[meta.id].x;
      origY = state.layout.items[meta.id].y;
      btn.classList.add('dragging');
      scene.dataset.dragSurface = meta.surface;
      btn.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    btn.addEventListener('pointermove', e => {
      if (!dragging) return;
      const rect = scene.getBoundingClientRect();
      const dx = ((e.clientX - startX) / rect.width) * W;
      const dy = ((e.clientY - startY) / rect.height) * H;
      if (Math.hypot(dx, dy) > 2) moved = true;
      const pos = clampToSurface(meta, origX + dx, origY + dy);
      state.layout.items[meta.id].x = pos.x;
      state.layout.items[meta.id].y = pos.y;
      positionProp(btn, meta);
      if (meta.id === 'lamp') updateLampGlow();
      if (['coffee', 'lamp', 'library'].includes(meta.id)) updateCatGeometry();
    });

    const finishDrag = e => {
      if (!dragging) return;
      dragging = false;
      btn.classList.remove('dragging');
      delete scene.dataset.dragSurface;
      try { btn.releasePointerCapture(e.pointerId); } catch {}
      if (moved) saveLayout();
    };
    btn.addEventListener('pointerup', finishDrag);
    btn.addEventListener('pointercancel', finishDrag);

    btn.addEventListener('click', () => {
      if (state.editing) return;
      onPropClick(meta.id);
    });
  }

  function positionProp(btn, meta) {
    const slot = state.layout.items[meta.id];
    const tipped = meta.id === 'lamp' && state.lampTipped && has('lamp');
    const geom = tipped ? meta.tipped : meta;
    const sprite = tipped ? 'lamp-tipped' : (meta.id === 'switch' && state.layout.switchOn ? 'switch-on' : meta.id);
    btn.style.setProperty('--day', `url("art/items/${sprite}.png")`);
    btn.style.setProperty('--night', `url("art/items/${sprite}-night.png")`);
    btn.style.left = (((slot.x - geom.ax) / W) * 100).toFixed(3) + '%';
    btn.style.top = (((slot.y - geom.ay) / H) * 100).toFixed(3) + '%';
    btn.style.width = ((geom.w / W) * 100).toFixed(3) + '%';
    btn.style.height = ((geom.h / H) * 100).toFixed(3) + '%';
    btn.style.zIndex = String(meta.surface === 'wall' ? 180 : Math.round(slot.y));
  }

  function updateLampGlow() {
    const glow = $('#audio-glow');
    const lp = state.layout.items.lamp;
    glow.style.left = ((lp.x / W) * 100).toFixed(2) + '%';
    glow.style.top = (((lp.y - 60) / H) * 100).toFixed(2) + '%';
  }

  function renderDock() {
    const list = $('#dock-list');
    list.textContent = '';
    for (const meta of ITEM_CATALOG) {
      const slot = state.layout.items[meta.id];
      const on = slot.on && (!meta.core || has(meta.id));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dock-item';
      b.setAttribute('aria-pressed', String(on));
      const thumb = meta.id === 'switch' ? 'switch-on' : meta.id;
      const img = document.createElement('img');
      img.className = 'dock-thumb';
      img.src = `art/items/${thumb}.png`;
      img.alt = '';
      const span = document.createElement('span');
      span.textContent = isEn() ? meta.en : meta.zh;
      b.append(img, span);
      b.addEventListener('click', () => {
        if (meta.core) {
          if (on) { state.mounted.delete(meta.id); slot.on = false; }
          else { state.mounted.add(meta.id); slot.on = true; }
        } else {
          slot.on = !slot.on;
        }
        saveLayout();
        render();
      });
      list.appendChild(b);
    }
  }

  function renderNotes() {
    const web = isWebMode();
    $('#notes-title').textContent = t('桌边手记 · Field Notes', 'Field Notes · Bookshelf');
    $('#notes-arrange-btn').textContent = t('整理书桌', 'Arrange');
    $('#umount-library-btn').textContent = t('卸载书堆', 'Unmount');
    $('#notes-sub').textContent = web
      ? t('点击任意一篇即可直接阅读，或在底部切回完整博客。', 'Click any note to read it directly on the blog.')
      : t('桌面壁纸不支持直接拉起浏览器，点击任意一篇即可复制链接。', 'Wallpapers cannot open external browser windows — click Copy to paste into your browser.');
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
        a.target = IS_EMBED ? '_top' : '_self';
        a.textContent = t('阅读 →', 'Read →');
        row.appendChild(a);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'copy-btn';
        btn.textContent = t('复制链接', 'Copy URL');
        btn.addEventListener('click', () => copyText(fullUrl));
        row.appendChild(btn);
      }
      list.appendChild(row);
    }
    $('#sync-badge').textContent = web
      ? t('直连本站文章目录', 'Live site index')
      : (cfg.syncPosts
          ? (state.syncedAt ? t('已同步 · ', 'Synced · ') + state.syncedAt : t('同步已开启', 'Sync enabled'))
          : t('纯本地离线目录', 'Offline bundled index'));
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
    $('#wall-clock').hidden = !cfg.showClock;
    $('#clock-mounts').textContent = `${state.mounted.size}/${OBJECT_IDS.length}`;
    $('#mount-total').textContent = `${state.mounted.size}/${OBJECT_IDS.length}`;
    $('#arrange-open-btn').textContent = t('整理书桌', 'Arrange');
    $('#mounts-toggle').textContent = t('挂载表', 'Mounts');
    $('#restore-all').textContent = t('全部恢复', 'Restore');
    $('#umount-all-btn').textContent = t('全部卸载', 'Unmount all');
    $('#flip-mouse-btn').textContent = t('翻转鼠标', 'Flip mouse');
    $('#ro-toggle-btn').textContent = state.ro ? t('解锁可写 (rw)', 'Remount rw') : t('只读锁 (ro)', 'Lock ro');
    $('#ro-toggle-btn').dataset.run = state.ro ? 'mount -o rw ~/world' : 'mount -o ro ~/world';
    cmdInput.placeholder = t('点击按钮或输入命令…', 'Click buttons or type…');

    $('#edit-label').textContent = t('整理模式：左键拖拽摆动物件 · 点下方物品箱添加/收起', 'Arrange Mode: drag items freely · toggle items below');
    $('#share-layout-btn').textContent = t('复制分享码', 'Share Code');
    $('#import-toggle-btn').textContent = t('导入布局', 'Import');
    $('#reset-layout-btn').textContent = t('恢复默认', 'Reset');
    $('#edit-done-btn').textContent = t('完成锁定', 'Done');
    $('#import-input').placeholder = t('粘贴朋友的 MW1:... 布局码', 'Paste MW1:... share code');
    $('#import-apply-btn').textContent = t('应用', 'Apply');
    $('#note-ed-title').textContent = t('木墙小便签', 'Wall Sticky Note');
    $('#note-input').placeholder = t('写一句今日提醒或心情…', 'Write a short reminder…');
    $('#note-save-btn').textContent = t('贴上', 'Pin');

    const lampOn = itemVisible('lamp');
    stage.toggleAttribute('data-noroom', !has('studio'));
    stage.toggleAttribute('data-nolamp', !lampOn);
    scene.dataset.perch = has('cat') ? state.perch : '';
    scene.toggleAttribute('data-editing', state.editing);
    scene.toggleAttribute('data-empty', !has('landscape'));
    scene.toggleAttribute('data-nopc', !has('machine'));
    scene.toggleAttribute('data-noroom', !has('studio'));
    scene.toggleAttribute('data-nolamp', !lampOn);
    scene.toggleAttribute('data-tipped', lampOn && state.lampTipped);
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
      const btn = propEls.get(meta.id);
      const slot = state.layout.items[meta.id];
      const vis = itemVisible(meta.id);
      // 核心物件卸载时留在原处变成可点回的虚线占位；仓库小物关闭时直接隐藏
      if (meta.core && slot.on && !has(meta.id)) {
        btn.hidden = false;
        btn.setAttribute('data-unmounted', '');
        positionProp(btn, meta);
      } else if (vis) {
        btn.hidden = false;
        btn.removeAttribute('data-unmounted');
        positionProp(btn, meta);
        if (meta.id === 'note') {
          btn.querySelector('.note-tag').textContent = state.layout.noteText || '';
        }
      } else {
        btn.hidden = true;
      }
    }

    catBtn.hidden = !has('cat');
    $('#mouse-btn').hidden = !has('mouse');
    for (const b of $$('.drive,.screen,.keyboard')) b.hidden = !has('machine');

    const emptyWorld = state.mounted.size === 0;
    $('#void-rescue').hidden = !emptyWorld || !shellPanel.hidden || state.editing;
    $('#new-post-dot').hidden = !state.hasRemoteUpdate || !has('machine');

    const pvBack = $('#pv-back');
    if (IS_EMBED) {
      pvBack.hidden = false;
      pvBack.textContent = t('← 返回博客', '← Blog');
    } else if (IS_HTTP && location.pathname.startsWith('/desk')) {
      pvBack.hidden = false;
      pvBack.textContent = t('← 博客首页', '← Blog');
    } else {
      pvBack.hidden = true;
    }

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
  for (const el of $$('.hotspot')) {
    el.addEventListener('mouseenter', () => {
      const msg = hintForFixed(el.dataset.key);
      if (msg) { hintPill.textContent = msg; hintPill.classList.add('show'); }
    });
    el.addEventListener('mouseleave', () => hintPill.classList.remove('show'));
  }

  catBtn.addEventListener('click', () => { if (!state.editing) run('pspsps'); });
  $('#drive-btn').addEventListener('click', () => { if (!state.editing) run(has('landscape') ? 'umount landscape' : 'mount landscape'); });
  $('#mouse-btn').addEventListener('click', () => {
    if (state.editing) return;
    mousePanel.hidden ? openPanel('mouse-panel') : (mousePanel.hidden = true);
  });
  $('#screen-btn').addEventListener('click', () => {
    if (state.editing) return;
    if (connection()) { openPanel('mouse-panel'); showToast(t('鼠标已断连，翻过来切到蓝牙即可恢复', 'Mouse disconnected — flip it to Bluetooth')); return; }
    shellPanel.hidden ? openPanel('shell-panel') : (shellPanel.hidden = true);
  });
  $('#kbd-btn').addEventListener('click', () => {
    if (state.editing) return;
    if (has('cat') && state.perch === 'keyboard') {
      setCatPerch('monitor', true);
      showToast(t('已把橘猫从键盘上抱回显示器顶', 'Gently lifted PID 9 off the keyboard'));
      render();
      return;
    }
    shellPanel.hidden ? openPanel('shell-panel') : (shellPanel.hidden = true);
  });
  $('#void-rescue').addEventListener('click', () => run('mount ~/world'));

  for (const b of $$('.close-btn')) {
    b.addEventListener('click', () => { const target = $('#' + b.dataset.close); if (target) target.hidden = true; render(); });
  }

  $('#arrange-open-btn').addEventListener('click', () => setEditing(true));
  $('#notes-arrange-btn').addEventListener('click', () => setEditing(true));
  $('#edit-done-btn').addEventListener('click', () => setEditing(false));
  $('#share-layout-btn').addEventListener('click', () => {
    copyText(encodeShareCode(), t('已复制布局分享码，发给朋友导入即可！', 'Layout share code copied!'));
  });
  $('#import-toggle-btn').addEventListener('click', () => {
    $('#import-row').hidden = !$('#import-row').hidden;
    if (!$('#import-row').hidden) $('#import-input').focus();
  });
  $('#import-row').addEventListener('submit', e => {
    e.preventDefault();
    const ok = decodeShareCode($('#import-input').value);
    if (ok) {
      $('#import-input').value = '';
      $('#import-row').hidden = true;
      showToast(t('已成功导入朋友的书桌布局！', 'Layout imported!'));
    } else {
      showToast(t('分享码格式不对（需以 MW1: 开头）', 'Invalid share code (expected MW1:...)'));
    }
  });
  $('#reset-layout-btn').addEventListener('click', () => {
    state.layout = defaultLayout();
    state.mounted = new Set(OBJECT_IDS);
    state.lampTipped = false;
    saveLayout();
    showToast(t('已恢复默认书桌布局', 'Reset to default desk layout'));
    render();
  });

  $('#note-form').addEventListener('submit', e => {
    e.preventDefault();
    state.layout.noteText = $('#note-input').value.trim().slice(0, 48);
    saveLayout();
    noteEditor.hidden = true;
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
  function returnToBlog() {
    if (IS_EMBED) {
      try { window.parent.postMessage({ type: 'mount-world:close' }, '*'); } catch {}
      return;
    }
    location.href = isEn() ? '/en/' : '/zh/';
  }

  $('#restore-all').addEventListener('click', () => run('mount ~/world'));
  $('#copy-home-btn').addEventListener('click', () => {
    if (isWebMode()) returnToBlog();
    else copyText(SITE_BASE + '/');
  });
  $('#pv-back').addEventListener('click', returnToBlog);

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

  // 浏览器本地预览栏
  $('#pv-theme').addEventListener('click', () => {
    cfg.themeMode = isNight() ? 'day' : 'night';
    applyTheme();
    if (IS_EMBED) {
      try { window.parent.postMessage({ type: 'mount-world:theme', theme: document.documentElement.dataset.theme }, '*'); } catch {}
    }
    render();
  });
  $('#pv-lang').addEventListener('click', () => { cfg.language = isEn() ? 'zh' : 'en'; render(); });
  $('#pv-cat').addEventListener('click', () => run('pspsps'));
  $('#pv-edit').addEventListener('click', () => setEditing(!state.editing));
  $('#pv-shell').addEventListener('click', () => { shellPanel.hidden ? openPanel('shell-panel') : (shellPanel.hidden = true); render(); });
  $('#pv-notes').addEventListener('click', () => { notesPanel.hidden ? openPanel('notes-panel') : (notesPanel.hidden = true); render(); });
  $('#pv-hide').addEventListener('click', () => { $('#preview-bar').hidden = true; });

  window.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'h' || e.key === 'H') $('#preview-bar').hidden = !$('#preview-bar').hidden;
    if (e.key === 'Escape') {
      const anyOpen = ![shellPanel, notesPanel, mousePanel, noteEditor].every(p => p.hidden);
      if (state.editing) setEditing(false);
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
      updateClock();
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

  // 初始化 + 可选 URL hash 调试预览
  applyTheme();
  updateClock();
  say(t('欢迎来到 mount ~/world。点画中物件，或点「整理书桌」自由摆放小物。', 'Welcome to mount ~/world. Click objects or open Arrange to customize your desk.'), 'arrange');

  const params = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (params.get('lang') === 'zh' || params.get('lang') === 'en') cfg.language = params.get('lang');
  if (params.get('theme')) { cfg.themeMode = params.get('theme'); applyTheme(); }
  if (params.get('showcase') === '1') {
    for (const id of ['switch', 'duck', 'speaker', 'ferris', 'cactus', 'soda', 'note']) state.layout.items[id].on = true;
  }
  if (params.get('edit') === '1') setEditing(true);
  if (params.get('cat')) setCatPerch(params.get('cat'), false);

  render();
  if (isWebMode() && location.pathname.startsWith('/desk')) {
    cfg.syncPosts = true;
    maybeSyncPosts();
  }
  scheduleRoam();
  setInterval(updateClock, 15000);
})();
