// Google Play のストア画像を 15 言語分作る（スクリーンショット 4 枚 + フィーチャーグラフィック）。
//   出力: fastlane/metadata/android/<locale>/images/phoneScreenshots/1.png … 4.png（1080×1920）
//         fastlane/metadata/android/<locale>/images/featureGraphic.png（1024×500）
// ゲーム画面は ja-JP だけ日本語版、それ以外は英語版（ゲームは日本語と英語に対応）。
// 画面の上に、その言語の短いキャプションの帯を入れる。フィーチャーグラフィックには、
// Google Play に登録済みのその言語のタイトルを入れる（下の TITLES。2026-12-14 に Google Play のストアページから取得）。
//
// 使い方: npm run build:app && FONT_DIR=<Noto フォントのフォルダ> node scripts/play-store-images.js
//   FONT_DIR には NotoSans.ttf / NotoSansJP.ttf / NotoSansKR.ttf / NotoSansTC.ttf / NotoSansArabic.ttf / NotoSansThai.ttf
//   （google/fonts の ofl/notosans* にある可変フォント。SIL Open Font License）を置く。Playwright が必要。
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const outRoot = path.join(root, 'fastlane', 'metadata', 'android');
const gameUrl = 'file://' + path.join(root, 'www', 'index.html');
const FONT_DIR = process.env.FONT_DIR;
if (!FONT_DIR || !fs.existsSync(path.join(FONT_DIR, 'NotoSans.ttf'))) {
  console.error('FONT_DIR に Noto フォントを置いてください（このファイルの先頭のコメント参照）');
  process.exit(1);
}

// Google Play に登録済みのタイトル（変えない）
const TITLES = {
  'ja-JP': 'さんきゅうやきとり：焼き加減を見極める焼き鳥屋さんゲーム',
  'en-US': 'Yakitori Grill: ASMR Cooking',
  'es-419': 'Yakitori: Parrilla ASMR',
  'pt-BR': 'Yakitori: Churrasco ASMR',
  'de-DE': 'Yakitori-Grill: ASMR Kochen',
  'fr-FR': 'Yakitori Grill : cuisine ASMR',
  'it-IT': 'Yakitori Grill: cucina ASMR',
  'ko-KR': '땡큐 야키토리: 꼬치구이 ASMR',
  'zh-TW': '三Q烤雞串：炭火燒烤ASMR',
  'id': 'Yakitori Grill: Masak ASMR',
  'ru-RU': 'Якитори-гриль: ASMR-кулинария',
  'vi': 'Nướng Yakitori: Nấu ăn ASMR',
  'tr-TR': 'Yakitori Izgara: ASMR Yemek',
  'th': 'ร้านยากิโทริ: ทำอาหาร ASMR',
  'ar': 'شواية ياكيتوري: طبخ ASMR',
};

