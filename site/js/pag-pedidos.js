/* Pedidos em colunas, modo cozinha e histórico. */
import { $, DEMO, PAINEL, brl, esc, ic, tela, toast } from './base.js';
import { FLOW, S, U, opts } from './dados.js';
import { G } from './gravar.js';
import { P, abertos, atrasado, atualiza, historico, minutos, muda, onde, preparaSom, somLigado, somPronto, tempo, trocaSom } from './pedidos.js';

const COLUNAS = ['Novos', 'Em preparo', 'Prontos'], AVANCA = ['Começar preparo', 'Marcar pronto', 'Entregar'];
const hora = x => new Date(x).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: S.shop.fuso });
const diaHora = x => new Date(x).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: S.shop.fuso }).replace(',', ' às');
const linhas = o => `<ul>${o.linhas.map(l => `<li><b>${l.q}×</b><div>${esc(l.name)}${l.size ? `<span class="tam">${esc(l.size)}</span>` : ''}${l.extras?.length ? `<small>+ ${esc(l.extras.join(', '))}</small>` : ''}${l.obs ? `<mark>${esc(l.obs)}</mark>` : ''}</div></li>`).join('')}</ul>`;
const relogio = o => `<span class="crono${atrasado(o) ? ' tarde' : ''}" data-crono="${esc(o.id)}">${ic(atrasado(o) ? 'alerta' : 'relogio', 15)}<span>${tempo(minutos(o))}${atrasado(o) ? ', atrasado' : ''}</span></span>`;

const cartao = o => `<article class="ped s${o.st}${atrasado(o) ? ' tarde' : ''}" aria-label="Pedido ${o.n}, ${esc(onde(o))}"><header><h3>${esc(onde(o))}</h3><span class="n-ped">nº ${o.n}</span></header><p class="quem-p">${o.nome ? `<b>${esc(o.nome)}</b> ` : ''}<span>${hora(o.criado)}</span>${relogio(o)}</p>${linhas(o)}
<footer><b>${brl(+o.total)}</b><span>${o.st ? `<button class="so-ic" data-a="retorna" data-id="${esc(o.id)}" aria-label="Voltar pedido ${o.n} para ${FLOW[o.st - 1].toLowerCase()}" title="Voltar etapa">${ic('desfaz', 18)}</button>` : ''}<button class="so-ic" data-a="cancela" data-id="${esc(o.id)}" aria-label="Cancelar pedido ${o.n}" title="Cancelar pedido">${ic('x', 18)}</button></span></footer>
<button class="bt1" data-a="adv" data-id="${esc(o.id)}">${AVANCA[o.st]}</button></article>`;

const avisoModo = () => S.shop.mode === 'mesa' ? '' : `<p class="aviso-l">${S.shop.mode === 'zap' ? `Hoje os pedidos chegam pelo WhatsApp.${DEMO ? ' Estes são exemplos de pedidos feitos na mesa.' : ''}` : 'Hoje o cardápio é só para consulta.'} Para recebê-los aqui, ative o pedido na mesa. <button class="lnk" data-a="ir" data-id="ajustes">Abrir Configurações</button></p>`;
const ligado = () => {
  if (DEMO) return '';
  const parado = !G.rede || P.em && Date.now() - P.em > 30000;
  return `<span class="rede${parado ? ' caiu' : ''}">${ic(parado ? 'semrede' : 'certo', 16)}${parado ? `Sem conexão${P.em ? `, última atualização às ${hora(P.em)}` : ''}` : P.em ? 'Conectado' : 'Conectando'}</span>`;
};
export const ligacao = () => { if ($('ligacao')) $('ligacao').innerHTML = ligado(); };

