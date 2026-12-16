// 统一首页横幅与全屏互动书桌桥接器（单一 /desk/ 引擎：零重复加载、零状态丢失）
(() => {
  const wrap = document.querySelector('#hero-desk-wrap');
  const frame = document.querySelector('#desk-frame');
  if (!wrap || !frame) return;

  const root = document.documentElement;
  const openShellBtn = document.querySelector('#open-shell');
  const openDeskBtn = document.querySelector('#open-desk');
  const params = new URLSearchParams(location.search);
  const lang = root.lang && root.lang.startsWith('en') ? 'en' : 'zh';
  const currentTheme = () => root.dataset.theme === 'night' ? 'night' : 'day';

  const deskFlag = params.get('desk');
  const sharedCode = params.get('d');
  const startFull = !!(deskFlag || sharedCode);

  function buildSrc(asBanner) {
    const q = new URLSearchParams();
    q.set('lang', lang);
    q.set('theme', params.get('theme') || currentTheme());
    if (asBanner) q.set('banner', '1');
    if (sharedCode) q.set('d', sharedCode);
    if (deskFlag === 'showcase' || params.get('showcase') === '1') q.set('showcase', '1');
    if (params.get('edit') === '1') q.set('edit', '1');
    if (params.get('panel')) q.set('panel', params.get('panel'));
    if (params.get('toast')) q.set('toast', params.get('toast'));
    return '/desk/?' + q.toString();
  }

  let isFull = startFull;
  function setFull(on, opts = {}) {
    isFull = on;
    wrap.classList.toggle('is-full', on);
    root.classList.toggle('desk-open', on);
    if (on) root.classList.remove('banner-panel-open');
    try {
      frame.contentWindow && frame.contentWindow.postMessage({
        type: 'mount-world:mode',
        banner: !on,
        openShell: !!opts.openShell,
        edit: !!opts.edit,
      }, '*');
    } catch {}
    if (!on && (params.has('desk') || params.has('d'))) {
      params.delete('desk');
      params.delete('d');
      params.delete('showcase');
      params.delete('edit');
      const qs = params.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  }

  // 启动唯一活体书桌 iframe（横幅或直达全屏）
  frame.src = buildSrc(!startFull);
  if (startFull) {
    wrap.classList.add('is-full');
    root.classList.add('desk-open');
  }

  if (openShellBtn) {
    openShellBtn.addEventListener('click', () => {
      if (window.innerWidth <= 860) setFull(true, { openShell: true });
      else {
        try { frame.contentWindow && frame.contentWindow.postMessage({ type: 'mount-world:open-shell' }, '*'); } catch {}
      }
    });
  }
  if (openDeskBtn) openDeskBtn.addEventListener('click', () => setFull(true));

  // 双向主题同步：博客顶栏日夜按钮 <-> 书桌太阳/月亮
  const themeBtn = document.querySelector('#theme');
  new MutationObserver(() => {
    try {
      frame.contentWindow && frame.contentWindow.postMessage({
        type: 'mount-world:theme',
        theme: currentTheme(),
      }, '*');
    } catch {}
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'mount-world:expand') {
      root.classList.remove('banner-panel-open');
      wrap.classList.add('is-full');
      root.classList.add('desk-open');
      isFull = true;
    } else if (d.type === 'mount-world:panel') {
      root.classList.toggle('banner-panel-open', !!d.open && !isFull);
    } else if (d.type === 'mount-world:scroll-posts') {
      const shelf = document.querySelector('#shelf');
      if (shelf) shelf.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (d.type === 'mount-world:close') {
      root.classList.remove('banner-panel-open');
      setFull(false);
    } else if (d.type === 'mount-world:theme' && (d.theme === 'day' || d.theme === 'night')) {
      if (root.dataset.theme !== d.theme) {
        root.dataset.theme = d.theme;
        if (themeBtn) themeBtn.setAttribute('aria-pressed', String(d.theme === 'night'));
        try { localStorage.setItem('theme', d.theme); } catch {}
      }
    }
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isFull) setFull(false);
  });
})();
