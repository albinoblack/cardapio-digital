/* Casca do painel: menu lateral, cabeçalho, barra do celular, páginas e janelas. */
import { $, DEMO, PAINEL, copia, esc, guardado, ic, lido, toast } from './base.js';
import { S, U, art, imgOk } from './dados.js';
import { ESTADOS, G, agenda, aoMudarEstado, grava, resolveConflito, resumoConflito, situacao } from './gravar.js';
import * as ajustes from './pag-ajustes.js';
import * as aparencia from './pag-aparencia.js';
import * as guia from './pag-guia.js';
import * as inicio from './pag-inicio.js';
import * as pedidos from './pag-pedidos.js';
import * as produtos from './pag-produtos.js';
import { abertos } from './pedidos.js';

/* página: título, desenho, item de menu a que pertence */
const PAGS = {
  inicio: ['Visão geral', inicio.html], pedidos: ['Pedidos', pedidos.html], historico: ['Histórico de pedidos', pedidos.historicoHTML, 'pedidos'],
  produtos: ['Produtos', produtos.html], produto: ['Produto', produtos.editorHTML, 'produtos'], categorias: ['Categorias', produtos.categoriasHTML],
  aparencia: ['Aparência', aparencia.html], mesas: ['Mesas e QR Code', ajustes.mesasHTML], impressao: ['Impressão', ajustes.impressaoHTML],
  ajustes: ['Configurações', ajustes.html], conta: ['Minha conta', ajustes.contaHTML], mais: ['Mais', maisHTML], guia: ['Primeiros passos', guia.html]
};
const MENU = [
  ['Principal', ['inicio', 'pedidos']], ['Cardápio', ['produtos', 'categorias', 'aparencia']],
  ['Operação', ['mesas', 'impressao']], ['Sistema', ['ajustes', 'conta']]
].map(([n, l]) => [n, l.filter(p => p !== 'conta' || PAINEL)]);
const ICONE = { inicio: 'inicio', pedidos: 'pedidos', produtos: 'produtos', categorias: 'categorias', aparencia: 'aparencia', mesas: 'qr', impressao: 'impressao', ajustes: 'ajustes', conta: 'conta' };
/* páginas em que a prévia do cardápio aparece ao lado */
const COM_PREVIA = ['produto', 'aparencia'];

export const enderecoCardapio = () => PAINEL ? `${location.origin}/c/${G.conta?.slug}` : location.origin + '/?tema=' + S.shop.tema;
const donoDe = p => PAGS[p][2] || p;
const novos = () => S.orders.filter(o => !o.st).length;
const conta = n => n ? `<span class="conta" aria-label="${n} para começar">${n}</span>` : '';
const itemMenu = p => `<button data-a="ir" data-id="${p}" ${donoDe(U.pag) === p ? 'aria-current="page"' : ''} title="${PAGS[p][0]}">${ic(ICONE[p])}<span>${PAGS[p][0]}</span>${p === 'pedidos' ? conta(novos()) : ''}${p === 'aparencia' && U.visual ? '<i class="ponto" title="Alterações não publicadas"></i>' : ''}</button>`;
const letra = () => esc((S.shop.name || 'C').trim()[0].toUpperCase());
export const marcaCasa = () => imgOk(S.shop.logo) ? `<img class="avatar" src="${S.shop.logo}" alt="">` : `<span class="avatar" aria-hidden="true">${letra()}</span>`;