export function html() {
  const L = abertos(), cols = [0, 1, 2].map(st => L.filter(o => o.st === st)), aba = U.col ??= cols.findIndex(c => c.length) < 0 ? 0 : cols.findIndex(c => c.length);
  const som = somLigado();
  return `<div class="barra-p"><div id="ligacao">${ligado()}</div><button class="bt2${som && !somPronto() ? '' : ' curto'}" data-a="som" aria-pressed="${som}" aria-label="Som a cada pedido novo">${ic(som ? 'som' : 'semsom', 18)}<span>${som ? somPronto() ? 'Som ligado' : 'Toque para ativar o som' : 'Som desligado'}</span></button><button class="bt2" data-a="cozinha">${ic(U.cozinha ? 'x' : 'cheia', 18)}<span>${U.cozinha ? 'Sair do modo cozinha' : 'Modo cozinha'}</span></button><button class="bt2 so-painel" data-a="ir" data-id="historico">${ic('relogio', 18)}<span>Histórico</span></button></div>${avisoModo()}
<div class="abas-p" role="group" aria-label="Etapa">${COLUNAS.map((n, i) => `<button data-a="col" data-id="${i}" aria-pressed="${+aba === i}">${n}<span>${cols[i].length}</span></button>`).join('')}</div>
<div class="kanban" data-col="${aba}">${COLUNAS.map((n, i) => `<section class="col-p" data-i="${i}"><h2>${n}<span>${cols[i].length}</span></h2><div>${cols[i].map(cartao).join('') || `<p class="nada">${['Nenhum pedido novo.', 'Nada em preparo.', 'Nada esperando entrega.'][i]}</p>`}</div></section>`).join('')}</div>`;
}
/* só os relógios mudam; o resto da tela fica parado */
export function batida() {
  if (U.pag !== 'pedidos') return;
  for (const e of document.querySelectorAll('[data-crono]')) {
    const o = S.orders.find(x => x.id === e.dataset.crono);
    if (!o) continue;
    const novo = relogio(o);
    if (e.outerHTML !== novo) { e.closest('.ped').classList.toggle('tarde', atrasado(o)); e.outerHTML = novo; }
  }
  ligacao();
}

/* ---------- histórico ---------- */
const doHistorico = o => `<details class="hist"><summary><span class="n-ped">nº ${o.n}</span><b>${esc(onde(o))}${o.nome ? ` <small>${esc(o.nome)}</small>` : ''}</b><span class="mut">${diaHora(o.criado)}</span><span class="st-p s${o.st}">${FLOW[o.st]}</span><b class="val">${brl(+o.total)}</b></summary><div>${linhas(o)}${o.taxa > 0 ? `<p class="mut">Serviço opcional: ${brl(+o.taxa)}</p>` : ''}${o.st === 4 ? `<p><b>Cancelado em ${diaHora(o.cancelado)}.</b> Motivo: ${esc(o.motivo)}</p>` : o.entregue ? `<p class="mut">Entregue em ${diaHora(o.entregue)}</p>` : ''}</div></details>`;
export function historicoHTML() {
  const h = P.hist;
  return `<div class="filtros"><label class="busca-p">${ic('lupa', 18)}<input id="hq" type="search" maxlength="40" placeholder="Número, mesa, nome ou produto" aria-label="Buscar no histórico" value="${esc(h.busca)}"></label><div class="seg" role="group" aria-label="Situação">${[['', 'Todos'], ['3', 'Entregues'], ['4', 'Cancelados']].map(([k, n]) => `<button data-a="hst" data-id="${k}" aria-pressed="${h.st === k}">${n}</button>`).join('')}</div></div>
${h.erro ? `<p class="aviso-l">${esc(h.erro)} <button class="lnk" data-a="hmais" data-id="0">Tentar de novo</button></p>` : ''}${h.lista.map(doHistorico).join('') || (h.lendo || !h.pronto ? '<i class="osso alto"></i>' : `<section class="vazio">${ic('pedidos', 28)}<h2>${h.busca || h.st ? 'Nenhum pedido encontrado' : 'O histórico está vazio'}</h2><p>${h.busca || h.st ? 'Tente outro nome ou limpe o filtro.' : 'Pedidos entregues e cancelados ficam guardados aqui.'}</p></section>`)}
${h.mais ? `<p class="centro-b"><button class="bt2" data-a="hmais" data-id="1" ${h.lendo ? 'disabled' : ''}>${h.lendo ? 'Carregando…' : 'Carregar mais'}</button></p>` : ''}`;
}
export function abre(p) {
  if (p === 'historico') historico();
  else { U.col = undefined; atualiza(); }
}

