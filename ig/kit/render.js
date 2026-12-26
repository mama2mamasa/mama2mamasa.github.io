// من أم لأم: Instagram carousel renderer (1080x1350, 4:5)
// Usage: node ig/kit/render.js <spec.json> <out_dir>
// Writes out_dir/01.png, 02.png ... (2160x2700 at deviceScaleFactor 2)
// Product photos: "image" on cover/product, "imageA"/"imageB" on compare (and cover, for two products) (local file path,
// absolute or relative to the spec file). White/transparent margins are trimmed automatically.
// In any text, wrap words in [[...]] to color them coral.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const KIT = __dirname;
const AR = 'U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const LA = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const face = (fam, file, w) => ['arabic', 'latin'].map(s =>
  `@font-face{font-family:'${fam}';font-weight:${w};font-display:block;src:url('file://${KIT}/fonts/${file}-${w}-${s}.woff2') format('woff2');unicode-range:${s === 'arabic' ? AR : LA};}`).join('\n');
const FONTS = [
  face('Messiri', 'ElMessiri', 500), face('Messiri', 'ElMessiri', 700),
  face('Plex', 'IBMPlexSansArabic', 300), face('Plex', 'IBMPlexSansArabic', 400),
  face('Plex', 'IBMPlexSansArabic', 500), face('Plex', 'IBMPlexSansArabic', 700),
].join('\n');

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = s => esc(s).replace(/\[\[(.+?)\]\]/g, '<em>$1</em>').replace(/\n/g, '<br>');
const AD = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

const HEART = (c, o = 1) => `<svg viewBox="0 0 100 92" xmlns="http://www.w3.org/2000/svg"><path fill="${c}" fill-opacity="${o}" d="M50 90C22 68 2 50 2 28 2 13 14 2 28 2c9 0 17 5 22 12C55 7 63 2 72 2c14 0 26 11 26 26 0 22-20 40-48 62z"/></svg>`;
const CHECK = `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const cell = s => rich(s).replace(/✓/g, `<span class="ck">${CHECK}</span>`);
const CROSS = `<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;

