// Todas as páginas do painel em seis larguras: nada estoura, texto legível, alvos de toque e nomes acessíveis.
// Uso: PGDATABASE=<banco vazio> node testes/larguras.js. Com OUT=pasta, guarda as capturas.
const { chromium } = require('playwright'), path = require('path');
const { psql, rota, casa } = require('./apoio.js');
const OUT = process.env.OUT, B = process.env.URL || 'http://localhost:8787';
const LARGURAS = [[360, 740], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]], PAGS = ['inicio', 'pedidos', 'historico', 'produtos', 'produto', 'categorias', 'aparencia', 'mesas', 'impressao', 'ajustes', 'conta', 'guia', 'mais'];
const I = (id, cat, name, price, art, o = {}) => ({ id, cat, name, price, art, desc: 'Feito na hora, com ingredientes da região.', tags: [], star: false, on: true, img: '', sizes: [], extras: [], tr: {}, ...o });
const menu = { shop: { mode: 'mesa', open: true, line: 'Cozinha brasileira', hours: 'das 11h às 23h', fee: true }, cats: [{ id: 'c1', name: 'Pratos', tr: {} }, { id: 'c2', name: 'Bebidas', tr: {} }],
  items: [I('a', 'c1', 'Moqueca de peixe com arroz e farofa de dendê', 48, 'moqueca', { star: true }), I('b', 'c1', 'Galinhada', 44, 'galinhada', { sizes: [{ n: 'Meia', p: 30 }, { n: 'Inteira', p: 44 }], extras: [{ n: 'Farofa', p: 6 }] }), I('c', 'c2', 'Limonada', 13, 'limonada'), I('d', 'c2', 'Suco de frutas vermelhas', 14, 'suco', { on: false })] };

/* mede só o que está visível na tela */
const mede = tocavel => {
  const vis = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert],.phone'), r = [];
  if (document.documentElement.scrollWidth > innerWidth) r.push('página estoura');
  for (const e of document.querySelectorAll('#own *,#login *')) {
    if (!vis(e)) continue;
    const b = e.getBoundingClientRect();
    if (b.width && (b.right > innerWidth + 1 || b.left < -1) && !e.closest('.vitrine')) r.push('fora da tela: ' + (e.className || e.tagName));
    if (e.matches('button,h1,h2,h3,.bt2,.bt1') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis') r.push('texto cortado: ' + e.textContent.trim().slice(0, 30));
  }
  const alvos = [...document.querySelectorAll('#own button,#own a,#own select,#own input,#login button,#login input,#pv button')].filter(e => vis(e) && !e.matches('.vh'));
  for (const e of alvos) {
    const nome = e.getAttribute('aria-label') || e.textContent.trim() || e.labels?.[0]?.textContent.trim() || e.title;
    if (!nome && !e.hasAttribute('aria-hidden')) r.push('sem nome: ' + (e.id || e.outerHTML.slice(0, 60)));
    const b = (e.matches('[type=checkbox],[type=radio]') && e.closest('label') || e).getBoundingClientRect();
    if (tocavel && !e.matches('[data-sel],.alca,:disabled') && (b.height < 34 || b.width < 34)) r.push(`alvo pequeno: ${nome} ${b.width | 0}x${b.height | 0}`);
  }
  const lum = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0), num = s => (s.match(/[\d.]+/g) || []).map(Number);
  for (const e of document.querySelectorAll('#own *,#login *')) {
    if (!vis(e) || e.closest('svg,:disabled,.sheet,.cores') || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    let f = e, bg; while (f) { const c = num(getComputedStyle(f).backgroundColor); if (c.length === 3 || c[3] === 1) { bg = c; break; } f = f.parentElement; }
    const a = lum(num(getComputedStyle(e).color).slice(0, 3)), z = lum((bg || [255, 255, 255]).slice(0, 3)), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05);
    if (k < 4.5) r.push(`contraste ${k.toFixed(1)}: ${e.textContent.trim().slice(0, 25)}`);
  }
  return [...new Set(r)];
};
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), errs = [];
  const c1 = casa('Restaurante Recanto', 'rita@exemplo.test', menu);
  psql(`insert into pedidos(casa,n,mesa,nome,st,taxa,linhas,criado,preparo,pronto,entregue) select c.id, g, 'Mesa '||(g%9+1), (array['Marina','João','','Lúcia'])[g%4+1], case when g>57 then 0 when g>55 then 1 when g>54 then 2 else 3 end, 0,
    case when g%2=0 then '[{"q":1,"name":"Moqueca de peixe com arroz e farofa de dendê","size":"","extras":[],"obs":"Sem coentro, por favor","price":48},{"q":2,"name":"Limonada","size":"","extras":[],"obs":"","price":13}]'::jsonb else '[{"q":1,"name":"Galinhada","size":"Meia","extras":["Farofa"],"obs":"","price":36}]'::jsonb end,
    t, t, t, case when g<=54 then t end from casas c, generate_series(1,60) g, lateral (select case when g>54 then now()-(63-g)*interval '4 minutes' else now()-(54-g)*interval '3 hours' end t) x`);
  psql('update casas set n=60');
  await Promise.all(LARGURAS.map(async ([w, h]) => {
    const abre = async ses => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DPR || 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', hasTouch: w < 1200 }); await c.route('https://*.supabase.co/**', rota); if (ses) await c.addInitScript(s => { localStorage['cardapio-sessao'] = s; }, JSON.stringify(ses)); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(B + '/painel', { waitUntil: 'domcontentloaded' }); return p; };
    const foto = (p, n) => OUT && p.screenshot({ path: path.join(OUT, `painel-${w}-${n}.png`) });
    const ve = (n, r) => { if (r.length) process.exitCode = 1; console.log(r.length ? 'FAIL' : 'ok  ', `${w} ${n}`, r.length ? r.slice(0, 8) : ''); };
    let p = await abre(); await p.waitForSelector('#fconta'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); ve('login', await p.evaluate(mede, w < 768)); await foto(p, 'login'); await p.context().close();
    p = await abre(c1.ses); await p.waitForSelector('.nums'); await p.evaluate(() => document.fonts.ready);
    for (const pag of PAGS) {
      if (pag === 'mais' && w >= 768) continue;
      if (pag === 'produto') await p.click('.nome-p[data-id=b]'); else await p.evaluate(x => { location.hash = x; }, pag);
      await p.waitForSelector('.p-' + pag);
      if (pag === 'pedidos') await p.waitForSelector('.ped'); if (pag === 'historico') await p.waitForSelector('.hist'); if (pag === 'inicio') await p.waitForSelector('.grafico');
      await p.waitForTimeout(350);
      ve(pag, await p.evaluate(mede, w < 768)); await foto(p, pag);
    }
    await p.context().close();
  }));
  console.log('erros', errs); if (errs.length) process.exitCode = 1;
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
