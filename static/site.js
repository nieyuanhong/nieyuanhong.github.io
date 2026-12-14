const theme = document.querySelector('#theme');
const root = document.documentElement;
theme.setAttribute('aria-pressed', root.dataset.theme === 'night');
theme.addEventListener('click', () => {
  const night = root.dataset.theme !== 'night';
  root.dataset.theme = night ? 'night' : 'day';
  theme.setAttribute('aria-pressed', night);
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

for (const link of document.querySelectorAll('a.lang[hreflang]')) {
  link.addEventListener('click', () => {
    try { localStorage.setItem('lang', link.getAttribute('hreflang')); } catch {}
  });
}

for (const plot of document.querySelectorAll('.pass-plot')) {
  const picker = plot.querySelector('select');
  picker.disabled = false;
  picker.addEventListener('change', () => {
    for (const row of plot.querySelectorAll('.pass-row')) {
      const ms = Number(row.dataset.times.split(',')[picker.selectedIndex]);
      row.querySelector('span').style.setProperty('--ms', ms);
      row.querySelector('b').textContent = Math.round(ms).toLocaleString('en-US') + ' ms';
    }
  });
}

for (const bench of document.querySelectorAll('.bench')) {
  const buttons = bench.querySelectorAll('button');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', other === button);
      bench.querySelector('output strong').textContent = button.dataset.mib;
      bench.querySelector('output b').textContent = button.dataset.evicted;
      bench.querySelector('.meter div').style.width = Number(button.dataset.mib) / 10 + '%';
    });
  }
}
