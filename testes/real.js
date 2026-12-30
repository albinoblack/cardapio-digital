// Painel e cardápio do cliente contra o SQL de verdade, num Postgres local. Não toca no Supabase.
// Uso: PGDATABASE=<banco vazio> node testes/real.js, com npx wrangler dev --port 8787 aberto.
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
const { psql, como, rpc, U, rota, REDE, casa } = require('./apoio.js');
const OUT = process.env.OUT || require('os').tmpdir(), B = process.env.URL || 'http://localhost:8787';
const errs = [], ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x) ?? ''); };
const X = s => s.replace(/\u00a0/g, ' ');

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const mk = async (w, h, url, ses) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    await c.route('https://*.supabase.co/**', rota);
    if (ses) await c.addInitScript(s => { localStorage['cardapio-sessao'] ??= s; }, JSON.stringify(ses));
    const p = await c.newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && !/ERR_|fonts|Failed to load/.test(m.text()) && errs.push(m.text()));
    await p.goto(B + url, { waitUntil: 'domcontentloaded' });
    return p;
  };
  const S = (p, n) => p.screenshot({ path: path.join(OUT, 'r_' + n + '.png') }), tx = async (p, s) => X(await p.locator(s).innerText());
  const ate = (p, f, a) => p.waitForFunction(f, a), texto = (p, s, t) => ate(p, ([s, t]) => new RegExp(t, 'i').test(document.querySelector(s)?.innerText || ''), [s, t]);
  const estado = (p, k) => ate(p, k => document.querySelector('#estado')?.classList.contains('e-' + k), k);
  const vai = (p, id) => p.evaluate(id => { location.hash = id; }, id).then(() => ate(p, id => document.querySelector('#obody').classList.contains('p-' + id), id));
  const pronto = p => ate(p, () => document.querySelector('#login')?.hidden && document.querySelector('#obody').children.length);

  /* ---------- conta e primeiro acesso ---------- */
  const p = await mk(1280, 850, '/painel');
  await p.waitForSelector('#fconta'); await S(p, 'entrar');
  await p.fill('#l-senha', 'abc'); await p.click('[data-a=olho]');
  ok('mostra a senha', await p.getAttribute('#l-senha', 'type') === 'text'); await p.click('[data-a=olho]');
  ok('oculta a senha', await p.getAttribute('#l-senha', 'type') === 'password');
  ok('login leva à demonstração', await p.getAttribute('.demo-l a', 'href') === '/');
  await p.click('[data-id=esqueci]'); await p.fill('#l-email', 'ana@exemplo.test'); await p.click('#fconta .bt1');
  await texto(p, '#lerr', 'chega em instantes'); ok('recuperar senha', true);
  await p.click('[data-id=criar]'); await p.fill('#l-email', 'ana@exemplo.test'); await p.fill('#l-senha', 'curta'); await p.click('#fconta .bt1');
  ok('senha curta avisa', /10 caracteres/.test(await tx(p, '#lerr')));
  await p.fill('#l-senha', 'senha-de-teste-1'); await p.click('#fconta .bt1');
  await p.waitForSelector('[data-k=entrar]'); ok('pede confirmação do e-mail', /confirmar/.test(await tx(p, '#lerr')));
  await p.fill('#l-senha', 'errada-errada'); await p.click('#fconta .bt1'); await texto(p, '#lerr', 'não conferem'); ok('senha errada', true);
  await p.fill('#l-senha', 'senha-de-teste-1'); await p.click('#fconta .bt1'); await p.waitForSelector('#l-casa');
  await p.fill('#l-casa', 'Café <i>São João</i>'); await p.fill('#l-conv', 'NADA'); await p.click('#fconta .bt1'); await texto(p, '#lerr', 'inválido'); ok('convite errado', true);
  const conv = psql('select novo_convite()');
  await p.fill('#l-conv', conv.toLowerCase()); await p.click('#fconta .bt1'); await p.waitForSelector('#fguia');
  const slug = psql('select slug from casas'), ana = U['ana@exemplo.test'].id, campo = c => psql(`select menu#>>'{shop,${c}}' from casas where slug='${slug}'`);
  ok('casa criada', /^cafe-/.test(slug), slug);
  await estado(p, 'salvo');
  let q = await mk(390, 844, '/c/' + slug); await texto(q, 'body', 'em preparação'); ok('cardápio não aparece antes de publicar', true); await q.context().close();
  await p.fill('#s-line', 'Cozinha da casa'); await p.click('#fguia .bt1');                          // 1 dados
  await p.setInputFiles('#up-logo', path.join(__dirname, '../site/fotos/coado.jpg')); await p.waitForSelector('.im-logo img'); await p.click('#own [data-id="#256b3a"]'); await p.click('#fguia .bt1');   // 2 identidade
  await p.click('.galeria [data-id="04"]'); await S(p, 'guia-tema'); await p.click('#fguia .bt1');     // 3 tema
  await estado(p, 'salvo'); await p.reload(); await pronto(p);
  ok('primeiro acesso continua de onde parou', /vai pedir/.test(await tx(p, '.etapa h1')));
  await p.check('[value=zap]'); await p.click('#fguia .bt1'); ok('WhatsApp exige o número', /WhatsApp/.test(await tx(p, '#gerr')));
  await p.check('[value=mesa]'); await p.click('#fguia .bt1');                                       // 4 atendimento
  await p.click('[data-a=rapido]'); ok('produto rápido exige nome', /nome/.test(await tx(p, '#err')));
  await p.fill('#r-name', 'Suco'); await p.fill('#r-price', '12,50'); await p.click('[data-a=rapido]'); await p.waitForSelector('.feitos li');
  await p.click('#fguia .bt1');                                                                      // 5 produtos
  await p.waitForSelector('#qr svg'); await S(p, 'guia-publicar'); await p.click('#fguia .bt1'); await estado(p, 'salvo');   // 6 publicação
  ok('publicou com tema, cor, logo e atendimento', campo('pub') === 'true' && campo('tema') === '04' && campo('cor') === '#256b3a' && campo('logo').includes('supabase') && campo('mode') === 'mesa' && campo('guia') === '0');

  /* ---------- produtos ---------- */
  await vai(p, 'produtos'); await p.click('[data-a=new]'); await p.fill('#f-name', 'Pizza');
  await p.setInputFiles('#file', path.join(__dirname, '../site/fotos/bolo.jpg')); await p.waitForSelector('#fitem .pic img[src*="supabase.co"]');
  for (const [i, n, v] of [[0, 'Média', '30'], [1, 'Grande', '45,50']]) { await p.click('[data-a=opadd][data-id=sizes]'); await p.fill('#sizes-n-' + i, n); await p.fill('#sizes-p-' + i, v); }
  await p.click('[data-a=opadd][data-id=extras]'); await p.fill('#extras-n-0', 'Borda'); await p.fill('#extras-p-0', '8');
  ok('prévia acompanha o que se digita', /Pizza/.test(await tx(p, '#csheet')) && /Grande/.test(await tx(p, '#csheet'))); await S(p, 'editor');
  await p.click('#fitem .bt1[data-a], #fitem .pe-f .bt1'); await p.waitForSelector('.p-produtos'); await estado(p, 'salvo');
  const it = JSON.parse(psql(`select i from casas, jsonb_array_elements(menu->'items') i where i->>'name'='Pizza'`)), suco = psql(`select i->>'id' from casas, jsonb_array_elements(menu->'items') i where i->>'name'='Suco'`);
  ok('produto salvo com foto', it?.sizes?.[1]?.p === 45.5 && it.img.includes('supabase.co'), it);
  await p.fill(`[data-preco="${suco}"]`, '13'); await p.press(`[data-preco="${suco}"]`, 'Enter'); await p.locator('#oq').focus(); await estado(p, 'salvo'); await p.waitForTimeout(1200);
  ok('preço rápido', psql(`select i->>'price' from casas, jsonb_array_elements(menu->'items') i where i->>'name'='Suco'`) === '13');

  /* ---------- pedido do cliente, da mesa ao caixa ---------- */
  const c = await mk(390, 844, `/c/${slug}?mesa=7`); await c.waitForSelector('#list .it');
  ok('cardápio usa o tema do dono', await c.getAttribute('.phone', 'data-tema') === '04');
  ok('cliente não vê seletor de tema nem painel', !await c.locator('#tema, nav.top, #own').count());
  await c.evaluate(s => { const k = 'cardapio-' + s, v = JSON.parse(localStorage[k] || '{}'); localStorage[k] = JSON.stringify({ ...v, tema: '03' }); }, slug);
  await c.reload(); await c.waitForSelector('#list .it'); ok('tema antigo guardado no aparelho é ignorado', await c.getAttribute('.phone', 'data-tema') === '04');
  const pizza = `.abre[data-id="${it.id}"]`;
  await c.click(pizza); await c.check('[name=size][value="1"]'); await c.check('[name=extra]'); await c.click('[data-a=add]');
  await c.click('#cart [data-a=cart]'); ok('mesa do QR', await c.inputValue('#where') === 'Mesa 7');
  await c.click('[data-a=send]'); await texto(c, '#csheet', 'Pedido enviado'); await S(c, 'enviado');
  ok('pedido gravado com preço certo', +psql("select linhas->0->>'price' from pedidos") === 53.5);
  await vai(p, 'pedidos'); await p.waitForSelector('.ped', { timeout: 12000 }); ok('painel mostra o pedido', /Pizza/.test(await tx(p, '#obody')) && /Grande/.test(await tx(p, '.ped')) && /Borda/.test(await tx(p, '.ped'))); await S(p, 'pedidos');
  await p.click('[data-a=adv]'); await p.waitForSelector('.ped.s1'); await p.waitForTimeout(400); ok('etapa avança, com hora', psql('select st from pedidos where preparo is not null') === '1');
  await c.click('#csheet .sec'); await c.waitForFunction(() => document.querySelectorAll('#track .on').length === 2, null, { timeout: 15000 }); ok('cliente acompanha', true);
  await c.reload(); await c.waitForFunction(() => document.querySelectorAll('#track .on').length === 2, null, { timeout: 15000 }); ok('acompanha depois de recarregar', true);

  /* ---------- quantidade ---------- */
  const poe = async (n, obs) => { await c.click(`.abre[data-id="${suco}"]`); for (let i = 1; i < n; i++) await c.click('[data-a="q+"]'); if (obs) await c.fill('#obs', obs); await c.click('[data-a=add]'); };
  await poe(25, 'gelo'); await c.click('#cart [data-a=cart]'); await c.click('[data-a=led]'); ok('editar mantém 25', (await tx(c, '.pe .qty b')) === '25');
  await c.fill('#obs', 'sem gelo'); await c.click('[data-a=add]'); ok('mudar a observação não muda a quantidade', (await tx(c, '#csheet .ln .qty b')) === '25' && /sem gelo/.test(await tx(c, '#csheet .ln')));
  await c.click('#csheet [data-a=close]');
  await c.click(`.abre[data-id="${suco}"]`); await c.fill('#obs', 'sem gelo'); for (let i = 1; i < 26; i++) await c.click('[data-a="q+"]'); await c.click('[data-a=add]');
  ok('passar de 50 avisa e não corta', /50/.test(await tx(c, '#csheet .err')) && await c.evaluate(k => JSON.parse(localStorage[k]).cart[0].q, 'cardapio-' + slug) === 25);
  await c.click('[data-a="q-"]'); await c.click('[data-a=add]'); ok('chega a 50', (await tx(c, '#cart .n')) === '50');
  await c.click('#cart [data-a=cart]'); ok('botão de aumentar para em 50', await c.locator('#csheet [data-a="l+"]').isDisabled());

  /* ---------- reenvio sem duplicar ---------- */
  const total = () => +psql('select count(*) from pedidos');
  let antes = total(); REDE.modo = 'depois'; REDE.so = 'faz_pedido';
  await c.click('[data-a=send]'); await texto(c, '#cerr', 'tentando de novo'); ok('avisa que está tentando de novo', true);
  REDE.modo = ''; await texto(c, '#csheet', 'Pedido enviado'); ok('resposta perdida não duplica o pedido', total() === antes + 1, [antes, total()]);
  ok('pedido de 50 aceito pelo banco', psql("select linhas->0->>'q' from pedidos order by criado desc limit 1") === '50');
  await c.click('#csheet .sec'); await poe(2); antes = total(); REDE.modo = 'depois';
  await c.click('#cart [data-a=cart]'); await c.click('[data-a=send]'); await c.waitForFunction(() => /não será duplicado/.test(document.querySelector('#cerr')?.textContent), null, { timeout: 12000 }); REDE.modo = '';
  await c.click('[data-a=send]'); await texto(c, '#csheet', 'Pedido enviado'); ok('tocar em enviar de novo recupera o mesmo pedido', total() === antes + 1);
  await c.click('#csheet .sec'); await poe(3); antes = total(); REDE.modo = 'depois';
  await c.click('#cart [data-a=cart]'); await c.click('[data-a=send]'); await c.waitForTimeout(600); await c.reload({ waitUntil: 'domcontentloaded' }); REDE.modo = ''; await c.reload(); await c.waitForSelector('#list .it');
  await texto(c, '#toast', 'chegou à cozinha'); ok('página recarregada reencontra o pedido e esvazia a sacola', total() === antes + 1 && !await c.locator('#cart .cart').count());
  const linSuco = (o = {}) => [{ id: suco, q: 1, size: '', extras: [], ...o }], chave = '11111111-2222-4333-8444-555555555555';
  antes = total();
  await Promise.all(Array.from({ length: 8 }, () => new Promise(r => { const s = spawn('psql', ['-X', '-q', '-c', `select faz_pedido('${slug}','9','',false,'${JSON.stringify(linSuco())}'::jsonb,'${chave}')`]); s.on('close', r); })));
  ok('oito envios simultâneos da mesma tentativa viram um pedido', total() === antes + 1, total() - antes);
  ok('numeração não pula', +psql('select max(n)-count(*) from pedidos') === 0);

  /* ---------- preço mudou durante a compra ---------- */
  await poe(2); psql(`update casas set v=v+1, menu=replace(menu::text,'"price": 13','"price": 15')::jsonb where slug='${slug}'`); antes = total();
  await c.click('#cart [data-a=cart]'); await c.click('[data-a=send]'); await c.waitForSelector('.mudou'); await S(c, 'preco-mudou');
  const av = await tx(c, '#csheet'); ok('informa o preço novo e o anterior, sem registrar', /R\$ 15,00/.test(av) && /R\$ 13,00/.test(av) && total() === antes);
  await c.click('[data-a=aceita]'); await c.click('[data-a=send]'); await texto(c, '#csheet', 'Pedido enviado'); ok('registra depois da confirmação, com o preço novo', psql("select linhas->0->>'price' from pedidos order by criado desc limit 1") === '15.00');
  await c.click('#csheet .sec');

  /* ---------- dois aparelhos no painel ---------- */
  await p.reload(); await pronto(p);
  const ses = JSON.parse(await p.evaluate(() => localStorage['cardapio-sessao'])), d = await mk(390, 844, '/painel#pedidos', ses); await d.waitForSelector('.ped');
  await vai(p, 'pedidos'); await p.waitForSelector('.ped');
  const alvo = psql("select id from pedidos where st=0 order by criado limit 1");
  psql(`update pedidos set st=2, preparo=now(), pronto=now() where id='${alvo}'`);
  await p.click(`[data-a=adv][data-id="${alvo}"]`); await texto(p, '#toast', 'Outro aparelho'); ok('etapa mudada em outro aparelho não volta', psql(`select st from pedidos where id='${alvo}'`) === '2');
  const outro = psql("select id from pedidos where st=0 order by criado limit 1");
  await p.click(`[data-a=cancela][data-id="${outro}"]`); await p.click('.bt-perigo'); ok('cancelar exige motivo', /motivo/i.test(await tx(p, '#err')));
  await p.click('[data-a=motivo]'); await S(p, 'cancelar'); await p.click('.bt-perigo'); await texto(p, '#toast', 'cancelado');
  ok('cancelamento grava motivo e hora', psql(`select st||motivo from pedidos where id='${outro}' and cancelado is not null`) === '4Cliente desistiu');
  await vai(p, 'historico'); await texto(p, '#obody', 'Cancelado'); ok('cancelado vai para o histórico', true);

  /* mudanças em campos diferentes se juntam; no mesmo campo, a pessoa escolhe */
  await vai(p, 'ajustes'); await vai(d, 'ajustes'); await estado(p, 'salvo'); await estado(d, 'salvo');
  await d.evaluate(() => { document.querySelector('#s-hours').value = ''; }); await d.fill('#s-hours', 'das 8h às 22h'); await estado(d, 'pendente').catch(() => {}); await estado(d, 'salvo'); await d.waitForTimeout(1200);
  await p.fill('#s-prazo', '30 min'); await texto(p, '#toast', 'Juntamos'); await estado(p, 'salvo'); await p.waitForTimeout(1200);
  ok('campos diferentes se juntam', campo('hours') === 'das 8h às 22h' && campo('prazo') === '30 min', [campo('hours'), campo('prazo')]);
  psql(`update casas set v=v+1, menu=jsonb_set(menu,'{shop,line}','"do outro"') where slug='${slug}'`);
  await p.fill('#s-line', 'daqui'); await p.waitForSelector('#fconflito'); ok('conflito aparece no indicador', await p.locator('#estado.e-conflito').count() === 1); await S(p, 'conflito');
  ok('conflito mostra as duas versões', /daqui/.test(await tx(p, '#fconflito')) && /do outro/.test(await tx(p, '#fconflito')) && campo('line') === 'do outro');
  await p.click('#fconflito [data-a=close]'); ok('dá para decidir depois sem perder nada', await p.inputValue('#s-line') === 'daqui' && await p.locator('#estado.e-conflito').count() === 1);
  await p.click('#estado'); await p.check('#fconflito [value=meu]'); await p.click('#fconflito .bt1'); await estado(p, 'salvo'); ok('vale a versão escolhida', campo('line') === 'daqui');

  /* ---------- conexão ---------- */
  REDE.modo = 'antes'; REDE.so = ''; await p.fill('#s-line', 'sem rede'); await estado(p, 'offline'); ok('mostra sem conexão', true); await S(p, 'offline');
  await p.evaluate(() => { onbeforeunload = null; }); p.once('dialog', x => x.accept()); REDE.modo = '';
  await p.reload(); await pronto(p); await texto(p, '#toast', 'Recuperamos'); await estado(p, 'salvo'); await p.waitForTimeout(1300); ok('mudança feita sem conexão sobrevive ao recarregar', campo('line') === 'sem rede', campo('line'));
  await vai(p, 'pedidos'); await p.waitForSelector('.ped'); REDE.modo = 'antes'; await p.waitForSelector('.rede.caiu', { timeout: 12000 }); ok('pedidos avisam que a conexão caiu', true); REDE.modo = ''; await p.waitForSelector('.rede:not(.caiu)', { timeout: 12000 }); ok('pedidos voltam sozinhos', true);

  /* ---------- mais de cem pedidos ---------- */
  psql(`insert into pedidos(casa,n,mesa,nome,st,linhas,criado,entregue) select c.id, 1000+g, 'Mesa '||g, 'Cliente '||g, 3, '[{"q":2,"name":"Prato antigo","price":10}]', now()-g*interval '1 minute', now()-g*interval '1 minute' from casas c, generate_series(1,130) g where slug='${slug}'`);
  psql(`insert into pedidos(casa,n,mesa,st,linhas,criado) select id, 999, 'Mesa esquecida', 0, '[{"q":1,"name":"Pedido antigo aberto","price":10}]', now()-interval '3 days' from casas where slug='${slug}'`);
  psql(`insert into pedidos(casa,n,mesa,st,linhas,criado) select id, 3000+g, 'Lote', 0, '[{"q":1,"name":"Lote","price":1}]', now()-interval '1 hour' from casas, generate_series(1,120) g where slug='${slug}'`);
  await p.reload(); await pronto(p); await vai(p, 'pedidos'); await texto(p, '#obody', 'Mesa esquecida');
  ok('aberto de três dias aparece, com 130 entregues e 120 abertos mais novos', await p.locator('.ped').count() >= 121, await p.locator('.ped').count());
  psql("delete from pedidos where mesa='Lote'");
  await vai(p, 'historico'); await p.waitForSelector('.hist'); ok('histórico vem em páginas de 20', await p.locator('.hist').count() === 20);
  await p.click('[data-a=hmais]'); await p.waitForFunction(() => document.querySelectorAll('.hist').length === 40); ok('carrega mais, sem repetir', await p.evaluate(() => new Set([...document.querySelectorAll('.hist .n-ped')].map(e => e.textContent)).size) === 40);
  await p.fill('#hq', 'cliente 128'); await p.waitForFunction(() => document.querySelectorAll('.hist').length === 1); ok('busca acha pedido fora da página', /1128/.test(await tx(p, '.hist'))); await S(p, 'historico');

  /* ---------- indicadores ---------- */
  psql(`update pedidos set entregue=((now() at time zone 'America/Sao_Paulo')::date::timestamp + interval '5 minutes') at time zone 'America/Sao_Paulo' where n between 1001 and 1130`);
  psql(`update pedidos set entregue=((now() at time zone 'America/Sao_Paulo')::date::timestamp - interval '5 minutes') at time zone 'America/Sao_Paulo' where n between 1001 and 1010`);
  const r1 = rpc(ana, 'resumo_pedidos', { p_dias: 1 }).d, r7 = rpc(ana, 'resumo_pedidos', { p_dias: 7 }).d;
  ok('hoje conta só o dia local e passa de cem', r1.entregues === 120 && r1.valor === 2400, r1);
  ok('ontem entra nos sete dias', r7.entregues === 130 && r7.dias.length === 7 && r7.dias[5].n === 10 && r7.dias[6].n === 120, r7.dias);
  ok('cancelado não conta como entregue', r1.cancelados === 1); ok('mais pedidos', r1.produtos[0].nome === 'Prato antigo' && r1.produtos[0].q === 240);
  await p.reload(); await pronto(p); await vai(p, 'inicio'); await texto(p, '.nums', '2\\.400'); ok('visão geral mostra os números', /R\$ 20,00/.test(await tx(p, '.nums'))); await S(p, 'inicio');

  /* ---------- atendimento ---------- */
  const muda = s => psql(`update casas set v=v+1, menu=jsonb_set(menu,'{shop}',(menu->'shop')||'${JSON.stringify(s)}') where slug='${slug}'`);
  const cli = async () => { const q = await mk(390, 844, '/c/' + slug); await q.waitForSelector('#list .it'); return q; };
  muda({ mode: 'ver' }); q = await cli(); ok('consulta não tem botão de adicionar', !await q.locator('.mais').count()); await q.click(pizza); ok('consulta explica como pedir', /equipe/.test(await tx(q, '#csheet'))); await q.context().close();
  muda({ mode: 'zap', zap: '5531999990000' }); q = await cli(); await q.click(`.mais[data-id="${suco}"]`); await q.click('#cart [data-a=cart]'); await q.fill('#who', 'Ana'); await q.fill('#where', 'quarto 3');
  psql(`update casas set v=v+1, menu=replace(menu::text,'"price": 15','"price": 16')::jsonb where slug='${slug}'`); await q.click('[data-a=send]'); await q.waitForSelector('.mudou'); ok('WhatsApp também confere o preço', true);
  await q.click('[data-a=aceita]'); await q.click('[data-a=send]'); const zap = decodeURIComponent(await q.getAttribute('#csheet a.bt', 'href')); ok('mensagem do WhatsApp com o preço novo', X(zap).includes('Suco: R$ 16,00') && zap.startsWith('https://wa.me/5531999990000')); await q.context().close();
  muda({ mode: 'mesa', open: false }); q = await cli(); ok('casa fechada mostra fechado e não vende', /Fechado/.test(await tx(q, '.st')) && !await q.locator('.mais').count()); await q.context().close(); muda({ open: true });

  /* ---------- segurança ---------- */
  psql(`update casas set menu=jsonb_set(jsonb_set(menu,'{shop,cor}','"red;}<img src=x onerror=alert(1)>"'),'{items,0,img}','"x\\" onerror=\\"window.X=1"')`);
  q = await cli(); ok('menu adulterado é limpo', await q.evaluate(() => !window.X && !document.querySelector('[onerror]'))); await q.context().close();
  const bia = psql("insert into auth.users(email) values('bia@exemplo.test') returning id"), pd = psql('select id from pedidos where st=0 limit 1');
  const lin = (o = {}) => [{ id: it.id, q: 1, size: 'Média', extras: [], ...o }], ped = (l, ip, o = {}) => rpc(null, 'faz_pedido', { p_slug: slug, p_mesa: '1', p_nome: '', p_servico: false, p_linhas: l, ...o }, ip);
  for (const t of ['casas', 'pedidos']) ok('visitante não lê ' + t, como(null, `select to_jsonb(count(*)) from ${t}`).e?.code === '42501');
  ok('outro dono não vê nada', como(bia, 'select to_jsonb((select count(*) from casas)+(select count(*) from pedidos))').d === 0);
  ok('ninguém escreve direto', !!como(ana, "update casas set slug='a'").e && !!como(ana, 'delete from pedidos').e && !!como(null, "insert into pedidos(casa,n,mesa,linhas) select null,1,'1','[]'").e);
  ok('outro dono não mexe em pedido', rpc(bia, 'avanca_pedido', { p_id: pd, p_st: 3 }).d === false && !!rpc(bia, 'muda_pedido', { p_id: pd, p_de: 0, p_st: 1 }).e && psql(`select st from pedidos where id='${pd}'`) === '0');
  ok('outro dono não salva', rpc(bia, 'salva_menu', { p_v: 1, p_menu: { shop: {}, cats: [], items: [] } }).d === null);
  for (const f of ['pedidos_abertos()', 'historico_pedidos()', 'resumo_pedidos()', `muda_pedido('${pd}',0,1)`, 'novo_convite()', "cria_casa('a','b')"]) ok('visitante não chama ' + f.split('(')[0], como(null, `select to_jsonb(${f})`).e?.code === '42501');
  const lia = casa('Outra casa', 'lia@exemplo.test'); ok('cada dono vê só os próprios pedidos', rpc(lia.id, 'pedidos_abertos', {}).d.pedidos.length === 0 && rpc(lia.id, 'historico_pedidos', {}).d.pedidos.length === 0 && rpc(lia.id, 'resumo_pedidos', { p_dias: 30 }).d.algum === false);
  ok('chave de uma casa não vale em outra', rpc(null, 'pedido_da_chave', { p_slug: lia.slug, p_chave: chave }).d === null);
  ok('convite não se repete', /inválido/.test(rpc(bia, 'cria_casa', { p_nome: 'B', p_convite: conv }).e?.message)); ok('dono não gera convite', como(ana, 'select to_jsonb(novo_convite())').e?.code === '42501');
  ok('foto só na própria pasta', !!como(ana, `insert into storage.objects values('fotos','${bia}/a.jpg')`).e);
  ok('preço falso não é aceito', ped(lin({ preco: 0.01 }), '2').d?.mudou === true && ped(lin({ price: 0.01 }), '2').d?.total === 30); ok('total falso não é aceito', ped(lin(), '2', { p_total: 1 }).d?.mudou === true);
  for (const [n, l] of [['tamanho falso', lin({ size: 'X' })], ['adicional falso', lin({ extras: ['X'] })], ['quantidade 0', lin({ q: 0 })], ['quantidade 51', lin({ q: 51 })], ['quantidade -1', lin({ q: -1 })], ['item falso', lin({ id: 'zz' })], ['vazio', []]]) ok('recusa ' + n, ped(l, '3').e?.code === 'P0001');
  ok('quantidades 1 e 50 aceitas', ped(lin(), '3').d?.total === 30 && ped(lin({ q: 50 }), '3').d?.total === 1500);
  ok('chamada do site antigo continua funcionando', ped(lin(), '3').d?.n > 0 && rpc(ana, 'avanca_pedido', { p_id: pd, p_st: 3 }).d === true && psql(`select entregue is not null from pedidos where id='${pd}'`) === 't');
  ok('cancelado não volta', !!rpc(ana, 'muda_pedido', { p_id: outro, p_de: 4, p_st: 0 }).e && rpc(ana, 'avanca_pedido', { p_id: outro, p_st: 3 }).d === false);
  ok('recusa sem mesa', !!ped(lin(), '3', { p_mesa: ' ' }).e);
  const esgota = v => psql(`update casas set menu=(select jsonb_set(menu,'{items}',jsonb_agg(case when i->>'id'='${it.id}' then i||'{"on":${v}}' else i end)) from jsonb_array_elements(menu->'items') i) where slug='${slug}'`);
  esgota(false); ok('recusa esgotado', /acabou/.test(ped(lin(), '4').e?.message)); q = await cli(); ok('esgotado aparece sem botão', !await q.locator(`.mais[data-id="${it.id}"]`).count() && /Esgotado/.test(await tx(q, `.it[data-id="${it.id}"]`))); await q.context().close(); esgota(true);
  let n = 0; while (n < 65 && !ped(lin(), '9').e) n++; ok('limite por endereço comporta um salão cheio', n === 60, n);
  muda({ open: false }); ok('recusa casa fechada', /não está recebendo/.test(ped(lin(), '5').e?.message)); muda({ open: true, pub: false }); ok('recusa casa não publicada', /não está recebendo/.test(ped(lin(), '5').e?.message));

  console.log('erros', errs); if (errs.length) process.exitCode = 1;
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