/* ---------- casca ---------- */
function lateral() {
  $('lateral').innerHTML = `<div class="casa">${marcaCasa()}<b>${esc(S.shop.name)}</b><button class="so-ic" data-a="recolhe" aria-label="${U.recolhido ? 'Abrir menu' : 'Recolher menu'}" aria-expanded="${!U.recolhido}">${ic('recolhe', 18)}</button></div>
<nav aria-label="Painel">${MENU.map(([n, l]) => `<div class="grupo"><small>${n}</small>${l.map(itemMenu).join('')}</div>`).join('')}</nav>
${PAINEL ? `<div class="quem"><span title="${esc(G.conta?.email)}">${esc(G.conta?.email)}</span><button class="so-ic" data-a="sair" aria-label="Sair da conta">${ic('sair', 18)}</button></div>` : ''}`;
}
function baixo() {
  const l = [['inicio', 'Início'], ['pedidos', 'Pedidos'], ['produtos', 'Produtos'], ['aparencia', 'Aparência'], ['mais', 'Mais', 'mais3']], at = donoDe(U.pag), noMais = !l.some(([p]) => p === at);
  $('baixo').innerHTML = l.map(([p, n, i]) => `<button data-a="ir" data-id="${p}" ${at === p || p === 'mais' && noMais ? 'aria-current="page"' : ''}>${ic(i || p, 22)}<span>${n}</span>${p === 'pedidos' ? conta(novos()) : ''}</button>`).join('');
}
function maisHTML() {
  const fora = ['categorias', 'mesas', 'impressao', 'ajustes', 'conta'].filter(p => p !== 'conta' || PAINEL);
  return `<div class="lista-menu">${fora.map(p => `<button data-a="ir" data-id="${p}">${ic(ICONE[p])}<span>${PAGS[p][0]}</span>${ic('segue', 18)}</button>`).join('')}<a href="${esc(enderecoCardapio())}" target="_blank" rel="noopener">${ic('externo')}<span>Abrir o cardápio público</span></a>${PAINEL ? `<button data-a="sair">${ic('sair')}<span>Sair da conta</span></button>` : ''}</div>`;
}
const cabeca = () => {
  const volta = PAGS[U.pag][2], titulo = U.pag === 'produto' ? U.ed?.d.id ? 'Editar produto' : 'Novo produto' : PAGS[U.pag][0];
  $('cab').innerHTML = `${volta ? `<button class="so-ic" data-a="ir" data-id="${volta}" aria-label="Voltar para ${PAGS[volta][0]}">${ic('volta')}</button>` : ''}<h1>${titulo}</h1><button id="estado" data-a="estado"></button>
<button class="sw aberto" role="switch" aria-checked="${S.shop.open}" data-a="open"><span>${S.shop.open ? 'Aberto' : 'Fechado'}</span></button>
${COM_PREVIA.includes(U.pag) ? `<button class="bt2 ver-previa" data-a="previa" aria-pressed="${previaAberta()}">${ic('celular', 18)}<span>Prévia</span></button>` : `<a class="bt2 publico" href="${esc(enderecoCardapio())}" target="_blank" rel="noopener">${ic('externo', 18)}<span>Ver cardápio</span></a>`}`;
  estado();
};
const larga = () => matchMedia('(min-width:1200px)').matches;
const previaAberta = () => COM_PREVIA.includes(U.pag) && (larga() ? U.pvLargo !== false : !!U.pv);

export function estado() {
  const e = $('estado');
  if (!e) return;
  const k = situacao(), [i, n] = ESTADOS[k];
  e.className = 'estado e-' + k;
  e.innerHTML = `${ic(i, 16)}<span>${n}</span>`;
  e.setAttribute('aria-label', n);
  e.title = k === 'erro' ? G.erro + ' Toque para tentar de novo.' : k === 'offline' ? 'O que você mudar fica guardado neste aparelho e é salvo quando a conexão voltar.' : k === 'conflito' ? 'Toque para comparar as versões.' : '';
  e.disabled = !['erro', 'conflito', 'offline'].includes(k);
}
aoMudarEstado(() => { estado(); if (U.pag === 'pedidos') pedidos.ligacao(); });