const CSS = `
${FONTS}
:root{--bg:#FAF5EF;--paper:#FFFFFF;--ink:#2D2226;--soft:#5E4F4C;--muted:#9A8A85;--coral:#E4605A;--blush:#F8E7E1;--teal:#2A9D8F;--mint:#E4F2EE;--line:#EEE3DA}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;overflow:hidden}
.bg{position:absolute;inset:0;overflow:hidden;pointer-events:none}
body{background:var(--bg);color:var(--ink);font-family:Plex,sans-serif;direction:rtl;overflow:hidden;position:relative}
em{font-style:normal;color:var(--coral)}
.deco{position:absolute;width:560px;left:-170px;bottom:-170px;transform:rotate(-14deg)}
.deco2{position:absolute;width:150px;right:-40px;top:300px;transform:rotate(18deg)}
.top{position:absolute;top:64px;right:80px;left:80px;display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:16px;font-family:Messiri;font-weight:700;font-size:32px;color:var(--ink)}
.brand .logo{width:58px;height:58px;border-radius:50%;background:var(--coral);display:flex;align-items:center;justify-content:center}
.brand .logo svg{width:34px}
.count{font-size:26px;color:var(--muted);font-weight:500;letter-spacing:1px}
.bottom{position:absolute;bottom:60px;right:80px;left:80px;display:flex;justify-content:space-between;align-items:center;font-size:26px;color:var(--muted)}
.handle{direction:ltr;font-weight:500}
.swipe{display:flex;align-items:center;gap:12px;color:var(--coral);font-weight:700}
.swipe i{display:inline-block;width:46px;height:3px;background:var(--coral);border-radius:3px;position:relative}
.swipe i:after{content:'';position:absolute;left:-2px;top:-7px;width:14px;height:14px;border-left:3px solid var(--coral);border-bottom:3px solid var(--coral);transform:rotate(45deg)}
.main{position:absolute;top:170px;bottom:150px;right:80px;left:80px;display:flex;flex-direction:column;justify-content:center}
.pill{align-self:flex-start;background:var(--blush);color:var(--coral);font-weight:700;font-size:28px;padding:12px 30px;border-radius:99px;margin-bottom:44px}
.pill.teal{background:var(--mint);color:var(--teal)}
h1{font-family:Messiri;font-weight:700;font-size:96px;line-height:1.32;letter-spacing:0}
h2{font-family:Messiri;font-weight:700;font-size:68px;line-height:1.35;margin-bottom:40px}
.lead{font-size:40px;line-height:1.75;color:var(--soft);margin-top:40px;font-weight:400}
.rule{width:120px;height:6px;border-radius:6px;background:var(--coral);margin-top:48px}
.big{font-family:Messiri;font-weight:700;font-size:62px;line-height:1.5}
.body{font-size:38px;line-height:1.8;color:var(--soft);margin-top:34px}
.src{align-self:flex-start;margin-top:48px;display:flex;align-items:center;gap:14px;font-size:27px;color:var(--teal);font-weight:500;background:var(--mint);padding:14px 26px;border-radius:16px}
.src b{font-weight:700}
.items{display:flex;flex-direction:column;gap:24px}
.item{display:flex;align-items:center;gap:30px;background:var(--paper);border:2px solid var(--line);border-radius:28px;padding:30px 34px;font-size:37px;line-height:1.6;font-weight:500}
.num{flex:none;width:66px;height:66px;border-radius:50%;background:var(--coral);color:#fff;font-family:Messiri;font-weight:700;font-size:36px;display:flex;align-items:center;justify-content:center;padding-top:4px}
.card{background:var(--paper);border:2px solid var(--line);border-radius:36px;padding:52px 56px}
.brandname{font-size:30px;color:var(--muted);font-weight:500;letter-spacing:.5px}
.pname{font-family:Messiri;font-weight:700;font-size:64px;line-height:1.3;margin:8px 0 34px}
.pts{display:flex;flex-direction:column;gap:20px}
.pt{display:flex;gap:20px;align-items:flex-start;font-size:35px;line-height:1.55}
.pt svg{flex:none;width:44px;height:44px;color:var(--teal);margin-top:4px}
.fit{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:30px}
.box{border-radius:30px;padding:34px 34px;font-size:33px;line-height:1.55}
.box h4{font-family:Messiri;font-weight:700;font-size:36px;margin-bottom:12px;display:flex;align-items:center;gap:12px}
.box h4 svg{width:36px;height:36px}
.box.yes{background:var(--mint)} .box.yes h4{color:var(--teal)}
.box.no{background:var(--blush)} .box.no h4{color:var(--coral)}
.cmp{background:var(--paper);border:2px solid var(--line);border-radius:36px;overflow:hidden;flex:none}
.cmp .head{display:grid;grid-template-columns:1.05fr 1fr 1fr}
.cmp .head div{padding:32px 20px;text-align:center;font-family:Messiri;font-weight:700;font-size:36px;line-height:1.3;display:flex;align-items:center;justify-content:center}
.cmp .head .a{background:var(--coral);color:#fff}
.cmp .head .b{background:var(--teal);color:#fff}
.cmp .row{display:grid;grid-template-columns:1.05fr 1fr 1fr;border-top:2px solid var(--line)}
.cmp .row div{padding:26px 22px;text-align:center;font-size:31px;line-height:1.45;display:flex;align-items:center;justify-content:center}
.cmp .row .l{font-weight:700;background:#FCF8F4;color:var(--ink)}
.ck{display:inline-flex;width:44px;height:44px;color:var(--teal);vertical-align:middle;margin-inline-end:6px}.ck svg{width:44px;height:44px}
.verdict{margin-top:30px;background:var(--blush);border-radius:30px;padding:32px 40px;font-size:34px;line-height:1.6;font-weight:500}
.verdict b{color:var(--coral);font-family:Messiri;font-size:36px}
.shot{background:#fff;border:2px solid var(--line);border-radius:36px;display:flex;align-items:center;justify-content:center;padding:36px;min-height:0}
.shot img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.cover-img{justify-content:flex-start;padding-top:20px}
.cover-img .pill{margin-bottom:28px}
.cover-img h1{font-size:80px;line-height:1.28}
.cover-img .lead{font-size:35px;line-height:1.6;margin-top:20px}
.shot.two{gap:40px}.shot.two img{max-width:calc(50% - 20px)}
.cover-img .shot{flex:1 1 0;margin-top:36px;min-height:360px}
.prod-img .shot{flex:0 0 400px;margin-bottom:-2px;border-bottom:0;border-radius:36px 36px 0 0;padding:34px 40px 10px}
.prod-img .card{padding:26px 50px 36px;border-top:0;border-radius:0 0 36px 36px}
.prod-img .brandname{font-size:27px}
.prod-img .pname{font-size:50px;margin:4px 0 18px}
.prod-img .pts{gap:10px}
.prod-img .pt{font-size:32px;line-height:1.5}
.prod-img .pt svg{width:38px;height:38px}
.prod-img .fit{margin-top:22px}
.prod-img .box{padding:24px 28px;font-size:30px;line-height:1.5}
.prod-img .box h4{font-size:33px;margin-bottom:6px}
.cmp .photos{display:grid;grid-template-columns:1.05fr 1fr 1fr}
.cmp .photos div{height:215px;padding:20px;display:flex;align-items:center;justify-content:center}
.cmp .photos img{max-width:100%;max-height:100%;object-fit:contain}
.cmp-img .head div{padding:18px 14px;font-size:33px}
.cmp-img .row div{padding:14px 16px;font-size:29px}
.cmp-img .verdict{margin-top:24px;padding:24px 34px;font-size:32px}
.cta{align-items:center;text-align:center}
.cta .heart{width:150px;margin-bottom:40px}
.cta h2{margin-bottom:24px}
.chips{display:flex;flex-direction:column;gap:22px;width:100%;margin-top:30px}
.chip{background:var(--paper);border:2px solid var(--line);border-radius:28px;padding:28px 30px;font-size:36px;font-weight:500;display:flex;gap:18px;align-items:center;justify-content:center}
.q{margin-top:44px;font-family:Messiri;font-weight:700;font-size:44px;line-height:1.5;color:var(--coral)}
.disc{margin-top:28px;font-size:26px;color:var(--muted)}
`;