// キャプション（1 枚 1 文）。1: トップ画面 2: 網の上の串 3: あそびかた（お品書き） 4: 結果画面
const CAPTIONS = {
  'ja-JP': ['炭火の焼き鳥屋さんを切り盛りしよう', 'メーターが金色になったら上へフリック', '焼き時間がちがう5種類の串', '本日の売上と称号をチェック'],
  'en-US': ['Run your own charcoal yakitori stand', 'Flick up when the meter turns gold', 'Five skewers, each with its own grill time', "See today's sales and your rank"],
  'es-419': ['Atiende tu propio puesto de yakitori', 'Desliza hacia arriba cuando el medidor esté dorado', 'Cinco brochetas con distinto tiempo de asado', 'Mira las ventas del día y tu rango'],
  'pt-BR': ['Comande sua própria barraca de yakitori', 'Deslize para cima quando o medidor ficar dourado', 'Cinco espetinhos, cada um com seu tempo de grelha', 'Veja as vendas do dia e sua classificação'],
  'de-DE': ['Führe deinen eigenen Yakitori-Stand', 'Wische nach oben, wenn die Anzeige golden ist', 'Fünf Spieße mit unterschiedlicher Grillzeit', 'Sieh dir den Tagesumsatz und deinen Rang an'],
  'fr-FR': ['Tenez votre propre stand de yakitori', 'Glissez vers le haut quand la jauge devient dorée', 'Cinq brochettes, chacune avec son temps de cuisson', 'Découvrez les ventes du jour et votre rang'],
  'it-IT': ['Gestisci il tuo chiosco di yakitori', "Scorri verso l'alto quando l'indicatore diventa dorato", 'Cinque spiedini, ognuno con il suo tempo di cottura', 'Guarda gli incassi del giorno e il tuo grado'],
  'ko-KR': ['숯불 야키토리 가게를 운영해 보세요', '게이지가 금색이 되면 위로 튕기세요', '굽는 시간이 다른 5가지 꼬치', '오늘의 매출과 칭호를 확인하세요'],
  'zh-TW': ['經營你的炭火烤雞串小店', '量表變成金色時往上滑', '五種烤串，燒烤時間各不相同', '查看今日營業額與稱號'],
  'id': ['Kelola kedai yakitori arang milikmu', 'Usap ke atas saat meteran berwarna emas', 'Lima jenis sate, waktu panggang berbeda-beda', 'Lihat penjualan hari ini dan peringkatmu'],
  'ru-RU': ['Управляйте своей якитори-закусочной', 'Смахните вверх, когда шкала станет золотой', 'Пять видов шашлычков с разным временем жарки', 'Узнайте выручку за день и свой ранг'],
  'vi': ['Điều hành quầy yakitori nướng than của bạn', 'Vuốt lên khi thanh đo chuyển sang màu vàng', 'Năm loại xiên, mỗi loại nướng một thời gian riêng', 'Xem doanh thu hôm nay và danh hiệu của bạn'],
  'tr-TR': ['Kendi yakitori tezgâhını işlet', 'Gösterge altın rengine dönünce yukarı kaydır', 'Her biri farklı pişme süresine sahip beş şiş', 'Günün satışlarını ve unvanını gör'],
  'th': ['บริหารร้านยากิโทริเตาถ่านของคุณเอง', 'ปัดขึ้นเมื่อเกจเปลี่ยนเป็นสีทอง', 'ไม้เสียบ 5 แบบ เวลาย่างไม่เหมือนกัน', 'ดูยอดขายวันนี้และระดับของคุณ'],
  'ar': ['أدِر كشك الياكيتوري الخاص بك', 'اسحب للأعلى عندما يصبح المؤشر ذهبيًا', 'خمسة أنواع من الأسياخ لكل منها وقت شواء مختلف', 'شاهد مبيعات اليوم ورتبتك'],
};
const LOCALES = Object.keys(TITLES);
const RTL = new Set(['ar']);
const HTML_LANG = { 'ja-JP': 'ja', 'ko-KR': 'ko', 'zh-TW': 'zh-Hant', th: 'th', ar: 'ar' };

const fontFace = () => [
  ['Noto Sans', 'NotoSans.ttf'], ['Noto Sans JP', 'NotoSansJP.ttf'], ['Noto Sans KR', 'NotoSansKR.ttf'],
  ['Noto Sans TC', 'NotoSansTC.ttf'], ['Noto Sans Arabic', 'NotoSansArabic.ttf'], ['Noto Sans Thai', 'NotoSansThai.ttf'],
].map(([f, file]) => `@font-face{font-family:'${f}';src:url('file://${path.join(FONT_DIR, file)}');font-weight:100 900;}`).join('\n');
// 言語ごとにその文字のフォントを先頭にする（漢字の字形を言語に合わせるため）
const FAMILY = {
  'ja-JP': "'Noto Sans JP','Noto Sans'", 'ko-KR': "'Noto Sans KR','Noto Sans'", 'zh-TW': "'Noto Sans TC','Noto Sans'",
  ar: "'Noto Sans Arabic','Noto Sans'", th: "'Noto Sans Thai','Noto Sans'",
};
const family = (loc) => FAMILY[loc] || "'Noto Sans','Noto Sans JP'";