/* ---------- desenho ---------- */
export function pagina(so) {
  if (PAINEL && !G.conta) return;
  if (so && !so.includes(U.pag)) { lateral(); baixo(); return; }
  if (!PAGS[U.pag] || U.pag === 'produto' && !U.ed) U.pag = 'inicio';
  const B = $('obody'), y = B.scrollTop, ativo = document.activeElement, id = B.contains(ativo) && ativo.id, sel = id && ativo.selectionStart;
  B.className = 'corpo p-' + U.pag;
  B.innerHTML = PAGS[U.pag][1]();
  B.scrollTop = y;
  if (id && $(id)) { $(id).focus({ preventScroll: true }); try { if (sel != null) $(id).setSelectionRange(sel, sel); } catch { /* campos de número não têm seleção */ } }
  lateral(); baixo();
  document.body.classList.toggle('recolhido', !!U.recolhido);
  document.body.classList.toggle('na-guia', U.pag === 'guia');
}
export function painel() {
  if (PAINEL && !G.conta) return;
  pagina(); cabeca();
  const m = document.querySelector('main');
  m.dataset.previa = previaAberta() ? U.desk ? 'desk' : 'cel' : '';
  $('pv').innerHTML = `<div class="seg" role="group" aria-label="Tamanho da prévia"><button data-a="pvcel" aria-pressed="${!U.desk}">${ic('celular', 16)}Celular</button><button data-a="pvdesk" aria-pressed="${!!U.desk}">${ic('computador', 16)}Computador</button></div><button class="so-ic" data-a="previa" aria-label="Fechar prévia">${ic('x')}</button>`;
  encaixa();
}
/* a prévia de computador é o cardápio em 1280 px, reduzido para caber */
export function encaixa() {
  const f = document.querySelector('.phone'), m = document.querySelector('main');
  if (!m.dataset.previa) { f.style.zoom = ''; return; }
  f.style.zoom = m.dataset.previa === 'desk' ? ($('cli').clientWidth - 32) / 1280 : '';
}

/* ---------- janelas ---------- */
const NOMES = { name: 'nome', desc: 'descrição', price: 'preço', cat: 'categoria', art: 'foto de exemplo', img: 'foto', tags: 'etiquetas', star: 'destaque', on: 'disponibilidade', sizes: 'tamanhos', extras: 'adicionais', tr: 'tradução', line: 'frase curta', hours: 'horário', open: 'aberto ou fechado', mode: 'forma de pedir', fee: 'serviço de 10%', zap: 'WhatsApp', cor: 'cor', tema: 'tema', prazo: 'tempo de preparo', logo: 'logotipo', capa: 'capa', fuso: 'fuso horário', alvo: 'tempo esperado', pub: 'publicação', guia: 'primeiros passos' };
const valor = (campo, v) => {
  if (campo === '') return v ? 'Manter' : 'Excluir';
  if (v === true || v === false) return { on: ['Esgotado', 'À venda'], open: ['Fechado', 'Aberto'] }[campo]?.[+v] || (v ? 'Sim' : 'Não');
  if (campo === 'cat') return esc(S.cats.find(c => c.id === v)?.name || G.conflito.servidor.cats.find(c => c.id === v)?.name || 'Outra');
  if (campo === 'price') return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (campo === 'art') return art(v);
  if (['img', 'logo', 'capa'].includes(campo)) return imgOk(v) ? `<img src="${v}" alt="">` : 'Sem foto';
  if (campo === 'tr') return Object.values(v).map(o => esc(o.name)).join(' / ') || 'Sem tradução';
  if (campo === 'sizes' || campo === 'extras') return v.map(o => `${esc(o.n)} (${o.p.toFixed(2).replace('.', ',')})`).join(', ') || 'Nenhum';
  if (campo === 'mode') return { ver: 'Só consulta', zap: 'WhatsApp', mesa: 'Pedido na mesa' }[v];
  return esc(Array.isArray(v) ? v.join(', ') : v) || 'Vazio';
};
const conflitoHTML = () => {
  const c = G.conflito;
  if (!c) return '';
  return `<form class="in" id="fconflito"><h2>O cardápio também foi mudado em outro aparelho</h2><p class="mut">${resumoConflito()}. Escolha qual versão vale em cada um. O resto se junta sozinho, e nada se perde até você decidir.</p>
<div class="disputas">${c.lista.map((x, i) => `<fieldset><legend>${esc(x.nome || 'Estabelecimento')}${x.campo ? ', ' + (NOMES[x.campo] || x.campo) : ''}</legend>${[['meu', 'Neste aparelho'], ['deles', 'No outro aparelho']].map(([k, n]) => `<label><input type="radio" name="d${i}" data-chave="${esc(x.chave)}" value="${k}" ${c.escolhas[x.chave] === k ? 'checked' : ''}><span><small>${n}</small>${valor(x.campo, x[k])}</span></label>`).join('')}</fieldset>`).join('')}</div>
<p class="err" id="err" role="alert"></p><div class="acoes-f"><button type="button" class="bt2" data-a="close">Decidir depois</button><button class="bt1">Salvar escolhas</button></div></form>`;
};
const confirmaHTML = s => `<form class="in" id="fconfirma"><h2>${esc(s.t)}</h2><p>${esc(s.d)}</p><div class="acoes-f"><button type="button" class="bt2" data-a="close">Voltar</button><button class="${s.perigo ? 'bt-perigo' : 'bt1'}">${esc(s.b)}</button></div></form>`;
export const janela = () => {
  const s = U.os;
  return !s ? '' : { cat: produtos.categoriaHTML, cancela: pedidos.cancelaHTML, lote: produtos.loteHTML, conflito: conflitoHTML, confirma: confirmaHTML }[s.k](s);
};