/* ---------- cancelamento ---------- */
const MOTIVOS = ['Cliente desistiu', 'Produto acabou', 'Pedido repetido'];
export const cancelaHTML = s => `<form class="in" id="fcancela"><h2>Cancelar o pedido ${s.n}?</h2><p>O cliente vê na hora que o pedido foi cancelado. Não dá para desfazer.</p><div class="chips-m">${MOTIVOS.map(m => `<button type="button" class="bt2" data-a="motivo" data-id="${m}">${m}</button>`).join('')}</div><label>Motivo<input id="motivo" maxlength="140" value="${esc(s.motivo)}"></label><p class="err" id="err" role="alert"></p><div class="acoes-f"><button type="button" class="bt2" data-a="close">Voltar</button><button class="bt-perigo">Cancelar pedido</button></div></form>`;

let trava = null;
async function telaCheia(liga) {
  U.cozinha = liga;
  document.body.classList.toggle('cozinha', liga);
  try {
    if (liga) { preparaSom(); await document.documentElement.requestFullscreen?.(); trava = await navigator.wakeLock?.request('screen'); }
    else { trava?.release(); trava = null; if (document.fullscreenElement) await document.exitFullscreen(); }
  } catch { /* sem tela cheia ou sem trava de tela, o modo cozinha funciona igual */ }
}
document.addEventListener('visibilitychange', async () => { if (U.cozinha && !document.hidden) try { trava = await navigator.wakeLock?.request('screen'); } catch { /* opcional */ } });
const acha = id => S.orders.find(o => o.id === id);
export const ACOES = {
  async adv(id) {
    const o = acha(id);
    if (!o || o.st > 2) return;
    const de = o.st;
    if (await muda(o, de + 1)) toast(`${onde(o)}: ${FLOW[de + 1].toLowerCase()}`, () => muda(acha(id) || { ...o, st: de + 1 }, de));
  },
  async retorna(id) { const o = acha(id); if (o?.st) await muda(o, o.st - 1); },
  cancela(id) { const o = acha(id); if (o) U.os = { k: 'cancela', id, n: o.n, motivo: '' }; },
  motivo: m => U.os.motivo = m,
  col: i => U.col = +i, som: trocaSom,
  cozinha: () => telaCheia(!U.cozinha),
  hst(v) { P.hist.st = v || ''; P.hist.lista = []; historico(); },
  hmais: v => { historico(v === '1'); }
};
export function colhe() { if (U.os?.k === 'cancela' && $('motivo')) U.os.motivo = $('motivo').value; }
export async function aoEnviar(f) {
  if (f.id !== 'fcancela') return;
  const o = acha(U.os.id), m = U.os.motivo.trim();
  if (!m) { $('err').textContent = 'Escreva o motivo do cancelamento.'; $('motivo').focus(); return false; }
  U.os = null;
  if (o && await muda(o, 4, m)) toast(`Pedido ${o.n} cancelado`);
}
let espera;
export function aoDigitar(el) {
  if (el.id !== 'hq') return;
  P.hist.busca = el.value; clearTimeout(espera);
  espera = setTimeout(() => historico(), PAINEL ? 350 : 0);
}
/* sair da tela cheia pelo Esc também sai do modo cozinha */
document.addEventListener('fullscreenchange', () => { if (U.cozinha && !document.fullscreenElement) { telaCheia(false); tela.desenha(); } });
