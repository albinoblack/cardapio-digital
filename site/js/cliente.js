/* O cardápio que o cliente vê: lista, produto, sacola, envio e acompanhamento.
   A demonstração e a prévia do painel usam as mesmas telas. */
import { $, CLI, DEMO, LINHAS_MAX, PAINEL, QTD_MAX, brl, copia, esc, falha, guardado, ic, norm, tela, toast } from './base.js';
import { CHEIA, FLOW, KEY, S, SLUG, TEMAS, TROCA, U, ateLegivel, base, contraste, imgOk, it, limpa, loja, lum, opts, pic, rgb, temFoto, totalDe, val } from './dados.js';
import { LANGS, ds, idioma, nm, t } from './idiomas.js';
import { rpc } from './rede.js';

export const mesaUrl = CLI ? (new URLSearchParams(location.search).get('mesa') || '').replace(/[^\w\sÀ-ú-]/g, '').slice(0, 20) : '';

/* ---------- contas da sacola ---------- */
const pode = () => S.shop.open && (S.shop.mode === 'mesa' || S.shop.mode === 'zap' && (!!S.shop.zap || !CLI));
const live = () => S.cart.filter(l => it(l.id)?.on && val(it(l.id), l) >= 0);
const sum = () => live().reduce((a, l) => a + val(it(l.id), l) * l.q, 0);
const fee = () => S.shop.fee && S.tip ? Math.round(sum() * 10) / 100 : 0;
const total = () => Math.round((sum() + fee()) * 100) / 100;
/* linhas cujo preço mudou desde que o cliente escolheu; l.p é o preço que ele viu por último */
const mudadas = () => live().filter(l => {
  const v = val(it(l.id), l);
  l.p ??= v;
  return Math.abs(v - l.p) > .004;
});
export const guardaSacola = () => {
  if (PAINEL) return true;
  const { cart, who, where, mine, tip, tent } = S;
  return guardado(KEY, DEMO ? S : { cart, who, where, mine, tip, tent, L: idioma.at });
};

/* ---------- lista ---------- */
const preco = i => `${i.sizes?.length ? `<small>${t('a partir de')}</small> ` : ''}${brl(base(i))}`;
const temTr = () => S.items.some(i => i.tr?.en || i.tr?.es);
const temaAtual = () => loja().tema || '01';

