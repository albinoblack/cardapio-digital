/* Um só começo para três páginas: demonstração (tudo no navegador), painel (dono) e cliente (cardápio público). */
import { $, CLI, DEMO, PAINEL, desfaz, esc, ic, lido, tela } from './js/base.js';
import * as cliente from './js/cliente.js';
import { CHEIA, KEY, S, U } from './js/dados.js';
import { LANGS, t, usaIdioma } from './js/idiomas.js';

/* o painel só é baixado por quem usa o painel */
const dono = CLI ? null : await import('./js/painel.js');
const G = CLI ? null : await import('./js/gravar.js');
const pedidos = CLI ? null : await import('./js/pedidos.js');
const paginas = CLI ? null : { produtos: await import('./js/pag-produtos.js'), pedidos: await import('./js/pag-pedidos.js'), guia: await import('./js/pag-guia.js') };
const login = PAINEL ? await import('./js/login.js') : null;

const ACOES = { ...cliente.ACOES, ...dono?.ACOES, ...login?.ACOES, close() { U.cs = U.os = null; }, undo: desfaz };
const salva = () => PAINEL ? (G.agenda(), true) : cliente.guardaSacola();
let retorno = null;   // botão que abriu a janela, para o foco voltar a ele

/* ---------- janelas ---------- */
function janelas() {
  const previa = U.cs?.id === 'previa';
  for (const [id, html, nome] of [['csheet', cliente.telaCliente(), cliente.nomeTela()], ['osheet', dono?.janela() || '', 'Edição']]) {
    const e = $(id);
    if (!e) continue;
    const dentro = e.firstChild?.firstChild, y = dentro?.scrollTop || 0, estava = !!dentro, ativo = e.contains(document.activeElement) && document.activeElement;
    const chave = ativo && (ativo.id ? '#' + ativo.id : ativo.dataset.a && seletor(ativo));
    const fecha = previa && id === 'csheet' ? '' : id === 'csheet' ? `<button class="volta" data-a="close" aria-label="${t('Voltar')}">${ic('volta', 28, 1.8)}</button>` : `<button class="x so-ic" data-a="close" aria-label="Fechar">${ic('x')}</button>`;
    e.innerHTML = html ? `<div class="sheet"><div role="dialog" aria-modal="true" aria-label="${nome}" class="d-${id === 'csheet' ? U.cs.k : 'dono'}" tabindex="-1">${fecha}${html}</div></div>` : '';
    for (const n of e.parentNode.children) if (n !== e && n.id !== 'toast') n.inert = !!html && !(previa && id === 'csheet');
    if (html) {
      const d = e.firstChild.firstChild;
      d.scrollTop = estava ? y : 0;
      if (previa && id === 'csheet') continue;
      if (!estava) d.focus({ preventScroll: true });
      else if (ativo) (chave && e.querySelector(chave) || d).focus({ preventScroll: true });
    } else if (estava && retorno) {
      [...document.querySelectorAll(retorno)].find(x => x.offsetParent)?.focus({ preventScroll: true });
      retorno = null;
    }
  }
}
const seletor = e => `[data-a="${e.dataset.a}"]${e.dataset.id ? `[data-id="${CSS.escape(e.dataset.id)}"]` : ''}${e.dataset.i ? `[data-i="${e.dataset.i}"]` : ''}`;

/* ---------- desenho geral ---------- */
function visao() {
  if (CLI) return;
  document.querySelector('main').dataset.v = U.v;
  document.querySelectorAll('nav [data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === U.v));
}
function cardapio() {
  const y = $('scr').scrollTop;
  cliente.head(); cliente.list(); cliente.cart();
  $('scr').scrollTop = y;
}
function desenha() {
  if (PAINEL && !G.G.conta) return;
  salva();
  const a = document.activeElement, area = a?.dataset?.a && !a.closest('#osheet,#csheet') && a.closest('#own,#lado,#scr'), chave = area && `#${area.id} ${seletor(a)}`;
  if (U.ed) paginas.produtos.mostraPrevia();
  cardapio();
  dono?.painel();
  janelas(); visao(); cliente.spy(); historico();
  if (chave && document.activeElement === document.body) document.querySelector(chave)?.focus({ preventScroll: true });
  paginas?.guia.depois();
  if (U.foco) { $(U.foco)?.focus(); U.foco = ''; }
}
tela.desenha = desenha;
tela.pagina = so => { if (!document.querySelector('main').hidden) dono.pagina(so); };
tela.previa = () => { cardapio(); if (U.previa) janelas(); };
tela.salva = salva;

/* o botão Voltar do celular fecha a tela aberta, sem sair do cardápio */
let empilhou = false, voltando = false;
function historico() {
  if (PAINEL) return;
  const aberta = !!U.cs && U.cs.id !== 'previa';
  if (aberta && !empilhou && !voltando) { history.pushState({ tela: 1 }, ''); empilhou = true; }
  else if (!aberta && empilhou) { empilhou = false; voltando = true; history.back(); }
}
function colhe() { cliente.colhe(); dono?.colhe(); }
addEventListener('popstate', () => {
  if (voltando) { voltando = false; historico(); return; }
  if (empilhou) { colhe(); empilhou = false; U.cs = null; desenha(); }
});

/* ---------- eventos ---------- */
document.addEventListener('click', async e => {
  pedidos?.preparaSom();
  const g = e.target.closest('[data-go]');
  if (g) { U.v = g.dataset.go; U.cs = null; desenha(); try { history.replaceState(null, '', '#' + (U.v === 'dono' ? U.pag : 'cliente')); } catch { /* endereço continua o mesmo */ } return; }
  if (e.target.classList.contains('sheet') && e.target.closest('#csheet') && U.cs?.id !== 'previa') { U.cs = null; return desenha(); }
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const { a, id, i } = b.dataset;
  if (a === 'jump') return cliente.pula(id);
  colhe();
  if (!U.cs && !U.os) retorno = seletor(b);
  if (a === 'close') b.closest('#osheet') ? U.os = null : U.cs = null;
  else {
    const r = ACOES[a]?.(id, i);
    if (a === 'tela' || a === 'olho') return;
    desenha();
    if (r?.then) { await r; desenha(); }
    return;
  }
  desenha();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && (U.os || U.cs && U.cs.id !== 'previa')) { U.os ? U.os = null : U.cs = null; desenha(); }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'fconta') return login.conclui(e.target.dataset.k);
  colhe();
  if (await dono?.aoEnviar(e.target)) desenha();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'q') {
    cliente.list();
    const s = $('scr'), y = $('track').offsetTop + $('track').offsetHeight;
    if (s.scrollTop > y) s.scrollTop = y;
  } else dono?.aoDigitar(el);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'lang') { usaIdioma(el.value); U.foco = 'lang'; desenha(); return; }
  cliente.aoMudar(el);
  dono?.aoMudar(el);
});
$('scr').addEventListener('scroll', cliente.spy, { passive: true });
/* foto que não carrega sai do lugar, para a linha não ficar com um buraco */
document.addEventListener('error', e => {
  const c = e.target.closest?.('.it,.det');
  if (e.target.tagName === 'IMG' && c) { c.classList.add('semfoto'); c.querySelector('.pic,.big')?.remove(); }
}, true);
addEventListener('resize', () => dono?.encaixa());

