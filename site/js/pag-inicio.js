/* Visão geral: indicadores calculados com os pedidos registrados e atalhos. */
import { DEMO, brl, esc, ic, plural, toast } from './base.js';
import { FLOW, S, U } from './dados.js';
import { P, onde, resumo } from './pedidos.js';
import { enderecoCardapio, foto, vai } from './painel.js';

const PERIODO = { 1: 'hoje', 7: 'nos últimos 7 dias', 30: 'nos últimos 30 dias' };
const dia = (d, o) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', o).replace('.', '');

/* Barras em SVG: uma série, uma cor. O valor de cada dia aparece ao passar o mouse, focar ou tocar. */
function grafico(dias) {
  const W = matchMedia('(max-width:767px)').matches ? 340 : 640, H = 190, pe = 24, topo = 22, max = Math.max(...dias.map(d => d.valor)), passo = W / dias.length, l = Math.min(44, passo * .62), muitos = dias.length > 10;
  const y = v => max ? (H - pe - topo) * v / max : 0, maior = dias.findIndex(d => d.valor === max);
  const cada = W < 400 ? 10 : 5;
  const barra = (d, i) => {
    const h = Math.max(d.valor ? 3 : 0, y(d.valor)), x = i * passo + (passo - l) / 2, r = Math.min(4, h), b = H - pe;
    const rot = !muitos ? dia(d.d, { weekday: 'short' }) : i % cada === cada - 1 ? dia(d.d, { day: '2-digit', month: '2-digit' }) : '';
    return `<g class="b" tabindex="0" role="img" aria-label="${dia(d.d, { day: 'numeric', month: 'long' })}: ${brl(d.valor)}, ${plural(d.n, 'pedido', 'pedidos')}"><rect class="alvo" x="${i * passo}" y="0" width="${passo}" height="${b}"/>${h ? `<path d="M${x} ${b}v${-(h - r)}q0 ${-r} ${r} ${-r}h${l - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ''}<text class="eixo" x="${i * passo + passo / 2}" y="${H - 6}">${rot}</text><text class="v${i === maior && max ? ' fixo' : ''}" x="${Math.min(W - 40, Math.max(40, i * passo + passo / 2))}" y="${b - h - 7}">${brl(d.valor)}</text></g>`;
  };
  return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="group" aria-label="Valor dos pedidos entregues por dia"><path class="base" d="M0 ${H - pe}H${W}"/>${dias.map(barra).join('')}</svg>`;
}
const numero = (n, v, d = '') => `<div class="num"><span>${n}</span><b>${v}</b>${d ? `<small>${d}</small>` : ''}</div>`;

function avisos() {
  const s = S.shop, a = [];
  if (s.guia) a.push(`<div class="aviso"><div><b>Falta pouco para o seu cardápio ficar pronto</b><p>Você parou na etapa ${s.guia} de 6.</p></div><button class="bt1" data-a="ir" data-id="guia">Continuar</button></div>`);
  else if (!s.pub) a.push(`<div class="aviso"><div><b>Seu cardápio ainda não está no ar</b><p>Quem abrir o link vê um aviso de que ele está em preparação.</p></div><button class="bt1" data-a="publica">Publicar cardápio</button></div>`);
  if (s.mode === 'zap' && !s.zap && !DEMO) a.push('<div class="aviso"><div><b>Falta o número do WhatsApp</b><p>Sem ele, o cliente vê o cardápio mas não consegue pedir.</p></div><button class="bt1" data-a="ir" data-id="ajustes">Preencher</button></div>');
  return a.join('');
}
/* casa que ainda não recebe pedidos pelo sistema: explica o que falta, em vez de mostrar zeros */
function semPedidos() {
  const m = S.shop.mode;
  const [t, d, b] = m === 'mesa' ? ['Nenhum pedido ainda', 'Coloque os QR Codes nas mesas. Quando o primeiro pedido for entregue, os números do dia aparecem aqui.', ['mesas', 'Gerar QR Codes']]
    : m === 'zap' ? ['Seus pedidos chegam pelo WhatsApp', 'Eles são combinados na conversa e não passam por aqui, por isso não entram em nenhum número. Para ver valor, ticket médio e produtos mais pedidos, receba os pedidos direto no painel.', ['ajustes', 'Mudar a forma de pedir']]
      : ['Seu cardápio está no modo consulta', 'O cliente vê os produtos e chama a equipe para pedir. Para acompanhar pedidos e valores aqui, ative o pedido na mesa ou pelo WhatsApp.', ['ajustes', 'Mudar a forma de pedir']];
  return `<section class="vazio">${ic(m === 'mesa' ? 'qr' : 'pedidos', 28)}<h2>${t}</h2><p>${d}</p><button class="bt2" data-a="ir" data-id="${b[0]}">${b[1]}</button></section>`;
}
export function html() {
  resumo();
  const dias = U.dias || 1, r = P.resumo, d = r?.d, venda = S.items.filter(i => i.on).length, fora = S.items.length - venda;
  const produtos = numero('Produtos à venda', venda) + `<button class="num" data-a="esgotados">${`<span>Esgotados</span><b>${fora}</b>`}</button>`;
  const atalhos = `<section class="atalhos"><h2>Atalhos</h2><div><button data-a="new">${ic('mais')}Novo produto</button><button data-a="ir" data-id="mesas">${ic('qr')}Gerar QR Code</button><button data-a="copia" data-id="${esc(enderecoCardapio())}">${ic('copiar')}Copiar link do cardápio</button><a href="${esc(enderecoCardapio())}" target="_blank" rel="noopener">${ic('externo')}Ver cardápio público</a></div></section>`;
  let meio;
  if (d && !d.algum) meio = `<div class="nums">${produtos}</div>${semPedidos()}`;
  else if (!d && r?.erro) meio = `<div class="nums">${produtos}</div><section class="vazio">${ic('semrede', 28)}<h2>Não conseguimos carregar os números</h2><p>${esc(r.erro)}</p><button class="bt2" data-a="recarrega">Tentar de novo</button></section>`;
  else {
    const v = x => d ? x() : '<i class="osso"></i>';
    meio = `<div class="nums">${numero('Valor entregue', v(() => brl(d.valor)), 'Soma dos pedidos')}${numero('Pedidos entregues', v(() => d.entregues), d?.cancelados ? plural(d.cancelados, 'cancelado', 'cancelados') : '')}${numero('Ticket médio', v(() => d.entregues ? brl(d.valor / d.entregues) : '–'), 'Por pedido')}<button class="num" data-a="ir" data-id="pedidos"><span>Em andamento</span><b>${v(() => d.andamento)}</b><small>Agora</small></button>${produtos}</div>
${S.shop.mode !== 'mesa' ? `<p class="obs-n">${DEMO ? 'Números de exemplo. ' : ''}Só entram pedidos feitos na mesa pelo sistema. Conversas de WhatsApp não são contadas.</p>` : ''}
<div class="duas"><section><h2>Valor entregue por dia</h2><p class="mut">${dias === 30 ? 'Últimos 30 dias' : 'Últimos 7 dias'}. Não indica pagamento recebido.</p>${d ? grafico(d.dias) : '<i class="osso alto"></i>'}</section>
<section><h2>Mais pedidos</h2><p class="mut">Entregues ${PERIODO[dias]}</p>${!d ? '<i class="osso alto"></i>' : d.produtos.length ? `<ol class="rank">${d.produtos.map(p => `<li><span>${esc(p.nome)}</span><b>${p.q}</b><i style="width:${100 * p.q / d.produtos[0].q}%"></i></li>`).join('')}</ol>` : `<p class="nada">Nenhum pedido entregue ${PERIODO[dias]}.</p>`}</section></div>
<section><div class="tit-s"><h2>Pedidos recentes</h2><button class="lnk" data-a="ir" data-id="historico">Ver histórico</button></div>${!d ? '<i class="osso alto"></i>' : `<table class="rec"><thead><tr><th>Pedido</th><th>Local</th><th>Hora</th><th>Situação</th><th>Valor</th></tr></thead><tbody>${d.recentes.map(o => `<tr><td>${o.n}</td><td>${esc(onde(o))}${o.nome ? ` <small>${esc(o.nome)}</small>` : ''}</td><td>${new Date(o.criado).toLocaleString('pt-BR', { timeZone: S.shop.fuso, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '')}</td><td><span class="st-p s${o.st}">${FLOW[o.st]}</span></td><td>${brl(+o.total)}</td></tr>`).join('')}</tbody></table>`}</section>`;
  }
  const filtro = d && !d.algum ? '' : `<div class="seg" role="group" aria-label="Período">${[[1, 'Hoje'], [7, '7 dias'], [30, '30 dias']].map(([n, t]) => `<button data-a="dias" data-id="${n}" aria-pressed="${dias === n}">${t}</button>`).join('')}</div>`;
  return `${avisos()}<div class="topo-p"><p>${esc(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: S.shop.fuso }))}</p>${filtro}</div>${meio}${atalhos}`;
}
export const ACOES = {
  dias: n => U.dias = +n,
  recarrega: () => P.resumo = null,
  esgotados() { U.fd = 'fora'; U.fc = ''; U.oq = ''; vai('produtos'); },
  publica() { const f = foto(); Object.assign(S.shop, { pub: true, guia: 0 }); toast('Cardápio publicado', f); }
};