/* A cor escolhida pela casa entra no lugar da cor de ação do tema, clareada ou escurecida até ficar legível. */
function pinta() {
  const e = document.querySelector('.phone'), k = temaAtual(), T = TEMAS[k], cor = loja().cor, url = `https://fonts.googleapis.com/css2?family=${T[4]}&display=swap`;
  e.dataset.tema = k;
  let f = $('letra');
  if (!f) { f = document.createElement('link'); f.id = 'letra'; f.rel = 'stylesheet'; document.head.append(f); }
  if (f.getAttribute('href') !== url) f.href = url;
  for (const v of ['--red', '--on', '--redt']) e.style.removeProperty(v);
  if (!/^#[0-9a-f]{6}$/i.test(cor || '')) return;
  const c = rgb(cor), fundo = rgb(T[2]), branco = [255, 255, 255];
  e.style.setProperty('--red', `rgb(${c})`);
  e.style.setProperty('--on', contraste(c, branco) >= 4.5 ? '#fff' : '#140a0c');
  e.style.setProperty('--redt', ateLegivel(c, lum(fundo) < .2 ? branco : [0, 0, 0], fundo));
}

const etapas = o => `<div class="steps">${FLOW.slice(0, 4).map((f, i) => `<span class="${i <= o.st ? 'on' : ''}">${t(f)}</span>`).join('')}</div>`;
const meuPedido = () => DEMO ? S.orders.find(o => o.id === S.mine?.id) : S.mine;

export function head() {
  const s = loja(), m = mesaUrl || (DEMO && s.mode === 'mesa' ? '4' : '');
  pinta();
  const linguas = temTr() ? `<select id="lang" aria-label="${t('Idioma')}">${Object.keys(LANGS).map(k => `<option value="${k}" ${k === idioma.at ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}</select>` : '';
  const troca = TROCA ? `<label class="troca"><span>${t('Tema')}</span>${ic('desce', 18)}<select id="tema" aria-label="${t('Trocar tema')}">${Object.entries(TEMAS).map(([k, T]) => `<option value="${k}" ${k === temaAtual() ? 'selected' : ''}>${T[0]}</option>`).join('')}</select></label>` : '';
  const situacao = [t(s.open ? 'Aberto' : 'Fechado'), esc(s.prazo || s.hours), m && `${t('Mesa')} ${esc(m)}`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  $('hero').classList.toggle('comcapa', imgOk(s.capa));
  $('hero').innerHTML = `${imgOk(s.capa) ? `<div class="capa"><img src="${s.capa}" alt=""></div>` : ''}<div class="marca">${imgOk(s.logo) ? `<img class="logo" src="${s.logo}" alt="">` : ''}<h1${s.name.length > 14 ? ' class="longo"' : ''}>${esc(s.name)}</h1><div class="acoes">${linguas}<button class="ic" data-a="busca" aria-label="${t('Buscar')}" aria-expanded="${!$('busca').hidden}">${ic('lupa', 28, 1.8)}</button></div></div><p class="st ${s.open ? '' : 'fechado'}">${situacao}${troca}</p>`;
  $('q').placeholder = t('Buscar no cardápio');
  $('q').setAttribute('aria-label', t('Buscar no cardápio'));
  $('fechaq').textContent = t('Fechar');
  $('fechaq').setAttribute('aria-label', t('Fechar busca'));
  $('chips').setAttribute('aria-label', t('Categorias'));
  const o = meuPedido();
  $('track').innerHTML = !o ? '' : `<div class="track" role="status"><b>${t('Seu pedido nº')} ${o.n}</b>${o.st === 4 ? `<p>${t('Pedido cancelado')}. ${t('Fale com alguém da equipe.')}</p>` : etapas(o)}${o.st > 2 ? `<button class="sec" data-a="done">${t('Dispensar')}</button>` : ''}</div>`;
}

const temOpcoes = i => !!(i.sizes?.length || i.extras?.length);
const etiquetas = i => esc(i.tags.map(t).join(', '));
/* o primeiro item em destaque de cada categoria ganha a foto grande; sem foto ou na busca, todos são linhas */
function cartao(i, heroi) {
  const n = esc(nm(i)), f = temFoto(i);
  const foto = f ? `<div class="pic">${pic(i)}${heroi ? `<span class="selo">${t('Destaque')}</span>` : ''}</div>` : '';
  const botao = i.on && pode() ? `<button class="mais" data-a="mais" data-id="${i.id}" aria-label="${t('Adicionar')} ${n}">${ic('mais', 22, 1.8)}</button>` : '';
  return `<article class="it${heroi ? ' heroi' : ''}${i.on ? '' : ' off'}${f ? '' : ' semfoto'}" data-id="${i.id}">${foto}<h3><button class="abre" data-a="item" data-id="${i.id}">${n}</button></h3><b class="pr">${i.on ? preco(i) : t('Esgotado hoje')}</b><p>${esc(ds(i))}${i.tags[0] ? ` <span class="tag">${etiquetas(i)}</span>` : ''}</p>${botao}</article>`;
}
export function list() {
  const q = norm($('q').value.trim());
  const achou = i => !q || norm([i.name, i.desc, nm(i), ds(i), ...i.tags, ...i.tags.map(t)].join(' ')).includes(q);
  const grupos = S.cats.map(c => [c, S.items.filter(i => i.cat === c.id && achou(i))]).filter(x => x[1].length);
  $('chips').innerHTML = grupos.map(([c], i) => `<button data-a="jump" data-id="${c.id}" aria-current="${!i}">${esc(nm(c))}</button>`).join('');
  $('list').innerHTML = grupos.map(([c, itens]) => {
    const h = !q && itens.find(i => i.star && i.on && temFoto(i));
    return `<section class="cat" id="cat-${c.id}"><h2>${esc(nm(c))}</h2><div class="its">${h ? cartao(h, 1) : ''}${itens.filter(i => i !== h).map(i => cartao(i)).join('')}</div></section>`;
  }).join('') + (grupos.length
    ? `<footer class="fim">${[S.shop.line, S.shop.hours].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}${DEMO ? '<p>Estabelecimento fictício, criado para demonstração.</p>' : ''}</footer>`
    : `<div class="cat nada"><h2>${t('Nada encontrado')}</h2><p class="mut">${t('Tente outro nome, como café ou peixe.')}</p></div>`);
}

/* ---------- sacola ---------- */
function linha(l, completa) {
  const i = it(l.id), x = S.cart.indexOf(l), o = opts(l), n = esc(nm(i));
  return `<div class="ln"><div class="nl"><b>${n}</b>${o ? `<small>${esc(o)}</small>` : ''}</div><span class="vl">${brl(val(i, l) * l.q)}</span><div class="qty"><button data-a="l-" data-i="${x}" aria-label="${t('Diminuir')} ${n}">${ic('menos', 20, 1.8)}</button><b>${l.q}</b><button data-a="l+" data-i="${x}" aria-label="${t('Aumentar')} ${n}" ${l.q < QTD_MAX ? '' : 'disabled'}>${ic('mais', 22, 1.8)}</button></div><div class="al">${completa ? `<button class="lnk" data-a="led" data-i="${x}" aria-label="${t('Editar')} ${n}">${t('Editar')}</button>` : ''}<button class="lnk" data-a="lx" data-i="${x}" aria-label="${t('Remover')} ${n}">${t('Remover')}</button></div></div>`;
}
/* barra no celular e resumo ao lado no computador; o CSS mostra um dos dois */
export function cart() {
  const l0 = pode() ? live() : [], n = l0.reduce((a, l) => a + l.q, 0);
  $('cart').innerHTML = n ? `<div class="cart"><button class="pri" data-a="cart"><span class="n" aria-label="${n} ${t('na sacola')}">${n}</span><span class="vs">${t('Ver sacola')}</span><span class="tt">${brl(sum())}</span></button></div>` : '';
  $('lado').innerHTML = !pode() ? '' : `<h2>${t('Sua sacola')}</h2>${n ? `<div class="lns">${l0.map(l => linha(l)).join('')}</div><div class="row tot"><b>Total</b><b>${brl(sum())}</b></div><button class="pri" data-a="cart">${t('Finalizar pedido')}</button>` : `<p class="mut">${t('Os itens que você escolher aparecem aqui.')}</p>`}`;
  document.querySelector('.phone').classList.toggle('comlado', pode());
}

/* ---------- telas sobre o cardápio ---------- */
const voltarBt = () => `<button class="sec" data-a="close">${t('Voltar ao cardápio')}</button>`;
const escolhas = (i, s) => {
  const op = (tipo, nome, lista, marcado, mais) => lista.map((x, k) => `<label><input type="${tipo}" name="${nome}" value="${k}" ${marcado(x) ? 'checked' : ''}><span>${esc(x.n)}</span><b>${mais}${brl(x.p)}</b></label>`).join('');
  return `${i.sizes?.length ? `<fieldset class="esc"><legend>${t('Tamanho')}<small>${t('Obrigatório, escolha 1')}</small></legend>${op('radio', 'size', i.sizes, x => s.size === x.n, '')}</fieldset>` : ''}${i.extras?.length ? `<fieldset class="esc"><legend>${t('Adicionais')}<small>${t('Opcional')}</small></legend>${op('checkbox', 'extra', i.extras, x => s.ex.includes(x.n), '+ ')}</fieldset>` : ''}`;
};
const rotulo = (i, s) => `${t(s.ed >= 0 ? 'Salvar' : 'Adicionar')} • ${brl(val(i, s) * s.q)}`;

function telaItem(s) {
  const i = it(s.id);
  if (!i) return '';
  const can = i.on && pode(), f = temFoto(i);
  const motivo = !i.on ? 'Este item está esgotado hoje.' : !S.shop.open ? 'A casa está fechada. Você pode ver o cardápio, mas não pedir.' : 'Gostou? Chame alguém da equipe para pedir.';
  return `<div class="det${f ? '' : ' semfoto'}">${f ? `<div class="big">${pic(i)}</div>` : ''}<div class="in"><div class="tit"><h2>${esc(nm(i))}</h2><b class="pr">${preco(i)}</b>${ds(i) ? `<p>${esc(ds(i))}</p>` : ''}${i.tags[0] ? `<p class="mut">${etiquetas(i)}</p>` : ''}</div>${can ? `${escolhas(i, s)}<label class="obs">${t('Observações')}<textarea id="obs" rows="1" maxlength="140" placeholder="${t('Ex.: sem cebola')}">${esc(s.obs)}</textarea></label>` : `<p class="note">${t(motivo)}</p>`}${s.erro ? `<p class="err" role="alert">${esc(s.erro)}</p>` : ''}</div></div>${can ? `<div class="pe"><div class="qty" role="group" aria-label="${t('Quantidade')}"><button data-a="q-" aria-label="${t('Diminuir')}" ${s.q > 1 ? '' : 'disabled'}>${ic('menos', 20, 1.8)}</button><b aria-live="polite">${s.q}</b><button data-a="q+" aria-label="${t('Aumentar')}" ${s.q < QTD_MAX ? '' : 'disabled'}>${ic('mais', 22, 1.8)}</button></div><button class="pri" data-a="add">${rotulo(i, s)}</button></div>` : ''}`;
}
function telaSacola() {
  const zap = S.shop.mode === 'zap', l0 = live(), novos = mudadas();
  if (!l0.length) return `<div class="in"><h2>${t('Sua sacola')}</h2>${S.cart.length ? `<p class="note">${t('Um item da sacola acabou e saiu do pedido.')}</p>` : ''}<p>${t('Sua sacola está vazia.')}</p>${voltarBt()}</div>`;
  const aviso = novos.length ? `<div class="note mudou" role="alert"><b>${t('O preço mudou')}</b>${novos.map(l => `<p>${esc(nm(it(l.id)))}: ${brl(val(it(l.id), l))} <small>(${t('antes')} ${brl(l.p)})</small></p>`).join('')}<p>${t('Confira o novo valor antes de enviar.')}</p></div>` : '';
  const acao = U.enviando ? ['send', t('Enviando…')] : novos.length ? ['aceita', `${t('Aceitar novo total')} • ${brl(total())}`]
    : ['send', t(!S.shop.open ? 'A casa está fechada' : zap ? 'Ver mensagem do WhatsApp' : 'Enviar para a cozinha')];
  return `<div class="in"><h2>${t('Sua sacola')}</h2>${S.cart.length > l0.length ? `<p class="note">${t('Um item da sacola acabou e saiu do pedido.')}</p>` : ''}${aviso}<div class="lns">${l0.map(l => linha(l, 1)).join('')}</div>${S.shop.fee ? `<div class="row"><button class="sw" role="switch" aria-checked="${S.tip}" data-a="tip">${t('Serviço opcional de 10%')}</button><span>${brl(fee())}</span></div>` : ''}<div class="row tot"><b>Total</b><b>${brl(total())}</b></div><div class="g2"><label>${t('Seu nome')}<input id="who" maxlength="40" autocomplete="off" value="${esc(S.who)}"></label><label>${t('Mesa ou quarto')}<input id="where" maxlength="30" autocomplete="off" placeholder="${t('Ex.: mesa 4')}" value="${esc(S.where)}"></label></div><p class="mut">${t('Pagamento no caixa.')}</p><p class="err" id="cerr" role="alert">${esc(U.erro)}</p></div><div class="pe"><button class="pri" data-a="${acao[0]}" ${pode() && !U.enviando ? '' : 'disabled'}>${acao[1]}</button></div>`;
}
const telaZap = s => `<div class="in"><h2>${t('Mensagem para a casa')}</h2><p class="mut">${S.shop.zap ? t('Toque no botão e envie a mensagem na conversa que abrir.') : 'No uso real, um botão abre o WhatsApp do restaurante. Para testar, preencha um número em Dono, na página Configurações.'}</p><p class="msg">${esc(s.t)}</p>${S.shop.zap ? `<a class="pri bt" target="_blank" rel="noopener" href="https://wa.me/${S.shop.zap}?text=${encodeURIComponent(s.t)}">${t('Abrir o WhatsApp')}</a>` : ''}${voltarBt()}</div>`;
const telaEnviado = () => {
  const o = meuPedido();
  if (o?.st === 4) return `<div class="in"><h2>${t('Pedido cancelado')}</h2><p>${t('Fale com alguém da equipe.')}</p>${voltarBt()}</div>`;
  return `<div class="in"><h2>${t('Pedido enviado')}</h2><p>${t('A cozinha já recebeu. Acompanhe por aqui e pague no caixa.')}</p>${o ? etapas(o) : ''}${DEMO ? '<p class="note">Para ver o outro lado, abra Dono, página Pedidos, e avance a etapa.</p>' : ''}${voltarBt()}</div>`;
};
export const telaCliente = () => { const s = U.cs; return !s ? '' : { item: telaItem, cart: telaSacola, zap: telaZap, ok: telaEnviado }[s.k](s); };
export const nomeTela = () => U.cs?.k === 'item' ? esc(nm(it(U.cs.id) || { name: '' })) : t(U.cs?.k === 'cart' ? 'Sua sacola' : 'Seu pedido');

/* ---------- envio ---------- */
const espera = ms => new Promise(r => setTimeout(r, ms));
const erroNaSacola = m => { U.erro = m; };
export async function menuPublico() {
  const m = await rpc('cardapio', { p_slug: SLUG });
  if (!m) throw falha('', 404);
  Object.assign(S, limpa(m));
  if (!S.shop.pub) throw falha('', 423);
  document.title = S.shop.name + ', cardápio';
}
/* Uma tentativa sem resposta pode ter virado pedido. Pergunta ao banco antes de fazer qualquer outra coisa. */
async function confereTentativa() {
  const r = await rpc('pedido_da_chave', { p_slug: SLUG, p_chave: S.tent.chave });
  if (r) { S.mine = { id: r.id, n: r.n, st: r.st }; }
  return !!r;
}
/* A mesma sacola usa sempre a mesma chave, então reenviar nunca cria outro pedido. */
async function envia() {
  const linhas = live().map(l => ({ id: l.id, q: l.q, size: l.size, extras: l.ex, obs: l.obs, preco: val(it(l.id), l) }));
  const sig = JSON.stringify([linhas.map(({ preco, ...l }) => l), S.where, S.who, S.tip]);
  if (S.tent && S.tent.sig !== sig) {
    if (await confereTentativa()) { S.tent = null; return erroNaSacola(t('O pedido anterior já tinha chegado à cozinha. O que está na sacola ainda não foi enviado.')); }
    S.tent = null;
  }
  S.tent ||= { chave: crypto.randomUUID(), sig };
  guardaSacola();
  const corpo = { p_slug: SLUG, p_mesa: S.where, p_nome: S.who, p_servico: !!S.tip, p_linhas: linhas, p_chave: S.tent.chave, p_total: total() };
  let r;
  for (const pausa of [1500, 4000, 0]) {
    try { r = await rpc('faz_pedido', corpo); break; } catch (e) {
      const semResposta = e.st === 0 || e.st >= 500;
      if (!semResposta) {
        S.tent = null;
        if (e.st === 400) await menuPublico().catch(() => {});
        return erroNaSacola(e.message);
      }
      if (!pausa) return erroNaSacola(t('Não conseguimos confirmar o envio. Toque de novo: o pedido não será duplicado.'));
      if ($('cerr')) $('cerr').textContent = t('Sem conexão. Tentando de novo…');
      await espera(pausa);
    }
  }
  S.tent = null;
  if (r.mudou) {
    await menuPublico();
    return mudadas().length ? 0 : erroNaSacola(t('Confira o novo valor antes de enviar.'));
  }
  S.mine = { id: r.id, n: r.n, st: r.st };
  S.cart = [];
  U.cs = { k: 'ok' };
}
async function enviando(f) {
  U.enviando = true; U.erro = '';
  tela.desenha();
  try { await f(); } catch (e) { erroNaSacola(t(e.message)); }
  U.enviando = false;
  tela.desenha();
}
const mensagemZap = () => {
  const linhas = live().map(l => { const i = it(l.id); return `${l.q}x ${i.name}${opts(l) ? ` (${opts(l)})` : ''}: ${brl(l.q * val(i, l))}`; });
  U.cs = { k: 'zap', t: `Olá, ${S.shop.name}! Aqui é ${S.who.trim()}, ${S.where.trim()}. Quero pedir:\n\n${linhas.join('\n')}\n${fee() ? `\nServiço opcional: ${brl(fee())}` : ''}\nTotal: ${brl(total())}` };
};
function send() {
  if (!live().length || U.enviando) return;
  const zap = S.shop.mode === 'zap', falta = zap && !S.who.trim() ? 'who' : !S.where.trim() ? 'where' : '';
  U.erro = '';
  if (falta) { U.erro = t(falta === 'who' ? 'Escreva seu nome.' : 'Escreva a mesa ou o quarto.'); U.foco = falta; return; }
  /* antes de montar a mensagem, confere preços e disponibilidade no banco */
  if (zap) { CLI ? enviando(async () => { await menuPublico(); if (pode() && live().length && !mudadas().length) mensagemZap(); }) : mensagemZap(); return; }
  if (PAINEL) { U.cs = null; toast('Isto é uma prévia. O pedido não foi enviado.'); return; }
  if (CLI) { enviando(envia); return; }
  const linhas = live().map(l => ({ q: l.q, name: it(l.id).name, size: l.size, extras: l.ex, obs: l.obs, price: val(it(l.id), l) })), n = S.n++;
  const o = { id: 'demo-' + n, n, mesa: S.where.trim(), nome: S.who.trim(), st: 0, taxa: fee(), linhas, criado: new Date().toISOString(), preparo: null, pronto: null, entregue: null, cancelado: null, motivo: '' };
  S.orders.push({ ...o, total: totalDe(o) });
  S.mine = { id: o.id, n };
  S.cart = [];
  U.cs = { k: 'ok' };
}

/* acompanhamento do pedido enviado */
export async function segue() {
  if (!S.mine || S.mine.st > 2 || document.hidden) return;
  try {
    const r = await rpc('etapa_pedido', { p_id: S.mine.id });
    if (!r) throw falha('', 404);
    if (r.st !== S.mine.st) { S.mine.st = r.st; tela.desenha(); }
  } catch (e) { if (e.st === 404) { S.mine = null; tela.desenha(); } }
}
/* página reaberta depois de um envio sem resposta */
export async function retomaTentativa() {
  if (!S.tent) return;
  try {
    if (!await confereTentativa()) return;
    S.tent = null; S.cart = [];
    toast(t('Seu pedido chegou à cozinha.'));
    tela.desenha();
  } catch { /* sem conexão: a chave continua guardada para a próxima vez */ }
}

/* ---------- ações ---------- */
const chaveLinha = l => JSON.stringify([l.id, l.size, l.ex, l.obs]);
/* junta linhas iguais; nunca passa do limite nem corta a quantidade em silêncio */
function poe(nova, onde = -1) {
  const outra = S.cart.findIndex((l, x) => x !== onde && chaveLinha(l) === chaveLinha(nova));
  if (outra >= 0) {
    if (S.cart[outra].q + nova.q > QTD_MAX) return 'Limite de 50 unidades por item.';
    S.cart[outra].q += nova.q; S.cart[outra].p = nova.p;
    if (onde >= 0) S.cart.splice(onde, 1);
  } else if (onde >= 0) S.cart[onde] = nova;
  else if (live().length >= LINHAS_MAX) return 'A sacola aceita até 40 linhas.';
  else S.cart.push(nova);
  return '';
}
export const ACOES = {
  item: id => U.cs = { k: 'item', id, q: 1, obs: '', size: it(id).sizes?.[0]?.n || '', ex: [] },
  cart: () => { U.erro = ''; U.cs = { k: 'cart' }; },
  'q+': () => U.cs.q < QTD_MAX && U.cs.q++,
  'q-': () => { U.cs.erro = ''; if (U.cs.q > 1) U.cs.q--; },
  mais(id) {
    const i = it(id);
    if (temOpcoes(i)) return ACOES.item(id);
    const erro = poe({ id, q: 1, obs: '', size: '', ex: [], p: val(i, {}) });
    if (erro) toast(t(erro));
  },
  add() {
    const { id, q, obs, size, ex, ed } = U.cs;
    if (id === 'previa') return toast('Isto é uma prévia do produto.');
    const erro = poe({ id, q, obs: obs.trim(), size, ex, p: val(it(id), U.cs) }, ed >= 0 ? ed : -1);
    if (erro) { U.cs.erro = t(erro); return; }
    U.cs = ed >= 0 ? { k: 'cart' } : null;
  },
  led(_, i) { const l = S.cart[i]; U.cs = { k: 'item', id: l.id, q: l.q, obs: l.obs, size: l.size, ex: [...l.ex], ed: +i }; },
  lx(_, i) { const antes = copia(S.cart), n = nm(it(S.cart[i].id)); S.cart.splice(i, 1); toast(`${n} saiu da sacola`, () => S.cart = antes); },
  'l+': (_, i) => S.cart[i].q < QTD_MAX && S.cart[i].q++,
  'l-': (_, i) => { if (--S.cart[i].q < 1) S.cart.splice(i, 1); },
  tip: () => S.tip = !S.tip,
  aceita: () => { for (const l of mudadas()) l.p = val(it(l.id), l); U.erro = ''; },
  send, done: () => S.mine = null,
  busca() { const b = $('busca'); b.hidden = !b.hidden; if (b.hidden) $('q').value = ''; else U.foco = 'q'; }
};
/* guarda o que está digitado antes de redesenhar */
export function colhe() {
  if ($('who')) { S.who = $('who').value; S.where = $('where').value; }
  if (U.cs?.k === 'item' && $('obs')) U.cs.obs = $('obs').value;
}
export function aoMudar(el) {
  if (el.id === 'tema') {
    U.tema = el.value === S.shop.tema && !CHEIA ? '' : el.value;
    if (CHEIA) history.replaceState(history.state, '', '/?tema=' + el.value);
    U.foco = 'tema'; tela.desenha();
  }
  if (el.name === 'size' || el.name === 'extra') {
    const i = it(U.cs.id);
    colhe();
    if (el.name === 'size') U.cs.size = i.sizes[+el.value].n;
    else U.cs.ex = i.extras.filter((x, k) => document.querySelector(`#csheet [name=extra][value="${k}"]`).checked).map(x => x.n);
    document.querySelector('#csheet [data-a=add]').textContent = rotulo(i, U.cs);
  }
}

/* categoria marcada conforme a rolagem */
export function spy() {
  const s = $('scr'), lim = s.getBoundingClientRect().top + $('chips').offsetHeight + 40;
  let c = null;
  for (const e of document.querySelectorAll('#list .cat[id]')) if (!c || e.getBoundingClientRect().top <= lim || s.scrollTop > 0 && s.scrollTop + s.clientHeight >= s.scrollHeight - 2) c = e.id.slice(4);
  if (U.alvo) c = U.alvo;
  document.querySelectorAll('#chips button').forEach(b => {
    const on = b.dataset.id === c;
    if (on && b.getAttribute('aria-current') !== 'true') $('chips').scrollTo({ left: b.offsetLeft - 60 });
    b.setAttribute('aria-current', on);
  });
}
export function pula(id) {
  const s = $('scr'), z = +getComputedStyle(document.querySelector('.phone')).zoom || 1;
  U.alvo = id; clearTimeout(U.at); U.at = setTimeout(() => U.alvo = '', 700);
  spy();
  const topo = ($('cat-' + id).getBoundingClientRect().top - s.getBoundingClientRect().top) / z;
  s.scrollTo({ top: s.scrollTop + topo - $('chips').offsetHeight, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