// ---------- 1. ゲーム画面を撮る（日本語・英語 各 4 場面、1080×1620） ----------
async function captureGame(b, lang, dir) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 540 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto(gameUrl + '?lang=' + lang);
  await p.evaluate(() => { try { localStorage.setItem('yakitori-best', '240'); } catch (e) {} renderBest(); });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  const shot = (n) => p.screenshot({ path: path.join(dir, `${lang}-${n}.png`) });

  await shot(1); // トップ画面

  await p.evaluate(() => { startGameWithSound(); });
  await p.waitForTimeout(700);
  await p.evaluate(() => {
    game.spawnInterval = 1e9;
    game.yakitoris.forEach((y) => y.element.remove());
    game.yakitoris = [];
    const kinds = ['negima', 'tebasaki', 'tsukune', 'reba'];
    const progress = { negima: 0.75, tebasaki: 0.85, tsukune: 0.45, reba: 0.15 };
    const orig = Math.random;
    kinds.forEach((k) => {
      const seq = [0, SKEWER_KEYS.indexOf(k) / SKEWER_KEYS.length + 0.01];
      let n = 0;
      Math.random = () => seq[n++ % 2];
      game.spawnYakitori();
    });
    Math.random = orig;
    game.yakitoris.forEach((y) => { y.cookTime = progress[y.typeKey] * y.targetTime; });
    game.updateYakitoris(0);
    game.score = 85; document.getElementById('score').textContent = '85';
    game.misses = 1; renderLives(1, 5);
    game.showReaction(T().good(skewerName(SKEWER_TYPES.tebasaki), 20), 'good', true);
    document.getElementById('customer').textContent = '👨‍💼';
    game.paused = true;
  });
  await p.waitForTimeout(400);
  await shot(2); // 網の上の串

  await p.evaluate(() => { game.gameRunning = false; showScreen('howto'); });
  await p.waitForTimeout(300);
  await shot(3); // あそびかた（お品書き）

  await p.evaluate(() => {
    showScreen('playing');
    game.gameRunning = true; game.paused = false;
    game.score = 265; game.continuesUsed = 0;
    game.gameOver();
  });
  await p.waitForTimeout(500);
  await shot(4); // 結果画面
  await ctx.close();
}

// ---------- 2. キャプションの帯を付けて 1080×1920 にする ----------
async function compose(page, loc, n, gamePng, outFile) {
  const rtl = RTL.has(loc);
  const img = 'data:image/png;base64,' + fs.readFileSync(gamePng).toString('base64');
  const html = `<!doctype html><html lang="${HTML_LANG[loc] || loc.split('-')[0]}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
    ${fontFace()}
    html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#1a120d}
    .band{position:absolute;left:0;top:0;width:1080px;height:300px;box-sizing:border-box;padding:0 70px;
      display:flex;align-items:center;justify-content:center;text-align:center;
      background:linear-gradient(180deg,#26386a,#1d2b4f);border-bottom:8px solid #c8322b;
      font-family:${family(loc)};font-weight:800;color:#fbf6ea;font-size:${n.size}px;line-height:1.3;
      text-wrap:balance;word-break:${loc === 'ko-KR' ? 'keep-all' : 'normal'};}
    .band > div{max-width:940px}
    .band b{color:#f5b83d;font-weight:800}
    img{position:absolute;left:0;top:300px;width:1080px;height:1620px;display:block}
  </style></head><body><div class="band"><div>${n.text}</div></div><img src="${img}"></body></html>`;
  const tmp = path.join(require('os').tmpdir(), `yakitori-compose-${process.pid}.html`);
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp);
  await page.evaluate(() => document.fonts.ready);
  // まず 1 行に収まるか試す。収まらなければ 64px に戻して、行の長さをそろえて 2 行にする
  // （日本語・中国語・韓国語・タイ語は単語の途中で切れやすいので 1 行を優先して 50px まで、ほかは 58px まで）
  const minOneLine = ['ja-JP', 'zh-TW', 'ko-KR', 'th'].includes(loc) ? 50 : 58;
  await page.evaluate((minOneLine) => {
    const el = document.querySelector('.band > div');
    const band = el.parentElement;
    const start = parseFloat(getComputedStyle(band).fontSize);
    const lineH = () => parseFloat(getComputedStyle(band).fontSize) * 1.3;
    let size = start;
    while (el.getBoundingClientRect().height > lineH() * 1.5 && size > minOneLine) { size -= 2; band.style.fontSize = size + 'px'; }
    if (el.getBoundingClientRect().height > lineH() * 1.5) {
      size = start; band.style.fontSize = size + 'px';
      while (el.getBoundingClientRect().height > 240 && size > 40) { size -= 2; band.style.fontSize = size + 'px'; }
    }
  }, minOneLine);
  await page.screenshot({ path: outFile });
  fs.unlinkSync(tmp);
}

