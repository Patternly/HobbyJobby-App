const { chromium } = require('playwright');
const path = require('path');
const root = '/home/user/hobbyjobby-app';
const F = (p) => 'file://' + path.join(root, 'node_modules/@expo-google-fonts', p);
const frames = [
  ['1-home', '#FFF8EA', '#2B2118', '#B3261E', 'Create something.', 'Kits, threads, yarn and fabric in one craft shop'],
  ['2-kit', '#F2B807', '#2B2118', '#2B2118', 'Over 2,000 cross stitch kits', 'Size, stitches, colours and skill level on every kit'],
  ['3-colours', '#2F6496', '#FFF8EA', '#F2B807', 'Pick every thread colour', 'DMC, Anchor and Luca-S, by number or by colour'],
  ['4-yarn', '#3C7A3F', '#FFF8EA', '#F2B807', 'Yarn in every shade', 'Choose your colour and add it in one tap'],
  ['5-basket', '#B3261E', '#FFF8EA', '#F2B807', 'Free UK delivery over £35', 'Secure checkout inside the app'],
  ['6-chat', '#2B2118', '#FFF8EA', '#F2B807', 'Ask the HobbyJobby Coach', 'Help with products, delivery and orders'],
];
const X = (c, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" stroke="${c}" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>`;
(async () => {
  const b = await chromium.launch();
  for (const [store, H] of [['hobbyjobby', 2796], ['play', 2580]]) {
    const p = await b.newPage({ viewport: { width: 1290, height: H }, deviceScaleFactor: 1 });
    for (const [name, bg, ink, hi, head, sub] of frames) {
      const src = store === 'play' ? `file:///mnt/project-files/hobbyjobby-app/store-screenshots/play-${name}.jpg` : `file://${root}/store/raw/hobbyjobby-${name}.jpg`;
      const pw = store === 'play' ? 860 : 930;
      const html = `<style>
        @font-face{font-family:Fr;src:url(${F('fraunces/900Black/Fraunces_900Black.ttf')})}
        @font-face{font-family:Nu;src:url(${F('nunito-sans/800ExtraBold/NunitoSans_800ExtraBold.ttf')})}
        *{margin:0;box-sizing:border-box} body{width:1290px;height:${H}px;background:${bg};overflow:hidden;position:relative;font-family:Nu}
        .dots{position:absolute;inset:0;background-image:radial-gradient(${ink}22 3px,transparent 3.4px);background-size:44px 44px}
        .top{position:absolute;left:90px;right:90px;top:110px;text-align:center}
        .xs{display:flex;gap:14px;justify-content:center;margin-bottom:34px}
        h1{font-family:Fr;font-size:${head.length > 22 ? 112 : 128}px;line-height:1.02;color:${ink};letter-spacing:-2px;text-wrap:balance}
        p{font-size:50px;line-height:1.25;color:${ink};opacity:.88;margin-top:30px;text-wrap:balance}
        .phone{position:absolute;left:50%;transform:translateX(-50%);top:${store === 'play' ? 600 : 650}px;width:${pw + 44}px;border-radius:120px;background:#17110d;padding:22px;box-shadow:0 40px 120px rgba(0,0,0,.35)}
        .phone img{display:block;width:${pw}px;border-radius:100px}
      </style><div class="dots"></div>
      <div class="top"><div class="xs">${(bg === '#FFF8EA' ? ['#B3261E', '#F2B807', '#3C7A3F', '#2F6496'] : [hi, hi, hi, hi]).map((c) => X(c, 64)).join('')}</div><h1>${head}</h1><p>${sub}</p></div>
      <div class="phone"><img src="${src}"></div>`;
      require('fs').writeFileSync(path.join(__dirname, 'f.html'), '<!doctype html><meta charset="utf-8">' + html);
      await p.goto('file://' + path.join(__dirname, 'f.html'));
      await p.waitForFunction(() => document.fonts.ready.then(() => [...document.images].every((i) => i.complete)));
      await p.waitForTimeout(300);
      const out = store === 'play' ? `/mnt/project-files/hobbyjobby-app/store-screenshots/designed-play-${name}.jpg` : `${root}/store/screenshots/hobbyjobby-${name}.jpg`;
      await p.screenshot({ path: out, type: 'jpeg', quality: 90 });
    }
    await p.close();
  }
  await b.close();
})();