const shot = (...srcs) => `<div class="shot${srcs.length > 1 ? ' two' : ''}">${srcs.map(u => `<img src="${u}">`).join('')}</div>`;
const photosOf = s => (s.imageA && s.imageB ? [s.imageA, s.imageB] : s.image ? [s.image] : []);

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
// Read a local photo, trim its white/transparent margins, return a data URL.
async function loadPhoto(page, file) {
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime) throw new Error('unsupported image type: ' + file);
  const url = `data:${mime};base64,` + fs.readFileSync(file).toString('base64');
  const out = await page.evaluate(async url => {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { return null; }
    const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 12 && Math.min(d[i], d[i + 1], d[i + 2]) < 252) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (x1 < 0) return null;
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const o = Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    return { url: o.toDataURL('image/png'), size: Math.max(cw, ch) };
  }, url);
  if (!out) throw new Error('not a readable product photo: ' + file);
  if (out.size < 500) console.warn(`WARNING low resolution photo (${out.size}px): ${file}`);
  return out.url;
}

function slideHTML(s, i, n) {
  const last = i === n - 1;
  const top = `<div class="top"><div class="brand"><span class="logo">${HEART('#FAF5EF')}</span>من أم لأم</div><div class="count">${AD(i + 1)} / ${AD(n)}</div></div>`;
  const bottom = `<div class="bottom"><span class="handle">@mama2mamasa</span>${last ? '' : '<span class="swipe">اسحبي <i></i></span>'}</div>`;
  let deco = '', main = '';
  switch (s.type) {
    case 'cover':
      deco = `<div class="bg"><div class="deco">${HEART('#F3DCD4', .7)}</div></div>`;
      main = `<div class="main${photosOf(s).length ? ' cover-img' : ''}">${s.pill ? `<span class="pill">${esc(s.pill)}</span>` : ''}<h1>${rich(s.title)}</h1>${s.sub ? `<p class="lead">${rich(s.sub)}</p>` : ''}${photosOf(s).length ? shot(...photosOf(s)) : '<span class="rule"></span>'}</div>`;
      break;
    case 'fact':
      deco = `<div class="bg"><div class="deco2">${HEART('#F3DCD4', .8)}</div></div>`;
      main = `<div class="main">${s.label ? `<span class="pill teal">${esc(s.label)}</span>` : ''}<p class="big">${rich(s.text)}</p>${s.body ? `<p class="body">${rich(s.body)}</p>` : ''}${s.source ? `<span class="src">المصدر: <b>${esc(s.source)}</b></span>` : ''}</div>`;
      break;
    case 'list':
      main = `<div class="main">${s.label ? `<span class="pill">${esc(s.label)}</span>` : ''}<h2>${rich(s.title)}</h2><div class="items">${(s.items || []).map((t, k) => `<div class="item"><span class="num">${AD(k + 1)}</span><span>${rich(t)}</span></div>`).join('')}</div></div>`;
      break;
    case 'product':
      main = `<div class="main${s.image ? ' prod-img' : ''}">${s.image ? shot(s.image) : ''}<div class="card">${s.brand ? `<div class="brandname">${esc(s.brand)}</div>` : ''}<div class="pname">${rich(s.name)}</div><div class="pts">${(s.points || []).map(t => `<div class="pt">${CHECK}<span>${rich(t)}</span></div>`).join('')}</div></div>
        <div class="fit"><div class="box yes"><h4>${CHECK}يناسبك لو</h4>${rich(s.fit)}</div><div class="box no"><h4>${CROSS}ما يناسبك لو</h4>${rich(s.nofit)}</div></div></div>`;
      break;
    case 'compare':
      main = `<div class="main${s.imageA && s.imageB ? ' cmp-img' : ''}">${s.title ? `<h2 style="font-size:58px;margin-bottom:${s.imageA && s.imageB ? 22 : 34}px">${rich(s.title)}</h2>` : ''}<div class="cmp">${s.imageA && s.imageB ? `<div class="photos"><div></div><div><img src="${s.imageA}"></div><div><img src="${s.imageB}"></div></div>` : ''}<div class="head"><div></div><div class="a">${rich(s.a)}</div><div class="b">${rich(s.b)}</div></div>${(s.rows || []).map(r => `<div class="row"><div class="l">${rich(r[0])}</div><div>${cell(r[1])}</div><div>${cell(r[2])}</div></div>`).join('')}</div>${s.verdict ? `<div class="verdict"><b>الخلاصة: </b>${rich(s.verdict)}</div>` : ''}</div>`;
      break;
    case 'cta':
      main = `<div class="main cta"><div class="heart">${HEART('#E4605A')}</div><h2>${rich(s.title || 'احفظي المنشور\nعشان ترجعين له')}</h2><div class="chips"><div class="chip">🔖 احفظيه لوقت الحاجة</div><div class="chip">🔗 الرابط في البايو</div></div>${s.question ? `<p class="q">${rich(s.question)}</p>` : ''}<p class="disc">(رابط عمولة) #إعلان · السعر يتغير، شيكي عليه من الرابط</p></div>`;
      break;
    default: throw new Error('unknown slide type ' + s.type);
  }
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${deco}${top}${main}${bottom}</body></html>`;
}

(async () => {
  const [specPath, outDir] = process.argv.slice(2);
  if (!specPath || !outDir) { console.error('usage: node render.js spec.json out_dir'); process.exit(1); }
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const slides = spec.slides;
  if (!slides || slides.length < 2 || slides.length > 10) throw new Error('need 2..10 slides');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  const files = [];
  const specDir = path.dirname(path.resolve(specPath));
  for (const s of slides) for (const key of ['image', 'imageA', 'imageB'])
    if (s[key]) s[key] = await loadPhoto(page, path.resolve(specDir, s[key]));
  if (!slides.some(s => s.image || s.imageA)) console.warn('WARNING no product photo in this carousel');
  for (let i = 0; i < slides.length; i++) {
    const html = path.join(outDir, `.slide${i}.html`);
    fs.writeFileSync(html, slideHTML(slides[i], i, slides.length));
    await page.goto('file://' + html);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
    // overflow check: main content must fit between header and footer
    const over = await page.evaluate(() => { const m = document.querySelector('.main'); return m.scrollHeight > m.clientHeight + 2; });
    if (over) console.warn(`WARNING slide ${i + 1}: content overflows, shorten the text`);
    const f = path.join(outDir, String(i + 1).padStart(2, '0') + '.png');
    await page.screenshot({ path: f });
    fs.unlinkSync(html);
    files.push(f);
  }
  await browser.close();
  console.log(files.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });
