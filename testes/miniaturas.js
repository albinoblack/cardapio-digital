// Gera site/temas/01.jpg a 06.jpg, as miniaturas da galeria, fotografando a demonstração. Rode de novo quando mudar temas.css.
// Uso: npx wrangler dev --port 8787, e em outro terminal: node testes/miniaturas.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const B = process.env.URL || 'http://localhost:8787', OUT = path.join(__dirname, '../site/temas');
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  fs.mkdirSync(OUT, { recursive: true });
  await Promise.all(['01', '02', '03', '04', '05', '06'].map(async k => {
    const p = await b.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1.4, locale: 'pt-BR' });
    await p.goto(`${B}/?tema=${k}`, { waitUntil: 'networkidle' });
    await p.waitForSelector('#list .it');
    await p.addStyleTag({ content: '.troca,.acoes select{display:none!important}' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(OUT, k + '.jpg'), type: 'jpeg', quality: 72 });
  }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
