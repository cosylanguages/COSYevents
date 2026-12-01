const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.goto('http://127.0.0.1:12000/debatable-relatable.html', { waitUntil: 'load' });
  await p.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.body.classList.toggle('theme-dark', true);
    const s = document.createElement('style');
    s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.head.appendChild(s);
  });
  for (const wait of [0, 50, 250, 600]) {
    await p.waitForTimeout(wait ? wait : 1);
    const r = await p.evaluate(() => {
      const spans = [...document.querySelectorAll('.history-session .club-tag')].slice(0, 3);
      return {
        anims: document.getAnimations().length,
        tags: spans.map(s => {
          const cs = getComputedStyle(s);
          return { text: s.textContent.trim(), color: cs.color, bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0, 40), tr: cs.transitionProperty };
        }),
      };
    });
    console.log('wait', wait, JSON.stringify(r));
  }
  await b.close();
})();