// ---------- 3. フィーチャーグラフィック（1024×500） ----------
async function featureGraphic(page, loc, outFile) {
  const rtl = RTL.has(loc);
  const title = TITLES[loc];
  // タイトルを「：」「:」の前後で 2 行に分ける（前半を大きく）
  const m = title.match(/^(.+?)\s*[:：]\s*(.+)$/);
  const [main, sub] = m ? [m[1], m[2]] : [title, ''];
  const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets', 'icon-foreground.png')).toString('base64');
  const html = `<!doctype html><html lang="${HTML_LANG[loc] || loc.split('-')[0]}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>
    ${fontFace()}
    html,body{margin:0;width:1024px;height:500px;overflow:hidden}
    body{background:radial-gradient(ellipse 60% 70% at ${rtl ? '30%' : '70%'} 100%,rgba(255,106,26,0.55),transparent 70%),linear-gradient(180deg,#26386a,#141d38);
      font-family:${family(loc)};position:relative}
    .noren{position:absolute;top:0;left:0;right:0;height:46px;border-top:8px solid #5a3a22;
      background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 3px),#141d38 calc(25% - 3px) 25%),#1d2b4f}
    .lantern{position:absolute;top:70px;${rtl ? 'left:420px' : 'right:420px'};width:56px;height:80px;border-radius:45%;
      background:radial-gradient(ellipse at 50% 45%,#ff8a5c,#c8322b 60%,#7d1712);box-shadow:0 0 30px 8px rgba(255,110,60,0.45)}
    .text{position:absolute;top:70px;bottom:40px;${rtl ? 'right:60px' : 'left:60px'};width:560px;display:flex;flex-direction:column;justify-content:center;
      text-align:${rtl ? 'right' : 'left'}}
    .main{color:#fbf6ea;font-weight:900;font-size:76px;line-height:1.1;text-shadow:0 5px 0 #c8322b;white-space:nowrap}
    .sub{color:#f5b83d;font-weight:800;font-size:44px;line-height:1.25;margin-top:18px;text-shadow:0 3px 0 rgba(0,0,0,0.45);text-wrap:balance}
    img{position:absolute;top:20px;${rtl ? 'left:-10px;transform:scaleX(-1)' : 'right:-10px'};width:470px;height:470px}
  </style></head><body><div class="noren"></div><div class="lantern"></div><img src="${icon}">
    <div class="text"><div class="main">${main}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div></body></html>`;
  const tmp = path.join(require('os').tmpdir(), `yakitori-fg-${process.pid}.html`);
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp);
  await page.evaluate(() => document.fonts.ready);
  // 枠に収まるまで文字を小さくする
  await page.evaluate(() => {
    const box = document.querySelector('.text');
    const main = document.querySelector('.main'), sub = document.querySelector('.sub');
    const over = () => main.scrollWidth > box.clientWidth || (sub && sub.scrollWidth > box.clientWidth) ||
      (main.offsetHeight + (sub ? sub.offsetHeight + 18 : 0)) > box.clientHeight;
    let m = 76, s = 44;
    while (over() && m > 30) { m -= 2; main.style.fontSize = m + 'px'; if (sub && m < 60) { s = Math.max(26, s - 1); sub.style.fontSize = s + 'px'; } }
  });
  await page.screenshot({ path: outFile });
  fs.unlinkSync(tmp);
}

(async () => {
  const b = await chromium.launch();
  const work = fs.mkdtempSync(path.join(require('os').tmpdir(), 'yakitori-shots-'));
  for (const lang of ['ja', 'en']) await captureGame(b, lang, work);

  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const loc of LOCALES) {
    const dir = path.join(outRoot, loc, 'images');
    const shots = path.join(dir, 'phoneScreenshots');
    fs.rmSync(shots, { recursive: true, force: true });
    fs.mkdirSync(shots, { recursive: true });
    const gameLang = loc === 'ja-JP' ? 'ja' : 'en';
    for (let i = 1; i <= 4; i++) {
      await compose(page, loc, { text: CAPTIONS[loc][i - 1], size: 64 }, path.join(work, `${gameLang}-${i}.png`), path.join(shots, `${i}.png`));
    }
  }
  await page.setViewportSize({ width: 1024, height: 500 });
  for (const loc of LOCALES) await featureGraphic(page, loc, path.join(outRoot, loc, 'images', 'featureGraphic.png'));
  await b.close();
  fs.rmSync(work, { recursive: true, force: true });
  console.log(`wrote ${LOCALES.length} locales into fastlane/metadata/android/`);
})();