/* desfazer mudanças no cardápio: guarda uma cópia antes */
export const foto = () => { const c = copia({ items: S.items, cats: S.cats, shop: S.shop }); return () => Object.assign(S, c); };

/* ---------- navegação ---------- */
export function vai(p) {
  if (!PAGS[p] || p === 'conta' && !PAINEL) return false;
  if (p === 'pedidos' || p === 'historico') pedidos.abre(p);
  if (U.pag === 'produto' && p !== 'produto') { U.ed = U.previa = null; if (U.cs?.id === 'previa') U.cs = null; }
  U.pag = p; U.v = 'dono'; U.pv = false; U.sel = [];
  $('obody').scrollTop = 0;
  const h = p === 'produto' ? 'produtos' : p;
  if (location.hash.slice(1) !== h) try { history.pushState(null, '', '#' + h); } catch { /* endereço continua o mesmo */ }
  return true;
}
/* sai do editor só depois de perguntar, quando há algo digitado */
const irPara = p => {
  if (U.pag === 'produto' && produtos.mexido()) { U.os = { k: 'confirma', t: 'Sair sem salvar?', d: 'O que você mudou neste produto ainda não foi salvo.', b: 'Sair sem salvar', perigo: 1, faz: () => vai(p) }; return; }
  vai(p);
};
U.recolhido = !!lido('cardapio-menu');
export const ACOES = {
  ir: irPara,
  recolhe() { U.recolhido = !U.recolhido; guardado('cardapio-menu', U.recolhido || null); },
  previa() { larga() ? U.pvLargo = !previaAberta() : U.pv = !U.pv; },
  pvcel: () => U.desk = false, pvdesk: () => U.desk = true,
  open() { const f = foto(); S.shop.open = !S.shop.open; toast(S.shop.open ? 'Estabelecimento aberto' : 'Estabelecimento fechado. O cardápio continua visível, sem pedidos.', f); },
  estado() { if (G.conflito) U.os = { k: 'conflito' }; else grava(); },
  ...inicio.ACOES, ...pedidos.ACOES, ...produtos.ACOES, ...aparencia.ACOES, ...ajustes.ACOES, ...guia.ACOES
};

/* ---------- formulários e campos ---------- */
export async function aoEnviar(f) {
  if (f.id === 'fconflito') {
    if (resolveConflito()) U.os = null; else { $('err').textContent = 'Escolha uma versão em cada campo.'; return; }
  } else if (f.id === 'fconfirma') { const { faz } = U.os; U.os = null; faz(); }
  else for (const p of [produtos, pedidos, aparencia, ajustes, guia]) if (await p.aoEnviar?.(f) === false) return;
  return true;
}
export function aoDigitar(el) { for (const p of [produtos, pedidos, aparencia, ajustes, guia]) p.aoDigitar?.(el); }
export function aoMudar(el) {
  if (el.dataset.chave) { G.conflito.escolhas[el.dataset.chave] = el.value; return; }
  for (const p of [produtos, pedidos, aparencia, ajustes, guia]) p.aoMudar?.(el);
}
export function colhe() { produtos.colhe(); pedidos.colhe(); guia.colhe(); }
export { agenda, abertos };
