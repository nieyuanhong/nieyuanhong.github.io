// MountOS 只改变首页的挂载视图。按钮和输入框走同一条命令路径。
(() => {
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  const world = $('#world');
  const room = $('.studio');
  const drive = $('.drive');
  const cat = $('.cat');
  const shell = $('#shell');
  const log = $('.transcript');
  const input = $('#command');
  const suggestion = $('#suggestion');
  const inspector = $('#mouse-panel');
  const mounts = $('#mounts');
  const toggle = $('.mount-toggle');
  const parts = $$('[data-mount]');
  const volumes = $$('[data-volume]');
  const objects = parts.map(button => button.dataset.mount);
  const disks = volumes.map(button => button.dataset.volume);
  const labels = new Map(parts.map(button => [button.dataset.mount, button.textContent]));
  const history = [];
  let index = 0;
  let nap;
  let open = false;
  const state = {
    mounted: new Set(objects), disks: new Set(disks),
    perch: 'monitor', mode: 'usb', receiver: false, ro: false
  };
  const has = name => state.mounted.has(name);
  const isNight = () => document.documentElement.dataset.theme === 'night';
  const aliases = {
    '/mnt/world': 'landscape', cable: 'python', java: 'coffee',
    ruby: 'lamp', node_modules: 'garden', node: 'garden', npm: 'garden', moon: 'lua'
  };
  const modes = ['usb', 'bt', '2.4g'];

  // 仅在同一标签页内从站内链接或历史记录回来时续玩。刷新即重新启动。
  const key = 'mount-world:visit';
  function resume() {
    try {
      const navigation = performance.getEntriesByType('navigation')[0]?.type;
      const saved = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (!saved || navigation === 'reload') return;
      if (navigation !== 'back_forward' && !document.referrer.startsWith(window.origin + '/')) return;
      const prior = JSON.parse(saved);
      const mounts = new Set(prior.mounted);
      const articles = new Set(prior.disks);
      if (!modes.includes(prior.mode)) return;
      open = prior.open === true;
      state.mounted = new Set(objects.filter(id => mounts.has(id)));
      state.disks = new Set(disks.filter(id => articles.has(id)));
      state.mode = prior.mode;
      state.receiver = prior.receiver === true;
      state.ro = prior.ro === true;
      state.perch = prior.perch === 'monitor' && has('machine') ? 'monitor' :
        prior.perch === 'desk' && has('studio') ? 'desk' : 'home';
    } catch { /* 本地存储不可用时，从初始画面开始。 */ }
  }
  window.addEventListener('pagehide', () => {
    try {
      sessionStorage.setItem(key, JSON.stringify({
        ...state, open, mounted: [...state.mounted], disks: [...state.disks]
      }));
    } catch { /* 存储不是游玩的前提。 */ }
  });

  function connection() {
    if (!has('mouse')) return t('鼠标未挂载', 'Mouse not mounted');
    if (!has('machine')) return t('电脑未挂载', 'PC not mounted');
    if (state.mode === 'usb' && !has('python')) return t('Python 线缆已断开', 'Python cable disconnected');
    if (state.mode === '2.4g' && !state.receiver) return t('接收器还在鼠标底部', 'Receiver in storage slot');
    return '';
  }
  function mouseStatus() {
    const name = state.mode === 'bt' ? t('蓝牙', 'Bluetooth') : state.mode.toUpperCase();
    return name + ' · ' + (connection() || t('已连接', 'Connected'));
  }
  function renderMouse() {
    const accessory = $('#accessory');
    inspector.dataset.mode = state.mode;
    inspector.toggleAttribute('data-connected', !connection());
    inspector.toggleAttribute('data-receiver', state.receiver);
    room.toggleAttribute('data-receiver', state.receiver && has('machine'));
    room.toggleAttribute('data-disconnected', !!connection());
    $('#connection').textContent = mouseStatus();
    for (const button of $$('.mode-row button')) {
      button.setAttribute('aria-pressed', button.dataset.run === 'mouse ' + state.mode);
    }
    if (state.mode === '2.4g') {
      accessory.dataset.run = state.receiver ? 'receiver out' : 'receiver in';
      accessory.textContent = state.receiver ? t('拔出接收器', 'Remove receiver') : t('插入接收器', 'Plug in receiver');
    } else {
      accessory.dataset.run = has('python') ? 'umount python' : 'mount python';
      accessory.textContent = has('python') ? t('拔掉 Python 线缆', 'Unplug Python cable') : t('接上 Python 线缆', 'Plug in Python cable');
    }
    $('.inspect').disabled = !has('mouse');
  }

  function showMounts(show) {
    if (!show && mounts.contains(document.activeElement)) toggle.focus({preventScroll:true});
    toggle.setAttribute('aria-expanded', show);
    mounts.hidden = $('.total').hidden = !show;
    $('.console').hidden = $('.shell-bar strong').hidden = show;
  }

  function render() {
    world.toggleAttribute('data-open', open);
    $('.intro').hidden = open;
    shell.hidden = !open;
    room.dataset.perch = has('cat') ? state.perch : '';
    room.toggleAttribute('data-empty', !has('landscape'));
    room.toggleAttribute('data-nopc', !has('machine'));
    room.toggleAttribute('data-noroom', !has('studio'));
    room.toggleAttribute('data-nolamp', !has('lamp'));
    room.toggleAttribute('data-decaf', !has('coffee'));
    for (const layer of $$('.layer')) {
      const part = layer.dataset.part;
      let visible = has(part);
      if (part === 'landscape') visible = visible || has('studio');
      if (part === 'grid') visible = has('studio');
      if (part === 'cable') visible = has('machine') && has('mouse') && has('python') && state.mode === 'usb';
      layer.toggleAttribute('data-off', !visible);
    }
    for (const button of $$('.pick')) {
      button.hidden = !has(button.dataset.pick);
    }
    $('.steam').hidden = !has('coffee');
    cat.hidden = !has('cat');
    $('.mouse-pad').hidden = !has('mouse');
    $('.shell-prop').hidden = !has('shell');
    for (const button of $$('.drive,.screen,.keyboard')) button.hidden = !has('machine');
    drive.title = has('landscape') ? drive.dataset.eject : drive.dataset.insert;
    drive.setAttribute('aria-label', drive.title);
    $('#count').textContent = state.mounted.size + '/' + objects.length;
    for (const button of [...parts, ...volumes]) {
      const { mount, volume } = button.dataset;
      const on = mount ? has(mount) : has('library') && state.disks.has(volume);
      button.setAttribute('aria-pressed', on);
      button.dataset.run = (on ? 'umount ' : 'mount ') + (mount || volume);
      if (mount) button.title = button.dataset.run;
    }
    const posts = $$('#shelf .entry');
    for (const entry of posts) {
      entry.hidden = !has('library') || !!entry.dataset.disk && !state.disks.has(entry.dataset.disk);
    }
    $('#restore-library').hidden = !open || !posts.length || posts.some(post => !post.hidden);
    renderMouse();
  }

  function line(text, style = '') {
    const div = document.createElement('div');
    div.className = style;
    div.textContent = text;
    log.append(div);
    if (log.childElementCount > 80) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  // 按钮同时展示操作含义和真正执行的命令，不依赖翻译反推命令。
  function action(command) {
    const [verb, id] = command.split(' ');
    if (id && (verb === 'mount' || verb === 'umount')) {
      const name = labels.get(id) || id;
      if (id === '-a') return t('全部卸载', 'Unmount all');
      if (command === 'mount cat') return t('请猫回来', 'Bring back cat');
      return verb === 'mount' ? t('挂载', 'Mount ') + name : t('卸载', 'Unmount ') + name;
    }
    switch (command) {
      case 'pspsps': return t('叫猫挪个窝', 'Call the cat');
      case 'mouse': return t('翻转鼠标', 'Flip mouse');
      case 'mouse bt': return t('切到蓝牙', 'Use Bluetooth');
      case 'mouse 2.4g': return t('切到无线', 'Use 2.4G');
      case 'receiver in': return t('插入接收器', 'Plug in receiver');
      case 'mount': return t('查看挂载点', 'List mounts');
      case 'ls': return t('列出物件', 'List items');
      case 'df -h': return t('查看占用', 'Disk usage');
      case 'neofetch': return t('查看系统信息', 'System info');
      case 'mount -o rw ~/world': return t('恢复可写', 'Remount rw');
      case 'help': return t('查看帮助', 'Show help');
    }
  }
  function say(text, next, warning = false) {
    if (!open) return;
    line(text, warning ? 'busy' : '');
    suggestion.dataset.run = next;
    suggestion.querySelector('span').textContent = action(next);
    suggestion.querySelector('code').textContent = next;
  }
  function wake() {
    clearTimeout(nap);
    room.setAttribute('data-awake', '');
    nap = setTimeout(() => {
      room.removeAttribute('data-awake');
      cat.toggleAttribute('data-turned');
    }, 1800);
  }
  function rest() {
    clearTimeout(nap);
    room.removeAttribute('data-awake');
    cat.removeAttribute('data-turned');
  }

  function reset(all) {
    rest();
    state.mounted = new Set(all ? objects : []);
    state.disks = new Set(all ? disks : []);
    state.mode = 'usb';
    state.receiver = false;
    state.ro = false;
    state.perch = all ? 'monitor' : 'home';
  }
  function moveCat() {
    if (state.ro) return say(t('只读文件系统：橘猫拒绝挪窝。', 'Read-only file system: cat refuses to budge.'), 'mount -o rw ~/world', true);
    if (!has('cat')) return say(t('猫还没有挂载。', 'No cat here.'), 'mount cat');
    wake();
    if (state.perch === 'monitor') state.perch = has('studio') ? 'desk' : 'home';
    else if (state.perch === 'desk') state.perch = 'home';
    else if (has('machine')) state.perch = 'monitor';
    else if (has('studio')) state.perch = 'desk';
    if (state.perch === 'monitor') return say(t('猫跳回了显示器。', 'Back on the CRT.'), 'pspsps');
    const homeMsg = has('landscape') ? t('猫飘到了空位里打盹。', 'The cat drifts into an open spot.') :
      t('猫蜷在 ~ 基线上。', 'The cat curls up on the ~ baseline.');
    say(state.perch === 'desk' ? t('猫跳到了桌上。', 'The cat jumps onto the desk.') : homeMsg,
      has('machine') ? 'umount machine' : 'umount cat');
  }

  function dfReport() {
    const sizes = {
      landscape: '14.8 GiB', garden: '4.8 GiB', studio: '128 MiB',
      machine: '640 KiB', library: state.disks.size + ' disks',
      coffee: '350 mL', lamp: '12 W', cat: '5.2 kg',
      mouse: '78 g', python: '1.8 m', lua: isNight() ? '1 moon' : '0 (day)',
      shell: '1 shell'
    };
    const rows = objects.filter(has).map(id =>
      ('~/world/' + id).padEnd(20) + (sizes[id] || '4 KiB') +
      (id === 'garden' ? '  (node_modules)' : id === 'cat' ? '  (PID 9)' : '')
    );
    return rows.length ? rows.join('\n') : t('挂载表为空。', 'No volumes mounted.');
  }

  // 提示通往一个完整世界，但不限制访客自行决定顺序。
  function rebuildStep() {
    const order = ['cat', 'landscape', ...objects];
    const missing = order.find(name => !has(name));
    const disk = disks.find(id => !state.disks.has(id));
    return missing || disk ? 'mount ' + (missing || disk) : null;
  }

  function change(path, on) {
    if (state.ro) return say(t('只读文件系统：先用 mount -o rw ~/world 恢复可写。',
      'Read-only file system. Run mount -o rw ~/world first.'), 'mount -o rw ~/world', true);
    if (['-a', '~/world'].includes(path)) {
      reset(on);
      return on ? say('Welcome home.', 'umount machine') :
        say(t('世界已卸载。先请谁回来？', 'Nothing here. What would you like to mount?'), 'mount cat');
    }
    if (path === '/') return say('Cannot unmount root. You are standing on it.', 'umount -a', true);
    const name = path.replace(/^~\/(world|library)\//, '').replace(/^~\//, '');
    const id = aliases[name] || name;
    const volume = id.toUpperCase();
    if (disks.includes(volume)) {
      if (on) {
        state.mounted.add('library');
        state.disks.add(volume);
      } else state.disks.delete(volume);
      return say(volume + (on ? t(' 已装入文章库。', ' inserted.') : t(' 已弹出。', ' ejected.')),
        (on ? 'umount ' : 'mount ') + volume);
    }
    if (!objects.includes(id)) return say(t('未知挂载点：', 'Unknown mount: ') + path, 'ls', true);
    if (!on && id === 'shell') {
      return say(t('设备忙：你正在这只贝壳（Shell）里敲命令。',
        'Device busy: you are typing inside this shell.'), 'df -h', true);
    }
    if (!on && id === 'machine' && has('cat') && state.perch === 'monitor') {
      wake();
      return say(t('设备忙：橘猫（PID 9）还趴在显示器上。', 'Target busy: cat (PID 9) is on the CRT.'), 'pspsps', true);
    }
    if (on && has('cat')) {
      if (id === 'machine' && !has(id)) state.perch = 'monitor';
      if (id === 'studio' && state.perch === 'home') state.perch = 'desk';
    }
    if (id === 'cat') {
      rest();
      state.perch = has('machine') ? 'monitor' : has('studio') ? 'desk' : 'home';
      if (on) wake();
    }
    if (!on && id === 'studio' && state.perch === 'desk') state.perch = 'home';
    if (id === 'library') state.disks = new Set(on ? disks : []);
    if (on) {
      state.mounted.add(id);
      const next = rebuildStep();
      if (id === 'coffee') return say(t('JVM 预热中…… Java 咖啡已挂载。', 'JVM warming up... Java coffee mounted.'), next || 'df -h');
      const message = next ? labels.get(id) + t('已挂载。', ' mounted.') : 'Welcome home.';
      return say(message, next || 'umount machine');
    }
    state.mounted.delete(id);
    if (id === 'coffee') {
      return say(t('OutOfCoffeeError：咖啡因归零，一切开始慢半拍。',
        'OutOfCoffeeError: caffeine level 0. Everything slows down.'), 'mount java', true);
    }
    if (id === 'lamp') {
      return say(isNight() ?
        t('Ruby 台灯已卸载。屋里暗了下来，只剩 CRT 绿光和月色。', 'Ruby lamp unmounted. Only CRT glow and moonlight left.') :
        t('Ruby 台灯已卸载。白天先省点电，切到夜间模式再看差别。', 'Ruby lamp unmounted. Saving power—try night mode to feel the dark.'),
        'mount ruby');
    }
    if (id === 'garden') {
      return say(t('node_modules 已卸载。释放了 4.8 GiB 空间。',
        'node_modules unmounted. Freed 4.8 GiB.'), 'df -h');
    }
    if (id === 'lua') {
      return say(isNight() ?
        t('Lua 月亮已卸载。窗外只剩星空和雪山。', 'Lua moon unmounted. Only stars and peaks remain.') :
        t('Lua 已卸载。白天看不出来，切到夜间模式月亮就没了。', 'Lua unmounted. Switch to night mode to notice the missing moon.'),
        'mount lua');
    }
    if (id === 'python' || id === 'mouse') {
      const next = !has('mouse') ? 'mount mouse' : !has('machine') ? 'mount machine' :
        connection() ? 'mouse bt' : 'mouse';
      const prefix = id === 'python' ? "ModuleNotFoundError: No module named 'cable'\n" : '';
      return say(prefix + mouseStatus(), next, !!connection());
    }
    if (id === 'machine') {
      return say(t('电脑已卸载。终端还住在桌前的贝壳里。', 'The PC is gone. The shell still lives in its seashell.'),
        has('studio') ? 'umount studio' : 'mount machine');
    }
    if (id === 'studio') {
      const floating = ['machine', 'coffee', 'lamp', 'garden', 'library', 'mouse', 'shell'].some(has);
      if (floating) {
        return say(t('房间已卸载。剩下的物件还浮在半空——它们是独立挂载点，不归牛顿管。',
          'Studio unmounted. The rest stays afloat—independent mount points don’t obey gravity.'),
          has('machine') ? 'umount machine' : has('cat') ? 'umount cat' : 'umount -a');
      }
      if (has('cat') && state.perch === 'home') {
        return say(has('landscape') ? t('房间不见了。猫飘在湖景前打盹。', 'No room left. The cat floats gently before the lake.') :
          t('房间不见了。猫蜷在了 ~ 基线上。', 'No room left. The cat curls up on the ~ baseline.'), 'umount cat');
      }
    }
    if (id === 'landscape' && !has('studio') && has('cat') && state.perch === 'home') {
      return say(t('山水已卸载。世界见底了，猫蜷在 ~ 基线上。',
        'Lake unmounted. Down to bedrock—the cat curls up on the ~ baseline.'), 'umount cat');
    }
    say(labels.get(id) + t('已卸载。', ' unmounted.'), id === 'cat' ? 'umount -a' : 'mount ' + id);
  }

  function run(command) {
    const tokens = command.toLowerCase().split(/\s+/);
    const [verb, arg, ...extra] = tokens;
    if (command === 'mount /dev/fd0 /mnt/world') return change('landscape', true);
    if (verb === 'mount' && arg === '-o' && ['ro', 'rw'].includes(extra[0])) {
      state.ro = extra[0] === 'ro';
      return say(state.ro ?
        t('~/world 已切换为只读挂载。现在什么都卸不掉了。', '~/world remounted read-only. Nothing can be changed now.') :
        t('~/world 已恢复可写挂载。', '~/world remounted read-write.'),
        state.ro ? 'umount coffee' : 'df -h');
    }
    if (verb === 'df' && (!arg || arg === '-h')) return say(dfReport(), 'mount -o ro ~/world');
    if (verb === 'man') {
      if (!has('library')) return say(t('找不到手册页（文章库已卸载）。', 'No manual entry (library unmounted).'), 'mount library', true);
      return say(t('隐藏命令：df -h · neofetch · mount -o ro ~/world · java · ruby · python · node · lua · sudo · vim · rm -rf /',
        'Easter eggs: df -h · neofetch · mount -o ro ~/world · java · ruby · python · node · lua · sudo · vim · rm -rf /'), 'neofetch');
    }
    if (verb === 'echo') return say(command.slice(4).trim() || '', 'help');
    if (verb === 'sudo') {
      return say(has('cat') ?
        t('guest 不在 sudoers 名单中。已通知 PID 9（橘猫）。', 'guest is not in the sudoers file. PID 9 (cat) will be notified.') :
        t('guest 不在 sudoers 名单中。', 'guest is not in the sudoers file.'), 'lsof', true);
    }
    if (verb === 'rm') {
      return say(t('想得美。在文件系统博客里请文明使用 umount -a。',
        'Nice try. Use umount -a like a civilized filesystem person.'), 'umount -a', true);
    }
    if (verb === 'java') {
      return say(has('coffee') ?
        t('openjdk 21 · 350 mL 热咖啡就绪（GC 停顿 0.4ms）。', 'openjdk 21 · 350 mL hot coffee ready (GC pause 0.4ms).') :
        t('java: 未找到命令（OutOfCoffeeError：咖啡杯已卸载）。', 'java: command not found (OutOfCoffeeError: mug unmounted).'),
        has('coffee') ? 'umount java' : 'mount java', !has('coffee'));
    }
    if (verb === 'python' || verb === 'python3') {
      return say(has('python') ?
        t('Python 3.14 · 正忙着当鼠标线传数据包。', 'Python 3.14 · currently busy carrying mouse packets.') :
        t('python: 未找到命令（鼠标线小蛇已经溜走了）。', 'python: command not found (your mouse cable slithered away).'),
        has('python') ? 'umount python' : 'mount python', !has('python'));
    }
    if (verb === 'ruby' || verb === 'irb') {
      return say(has('lamp') ?
        t('ruby 3.4 · 12W 红宝石水晶灯发光中（夜间模式卸载更明显）。', 'ruby 3.4 · 12W faceted gemstone lit (try night mode + umount ruby).') :
        t('ruby: 未找到命令（屋里已经暗下来了）。', 'ruby: command not found (it’s dark in here).'),
        has('lamp') ? 'umount ruby' : 'mount ruby', !has('lamp'));
    }
    if (verb === 'node' || verb === 'npm') {
      return say(has('garden') ?
        t('npm: 已往 ~/world/garden 塞入 48,291 个包（4.8 GiB）。', 'npm: added 48,291 packages (4.8 GiB) into ~/world/garden.') :
        t('node: 盆栽已卸载，磁盘清净多了。', 'node: potted plant unmounted. Disk is peaceful again.'),
        has('garden') ? 'umount node_modules' : 'mount node_modules', !has('garden'));
    }
    if (verb === 'lua') {
      return say(has('lua') ?
        t('Lua 5.4 · 正在窗外夜空轨道上运行。', 'Lua 5.4 · orbiting outside the window.') :
        'lua: nil',
        has('lua') ? 'umount lua' : 'mount lua', !has('lua'));
    }
    if (['vim', 'vi', 'nano', 'emacs'].includes(verb)) {
      return say(t('你现在被困在 ' + verb + ' 里了。（开玩笑的，按 Esc 或输入 exit 就能退。）',
        'You are now trapped in ' + verb + '. (Just kidding—press Esc or type exit.)'), 'help');
    }
    if (verb === 'neofetch' || verb === 'fastfetch') {
      const mode = state.ro ? 'ro' : 'rw';
      const themeName = isNight() ? t('夜间', 'Night') : t('白天', 'Day');
      return say([
        'OS:     MountOS 0.2 (' + mode + ')',
        'Theme:  ' + themeName + (has('lamp') ? ' · Ruby ON' : ' · Ruby OFF'),
        'Mounts: ' + state.mounted.size + '/' + objects.length + ' · Disks: ' + state.disks.size + '/' + disks.length,
        'Cat:    ' + (has('cat') ? 'PID 9 @ ' + state.perch : 'unmounted')
      ].join('\n'), 'df -h');
    }
    if (verb === 'uname') return say('MountOS 0.2 ~/world pixel-x86_64 GNU/Cat', 'neofetch');
    if (verb === 'whoami') return say('guest', 'pwd');
    if (verb === 'pwd') return say(state.mounted.size ? '/home/guest/world' : '/home/guest', 'ls');
    if (verb === 'cd') return say(t('哪也不用去，所有东西都挂载在这里了。', 'Nowhere to go—everything you need is mounted right here.'), 'ls');
    if (verb === 'll' || (verb === 'ls' && arg && arg.startsWith('-l'))) {
      const perm = state.ro ? 'dr--r--r--' : 'drwxr-xr-x';
      return say(objects.filter(has).map(id => perm + '  guest  ' + id).join('\n') || 'total 0', 'df -h');
    }
    if (extra.length) return say(t('一次只能操作一个挂载点。', 'One mount at a time.'), 'help', true);
    switch (verb) {
      case 'mount':
        if (!arg) return say([...state.mounted].map(name => '~/world/' + name + (state.ro ? ' (ro)' : '')).join('\n') ||
          t('挂载表为空。', 'No volumes mounted.'), state.mounted.size ? 'umount machine' : 'mount cat');
        return change(arg, true);
      case 'umount':
        if (!arg) return say('umount <name> | umount -a', 'umount machine');
        return change(arg, false);
      case 'ls':
        if (arg === '~/library') return say([...state.disks].join('  ') || '—', 'mount library');
        return say(objects.concat(disks).join('  '), 'df -h');
      case 'lsof':
      case 'ps':
        return say(has('cat') ? 'PID 9   cat   ' + {monitor:'~/world/machine/monitor', desk:'~/world/studio/desk', home:'~'}[state.perch] :
          t('没有猫进程。', 'No cat process.'), has('cat') ? 'pspsps' : 'mount cat');
      case 'pspsps': return moveCat();
      case 'cat': {
        if (arg === '/etc/motd') return say('Everything here can be unmounted.\nNothing here is permanent.\nExcept what you learned.', 'mount');
        const target = arg ? (aliases[arg.replace(/^~\/world\//, '')] || arg.replace(/^~\/world\//, '')) : '';
        if (target === 'coffee') return say(t('cat: java: 热饮，橘猫（PID 9）拒绝喝咖啡。', 'cat: java: hot liquid (PID 9 refuses).'), 'umount java');
        if (target === 'garden') return say(t('cat: node_modules: 文件太多（48,291 项），猫看累了。', 'cat: node_modules: too many files (48,291).'), 'umount node_modules');
        if (target === 'lamp') return say(t('cat: ruby: 亮晶晶的红宝石，不能啃。', 'cat: ruby: shiny gemstone, do not chew.'), 'umount ruby');
        if (target === 'python') return say(t('cat: python: 蓝黄小蛇正忙着传鼠标信号。', 'cat: python: busy carrying mouse packets.'), 'umount python');
        if (target === 'shell') return say(t('cat: shell: 贴近贝壳，听到了终端的嗡嗡声。', 'cat: shell: hold it to your ear to hear the terminal hum.'), 'df -h');
        if (target === 'lua') return say(t('cat: lua: 月亮太高，够不着。', 'cat: lua: too high to paw at.'), 'umount lua');
        if (!has('cat')) return say(t('这里没有猫。', 'No cat here.'), 'mount cat');
        if (arg === '--sleep') {
          if (state.ro) return say('Meow (immutable).', 'mount -o rw ~/world', true);
          rest();
          state.perch = has('studio') ? 'desk' : 'home';
          return say(has('studio') ? t('猫在桌上打起盹来。', 'The cat naps on the desk.') :
            has('landscape') ? t('猫飘在湖景前打盹。', 'The cat naps gently before the lake.') :
            t('猫蜷在 ~ 基线上打盹了。', 'The cat naps on the ~ baseline.'), 'umount cat');
        }
        wake();
        return say(state.ro ? 'Meow (immutable).' : 'Meow!', state.ro ? 'mount -o rw ~/world' : 'pspsps');
      }
      case 'mouse':
        if (!has('mouse')) return say(mouseStatus(), 'mount mouse', true);
        if (!arg) {
          if (!inspector.open) inspector.showModal();
        } else if (state.ro) {
          return say(t('只读文件系统：无法拨动鼠标开关。', 'Read-only file system: cannot flip mouse mode.'), 'mount -o rw ~/world', true);
        } else if (modes.includes(arg)) state.mode = arg;
        else return say('mouse usb | bt | 2.4g', 'mouse', true);
        return say(mouseStatus(), !has('machine') ? 'mount machine' :
          state.mode === '2.4g' && !state.receiver ? 'receiver in' : connection() ? 'mouse bt' : 'umount python', !!connection());
      case 'receiver':
        if (!['in','out'].includes(arg)) return say('receiver in | out', 'receiver in');
        if (state.ro) return say(t('只读文件系统：接收器拔不动。', 'Read-only file system: receiver locked.'), 'mount -o rw ~/world', true);
        if (arg === 'in' && !has('machine')) return say(t('先挂载电脑。', 'Mount the PC first.'), 'mount machine', true);
        state.receiver = arg === 'in';
        return say(mouseStatus(), state.receiver ? 'mouse 2.4g' : 'receiver in');
      case 'reboot': return change('-a', true);
      case 'desk': return openDesk('1');
      case 'clear': return log.replaceChildren();
      case 'help':
        return say('ls · df -h · man · mount · lsof · pspsps · mouse\nmount <name> / umount <name> · mount -o ro|rw ~/world\n' +
          t('支持语言名：java / ruby / python / node_modules / lua / shell。Tab 补全。',
            'Aliases: java / ruby / python / node_modules / lua / shell. Tab completes.'), 'df -h');
      default: say(t('没有这条命令。输入 help 查看。', 'Unknown command. Type help.'), 'help', true);
    }
  }

  function enter(focus = false) {
    open = true;
    render();
    if (!log.childElementCount) {
      if (!rebuildStep()) {
        line('~ $ mount ~/world', 'prompt');
        line(t('点一下杯子，就能卸载咖啡。', 'Tap the mug to unmount the coffee.'));
      }
      if (has('machine')) say(t('这台电脑能卸载自己吗？', 'Can this computer unmount itself?'), 'umount machine');
      else say(t('终端还在。', 'The shell lives on.'), rebuildStep());
    }
    if (!mounts.hidden) showMounts(false);
    if (focus) input.focus({preventScroll:true});
  }
  function exit() {
    showMounts(false);
    open = false;
    reset(true);
    render();
    log.replaceChildren();
    input.value = '';
    $('.launch').focus({preventScroll:true});
  }
  function execute(raw) {
    const command = raw.trim();
    if (!command) return;
    if (command === 'exit') return exit();
    if (!mounts.hidden) showMounts(false);
    if (open) {
      line('~ $ ' + command, 'prompt');
      history.push(command);
      index = history.length;
    }
    run(command);
    render();
  }

  const targets = [...objects, ...Object.keys(aliases), ...disks, '-a', '~/world', '~/library', ...objects.map(n => '~/world/' + n)];
  const completions = ['mount','umount','pspsps','lsof','ls','ls -la','ps','df -h','neofetch','man','java','python','ruby','node','npm install','lua','whoami','uname -a','pwd','sudo','vim','rm -rf /','cat --sleep','cat coffee','cat node_modules','cat ruby','cat shell','cat lua','mount -o ro ~/world','mount -o rw ~/world','help','clear','exit','reboot',
    ...modes.map(mode => 'mouse ' + mode), 'receiver in','receiver out',
    ...targets.flatMap(name => ['mount ' + name, 'umount ' + name])];
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Tab' && input.value && !event.shiftKey) {
      const options = completions.filter(c => c.toLowerCase().startsWith(input.value.toLowerCase()));
      if (!options.length || options.includes(input.value)) return;
      if (options.length === 1) {
        event.preventDefault();
        input.value = options[0];
      } else line(options.join('  '));
    }
    if (['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      index = Math.max(0, Math.min(history.length, index + (event.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[index] || '';
    }
  });
  $('#shell form').addEventListener('submit', event => {
    event.preventDefault();
    execute(input.value);
    input.value = '';
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !open || inspector.open || event.isComposing) return;
    if (!mounts.hidden) showMounts(false);
    else exit();
  });
  toggle.addEventListener('click', () => showMounts(mounts.hidden));
  for (const button of $$('.pick')) {
    button.dataset.run = 'umount ' + button.dataset.pick;
    button.setAttribute('aria-label', action(button.dataset.run));
  }
  for (const button of $$('[data-run],.switch,#accessory,#suggestion')) {
    button.addEventListener('click', () => {
      if (button.classList.contains('pick') && !open) enter(!touch.matches);
      execute(button.dataset.run);
    });
  }
  // 手机先看画面；只有明确点键盘或输入框才需要软键盘。
  const touch = matchMedia('(pointer: coarse), (max-width: 790px)');
  $('.launch').addEventListener('click', () => enter(!touch.matches));
  $('.close-shell').addEventListener('click', exit);
  $('#restore-library').addEventListener('click', () => execute('mount library'));
  $('.keyboard').addEventListener('click', () => enter(true));
  $('.shell-prop').addEventListener('click', () => {
    enter(!touch.matches);
    say(t('贝壳（Shell）里传来终端提示音。输入 help 或 df -h 试试。',
      'The seashell hums with a prompt. Try help or df -h.'), 'df -h');
  });
  $('.screen').addEventListener('click', () => {
    enter(!touch.matches && !connection());
    if (connection()) say(mouseStatus() + t('。请用键盘或翻转鼠标。', '. Use the keyboard or flip the mouse.'),
      has('mouse') ? 'mouse' : 'mount mouse', true);
  });
  for (const button of $$('.mouse-pad,.inspect')) {
    button.addEventListener('click', () => {
      if (!open) enter();
      execute('mouse');
    });
  }
  drive.addEventListener('click', () => execute(has('landscape') ? 'umount landscape' : 'mount landscape'));
  cat.addEventListener('click', () => open ? execute('pspsps') : wake());

  // 懒加载全屏互动书桌覆盖层（平时零 iframe，打开才挂载，关闭即销毁；透传 ?d= 分享布局短码）
  const deskModal = $('#desk-modal');
  function openDesk(mode = '1', sharedCode = '') {
    if (!deskModal) return;
    const lang = document.documentElement.lang === 'en' ? 'en' : 'zh';
    const theme = isNight() ? 'night' : 'day';
    const hash = new URLSearchParams({ embed: '1', lang });
    if (!sharedCode) hash.set('theme', theme);
    if (sharedCode) hash.set('d', sharedCode);
    else if (mode === 'showcase') hash.set('showcase', '1');
    else if (mode === 'edit') hash.set('edit', '1');
    const frame = document.createElement('iframe');
    frame.src = '/desk/#' + hash.toString();
    frame.title = 'mount ~/world';
    frame.allow = 'clipboard-write';
    deskModal.replaceChildren(frame);
    deskModal.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    frame.addEventListener('load', () => { try { frame.focus(); } catch {} });
  }
  function closeDesk() {
    if (!deskModal || deskModal.hidden) return;
    deskModal.hidden = true;
    deskModal.replaceChildren();
    document.documentElement.style.overflow = '';
    const sp = new URLSearchParams(location.search);
    if (sp.has('desk') || sp.has('d')) {
      sp.delete('desk');
      sp.delete('d');
      const next = location.pathname + (sp.toString() ? '?' + sp.toString() : '') + location.hash;
      try { history.replaceState(null, '', next); } catch {}
    }
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || !event.data) return;
    if (event.data.type === 'mount-world:close') closeDesk();
    if (event.data.type === 'mount-world:theme' && (event.data.theme === 'day' || event.data.theme === 'night')) {
      document.documentElement.dataset.theme = event.data.theme;
      const tb = $('#theme');
      if (tb) tb.setAttribute('aria-pressed', String(event.data.theme === 'night'));
      try { localStorage.setItem('theme', event.data.theme); } catch {}
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && deskModal && !deskModal.hidden) closeDesk();
  });

  $('.launch').hidden = false;
  const openDeskBtn = $('#open-desk');
  if (openDeskBtn) {
    openDeskBtn.hidden = false;
    openDeskBtn.addEventListener('click', () => openDesk('1'));
  }
  const shellDeskBtn = $('#shell-open-desk');
  if (shellDeskBtn) shellDeskBtn.addEventListener('click', () => openDesk('1'));

  for (const button of $$('.studio button')) button.disabled = false;
  resume();
  if (open) enter();
  else render();

  const initQuery = new URLSearchParams(location.search);
  const deskParam = initQuery.get('desk');
  const sharedDesk = initQuery.get('d') || '';
  if (sharedDesk || (deskParam && deskParam !== '0' && deskParam !== 'false')) {
    openDesk(deskParam || '1', sharedDesk);
  }
})();