/* ---------- começo ---------- */
/* endereço com # abre direto a página do painel */
const rota = () => {
  const h = location.hash.slice(1);
  if (CLI || CHEIA) return;
  if (h === 'cliente' && DEMO) U.v = 'cliente';
  else if (h === 'dono') { U.v = 'dono'; dono.vai('inicio'); }
  else if (h) dono.vai(h);
};
addEventListener('hashchange', () => { rota(); desenha(); });

if (DEMO) {
  if (CHEIA) document.body.classList.add('cheia');
  rota(); desenha();
}
if (!CLI) setInterval(() => paginas.pedidos.batida(), 10000);

if (PAINEL) {
  const { AUTH, guarda, meu, quemSou, sessao } = await import('./js/rede.js');
  const h = new URLSearchParams(location.hash.slice(1));
  let tipo = '', msg = '';
  if (h.get('access_token')) { guarda({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') }); tipo = h.get('type'); }
  else if (h.get('error_code')) msg = AUTH[h.get('error_code')] || 'O link não funcionou. Peça outro.';
  if (tipo || msg) history.replaceState(null, '', location.pathname);

  login.aoEntrar(() => { S.orders = []; pedidos.P.sig = ''; dono.vai(S.shop.guia ? 'guia' : 'inicio'); if (!S.shop.guia) rotaInicial(); desenha(); pedidos.atualiza(); });
  const rotaInicial = () => { if (inicial) { const p = inicial; inicial = ''; dono.vai(p); } };
  let inicial = tipo || msg ? '' : location.hash.slice(1);
  pedidos.seSessaoCair(() => login.mostraLogin('entrar', 'Sua sessão terminou. Entre de novo; o que faltava salvar está guardado neste aparelho.'));
  addEventListener('beforeunload', e => { if (G.pendente() || U.visual || paginas.produtos.mexido()) e.preventDefault(); });
  try {
    if (!sessao.at) login.mostraLogin('entrar', msg);
    else {
      if (tipo || !sessao.email) quemSou(await meu('GET', '/auth/v1/user'));
      if (tipo === 'recovery') login.mostraLogin('nova'); else await login.abre();
    }
  } catch (e) { login.mostraLogin('entrar', e.st === 401 ? msg : e.message); }
  setInterval(() => { if (G.G.conta && (!document.hidden || S.shop.mode === 'mesa')) pedidos.atualiza(); }, 8000);
  setInterval(G.revalida, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { pedidos.atualiza(); G.revalida(); } });
}

if (CLI) {
  const s = lido(KEY);
  if (s) for (const k of ['cart', 'who', 'where', 'mine', 'tip', 'tent']) if (k in s) S[k] = s[k];
  if (cliente.mesaUrl) S.where = /^\d+$/.test(cliente.mesaUrl) ? 'Mesa ' + cliente.mesaUrl : cliente.mesaUrl;
  const nl = (s?.L || navigator.language || 'pt').slice(0, 2);
  const erro = (titulo, texto) => { $('scr').innerHTML = `<div class="cat"><h1 style="font-size:28px;margin-top:40px">${titulo}</h1><p style="margin-top:10px">${esc(texto)}</p></div>`; };
  try {
    await cliente.menuPublico();
    if (LANGS[nl] && S.items.some(i => i.tr.en || i.tr.es)) usaIdioma(nl);
    desenha();
    cliente.retomaTentativa(); cliente.segue();
    setInterval(cliente.segue, 10000);
  } catch (e) {
    if (e.st === 404) erro('Cardápio não encontrado', 'Confira o endereço ou leia o QR Code de novo.');
    else if (e.st === 423) erro('Cardápio em preparação', 'Este cardápio ainda não foi publicado. Volte em breve.');
    else erro('Não conseguimos abrir o cardápio', e.message);
  }
}
