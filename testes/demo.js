// Demonstração: compra, painel completo e impressão, tudo no navegador.
// Uso: npx wrangler dev --port 8787, e em outro terminal: npm i playwright && node testes/demo.js
const { chromium } = require('playwright'), path = require('path');
const OUT = process.env.OUT || require('os').tmpdir(), B = process.env.URL || 'http://localhost:8787';
const errs = [], ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x) ?? ''); };

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const mk = async (w, h, u = '/') => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'pt-BR' }), p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && !/ERR_|fonts/.test(m.text()) && errs.push(m.text()));
    await p.goto(B + u, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('#list .it', { state: 'attached' });
    return p;
  };
  const T = async (p, s) => (await p.locator(s).innerText()).replace(/\u00a0/g, ' '), S = (p, n) => p.screenshot({ path: path.join(OUT, 'c_' + n + '.png') });
  const vai = (p, id) => p.click(`#baixo [data-id=${id}]:visible, #lateral [data-id=${id}]:visible`);
  const mais = async (p, id) => { await vai(p, 'mais'); await p.click(`.lista-menu [data-id=${id}]`); };

  /* compra no celular */
  const p = await mk(390, 844);
  await p.click('.it[data-id=a2]'); await p.check('[name=size][value="1"]'); await p.check('[name=extra][value="0"]');
  ok('tamanho e adicional', (await T(p, '[data-a=add]')).includes('17,50')); await p.click('[data-a=add]');
  await p.click('.it[data-id=e2]'); await p.click('[data-a=add]'); await p.click('#cart [data-a=cart]'); ok('total', (await T(p, '#csheet')).includes('35,75'));
  await p.click('[data-a=send]'); ok('exige nome', (await T(p, '#cerr')).includes('nome'));
  await p.fill('#who', 'Ana'); await p.fill('#where', 'quarto 3'); await p.click('[data-a=send]');
  const m = await T(p, '#csheet'); ok('mensagem', m.includes('Aqui é Ana, quarto 3') && m.includes('Cappuccino (Grande, Leite de aveia)')); await p.keyboard.press('Escape');
  await p.selectOption('#lang', 'en'); ok('inglês', (await T(p, '#list')).includes('Cheese bread') && (await T(p, '#cart')).includes('View bag'));
  await p.selectOption('#lang', 'es'); ok('espanhol', (await T(p, '#list')).includes('Pan de queso')); await p.selectOption('#lang', 'pt');
  await p.click('[data-go=dono]'); await mais(p, 'ajustes'); await p.fill('#s-zap', '31 99999-0000');
  await p.click('[data-go=cliente]'); await p.click('#cart [data-a=cart]'); await p.click('[data-a=send]');
  ok('link do WhatsApp', (await p.getAttribute('#csheet a.bt', 'href')).startsWith('https://wa.me/5531999990000?text=Ol%C3%A1')); await p.keyboard.press('Escape');
  await p.click('[data-go=dono]'); await p.check('[value=mesa]'); await p.click('[data-go=cliente]'); await p.click('#cart [data-a=cart]'); await p.click('[data-a=send]');
  ok('pedido enviado', (await T(p, '#csheet')).includes('Pedido enviado')); await p.click('#csheet .sec');

  /* pedidos no celular: abas por etapa */
  await p.click('[data-go=dono]'); await vai(p, 'pedidos'); ok('dono vê', (await T(p, '#obody')).includes('Leite de aveia') && (await T(p, '#obody')).includes('Grande'));
  ok('celular mostra uma etapa por vez', await p.locator('.col-p:visible').count() === 1);
  await p.locator('.ped:visible', { hasText: 'Ana' }).locator('[data-a=adv]').click(); ok('cliente acompanha', await p.locator('#track .on').count() === 2);
  await p.click('[data-a=undo]'); ok('desfazer volta a etapa', await p.locator('#track .on').count() === 1);
  await p.locator('.ped:visible', { hasText: 'Ana' }).locator('[data-a=cancela]').click(); await p.fill('#motivo', 'Cliente desistiu'); await p.click('.bt-perigo');
  await p.click('[data-go=cliente]'); ok('cliente vê o cancelamento', (await T(p, '#track')).includes('cancelado')); await p.click('[data-a=done]');

  /* produtos */
  await p.click('[data-go=dono]'); await vai(p, 'produtos'); await p.click('[data-a=new]'); await p.click('#fitem .pe-f .bt1'); ok('produto exige nome', (await T(p, '#err')).includes('nome'));
  await p.fill('#f-name', '<b>Açaí</b>'); await p.click('[data-a=opadd][data-id=sizes]'); await p.fill('#sizes-n-0', '300 ml'); await p.fill('#sizes-p-0', '18');
  await p.click('[data-a=previa]:visible'); ok('prévia do produto no celular', (await T(p, '#csheet')).includes('<b>Açaí</b>')); await p.click('#pv [data-a=previa]');
  await p.click('#fitem .pe-f .bt1'); await p.click('[data-go=cliente]'); await p.click('[data-a=busca]'); await p.fill('#q', 'acai');
  ok('produto novo escapado', (await T(p, '#list')).includes('<b>Açaí</b>') && (await T(p, '#list')).includes('18,00')); await p.click('#fechaq');
  await p.click('[data-go=dono]'); await p.click('[data-a=edit][data-id=a1]'); await p.click('[data-a=del]'); ok('excluir', !(await T(p, '#obody')).includes('Café coado'));
  await p.click('[data-a=undo]'); ok('desfazer', (await T(p, '#obody')).includes('Café coado'));
  await p.click('[data-a=edit][data-id=a1]'); await p.setInputFiles('#file', path.join(__dirname, '../site/fotos/bolo.jpg')); await p.waitForSelector('#fitem .pic img[src^=data]');
  await vai(p, 'inicio'); ok('sair sem salvar pergunta', (await T(p, '#osheet')).includes('Sair sem salvar')); await p.click('#osheet .bt2');
  await p.click('#fitem .pe-f .bt1'); ok('foto', await p.locator('#obody .pic img[src^=data]').count() === 1);
  await p.fill('[data-preco=a1]', '10,5'); await p.press('[data-preco=a1]', 'Enter'); await p.locator('#oq').focus(); ok('preço rápido', await p.inputValue('[data-preco=a1]') === '10,50');
  await p.fill('[data-preco=a1]', 'abc'); await p.locator('#oq').focus(); ok('preço inválido volta', await p.inputValue('[data-preco=a1]') === '10,50');

  /* produtos no computador */
  const d = await mk(1440, 900, '/#produtos'); const ids = c => d.evaluate(c => JSON.parse(localStorage['cardapio-demo-4']).items.filter(i => i.cat === c).map(i => i.id).join(), c);
  await d.click('[data-a=dn][data-id=a1]'); ok('botão de ordem', await ids('c1') === 'a2,a1,a3', await ids('c1'));
  const alca = await d.locator('.alca[data-id=a3]').boundingBox(), topo = await d.locator('.prod[data-id=a2]').boundingBox();
  await d.mouse.move(alca.x + 9, alca.y + 9); await d.mouse.down(); await d.mouse.move(alca.x + 9, alca.y - 40, { steps: 5 }); await d.mouse.move(alca.x + 9, topo.y + 5, { steps: 8 }); await d.mouse.up();
  ok('arrastar', await ids('c1') === 'a3,a2,a1', await ids('c1'));
  await d.click('[data-a=dup][data-id=b1]'); ok('duplicar', (await ids('c2')).split(',').length === 4 && (await T(d, '#obody')).includes('Pão de queijo (cópia)'));
  await d.check('[data-sel=d1]'); await d.check('[data-sel=d2]'); await S(d, 'lote'); await d.click('[data-a=lote][data-id=off]'); await d.click('[data-a=fd][data-id=fora]'); ok('lote e filtro de esgotados', await d.locator('.prod').count() === 3, await d.locator('.prod').count());
  await d.click('[data-a=fd][data-id=""]'); await d.selectOption('#fc', 'c3'); ok('filtro por categoria', await d.locator('.prod').count() === 4); await d.selectOption('#fc', '');
  await d.fill('#oq', 'pudim'); ok('busca', await d.locator('.prod').count() === 1); await d.fill('#oq', '');
  await vai(d, 'categorias'); await d.click('[data-a=cup][data-id=c2]'); ok('ordem das categorias', await d.evaluate(() => JSON.parse(localStorage['cardapio-demo-4']).cats[0].id) === 'c2');

  /* pedidos no computador e modo cozinha */
  await vai(d, 'pedidos'); ok('três colunas', await d.locator('.col-p:visible').count() === 3); ok('atrasado sinalizado', (await T(d, '.ped.tarde')).includes('atrasado'));
  await d.click('[data-a=cozinha]'); ok('modo cozinha esconde o resto', !await d.locator('#lateral:visible,#cab:visible,nav.top:visible').count() && await d.locator('.ped').count() === 3); await S(d, 'cozinha'); await d.click('[data-a=cozinha]'); ok('sai do modo cozinha', await d.locator('#lateral:visible').count() === 1);
  await d.click('[data-a=som]'); await d.waitForTimeout(200); ok('som liga', (await T(d, '[data-a=som]')).includes('ligado'));

  /* aparência e papel */
  await vai(d, 'aparencia'); await d.click('.cores [data-id="#0b5a73"]'); ok('cor na prévia', await d.evaluate(() => getComputedStyle(document.querySelector('.phone .mais')).backgroundColor) === 'rgb(11, 90, 115)');
  await d.setInputFiles('#up-logo', path.join(__dirname, '../site/fotos/coado.jpg')); await d.waitForSelector('.topo .logo'); await d.setInputFiles('#up-capa', path.join(__dirname, '../site/fotos/moqueca.jpg')); await d.waitForSelector('.topo .capa img');
  ok('nada publicado antes da hora', await d.evaluate(() => { const s = JSON.parse(localStorage['cardapio-demo-4']).shop; return !s.cor && !s.logo && !s.capa; })); await S(d, 'aparencia');
  await d.click('[data-a=visualsalva]'); ok('cor, logo e capa publicados juntos', await d.evaluate(() => { const s = JSON.parse(localStorage['cardapio-demo-4']).shop; return s.cor === '#0b5a73' && s.logo.length > 100 && s.capa.length > 100; }));
  await vai(d, 'mesas'); ok('qr', await d.locator('#qr svg').count() === 1);
  for (const [pag, a, s, n] of [['mesas', 'impqr', '#mesas .m', 'mesas'], ['impressao', 'impmenu', '#menu .i', 'papel']]) { await vai(d, pag); const [q] = await Promise.all([d.context().waitForEvent('page'), d.click(`[data-a=${a}]`)]); await q.waitForSelector(s); ok('imprimir ' + n, await q.locator(s).count() >= 10); await q.close(); }
  await d.goBack(); ok('Voltar do navegador muda de página', await d.locator('.p-mesas').count() === 1);
  await d.reload(); await d.waitForSelector('#list .it', { state: 'attached' }); ok('guarda ao recarregar', (await d.locator('.casa b').innerText()) === 'Pitangueira' && await ids('c1') === 'a3,a2,a1');

  console.log('erros', errs); if (errs.length) process.exitCode = 1;
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
