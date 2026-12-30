/* Pedidos do painel: de onde vêm, atualização automática e aviso sonoro.
   Na demonstração tudo sai da memória do navegador, com o mesmo formato que o banco devolve. */
import { DEMO, PAINEL, guardado, lido, norm, tela, toast } from './base.js';
import { FLOW, S, U } from './dados.js';
import { G, aoPerderSessao, temRede } from './gravar.js';
import { meuRpc } from './rede.js';

export const P = { em: 0, sig: '', resumo: null, hist: { busca: '', st: '', lista: [], mais: false, lendo: false, erro: '' } };
let vistos = null, perdeuSessao = () => {};
export const seSessaoCair = f => { perdeuSessao = f; aoPerderSessao(f); };
const caiu = e => { if (e.st === 401) { G.conta = null; perdeuSessao(); } else if (e.st === 0) temRede(false); };

export const abertos = () => S.orders.filter(o => o.st < 3).sort((a, b) => a.criado < b.criado ? -1 : 1);
export const onde = o => /^\d+$/.test(o.mesa) ? 'Mesa ' + o.mesa : o.mesa;
/* minutos desde que o pedido chegou; atrasado só vale enquanto a cozinha ainda não terminou */
export const minutos = o => Math.max(0, Math.floor((Date.now() - new Date(o.criado)) / 6e4));
export const atrasado = o => o.st < 2 && minutos(o) >= S.shop.alvo;
export const tempo = m => m < 60 ? m + ' min' : m < 1440 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 1440)} d`;

/* ---------- atualização ---------- */
export async function atualiza() {
  if (!PAINEL || !G.conta) return;
  try {
    const r = await meuRpc('pedidos_abertos', { p_sig: P.sig });
    P.em = Date.now();
    temRede(true);
    if (!r.pedidos) return;
    P.sig = r.sig; S.orders = r.pedidos;
    if (vistos && r.pedidos.some(o => !vistos.has(o.id))) { apita(); toast('Pedido novo'); }
    vistos = new Set([...(vistos || []), ...r.pedidos.map(o => o.id)]);
    P.resumo = null;
    tela.pagina(['pedidos', 'inicio']);
  } catch (e) { caiu(e); }
}
/* A etapa só muda se o pedido ainda estiver como a tela mostra. Se outro aparelho mexeu antes, a tela se atualiza. */
export async function muda(o, st, motivo = '') {
  const de = o.st;
  if (DEMO) {
    const h = new Date().toISOString();
    Object.assign(o, { st, motivo, preparo: st >= 1 ? o.preparo || h : null, pronto: st >= 2 && st < 4 ? o.pronto || h : null, entregue: st === 3 ? h : null, cancelado: st === 4 ? h : null });
    P.resumo = null;
    return true;
  }
  o.st = st; tela.desenha();
  try {
    const r = await meuRpc('muda_pedido', { p_id: o.id, p_de: de, p_st: st, p_motivo: motivo });
    if (!r.ok) toast(`Outro aparelho já mudou este pedido para ${FLOW[r.st].toLowerCase()}.`);
    P.sig = ''; P.resumo = null;
    await atualiza();
    return r.ok;
  } catch (e) {
    o.st = de; tela.desenha();
    caiu(e);
    toast(e.st === 0 ? 'Sem conexão. A etapa não mudou.' : e.message);
    return false;
  }
}

/* ---------- histórico ---------- */
export async function historico(continua) {
  const h = P.hist, ult = continua ? h.lista.at(-1) : null, vez = h.vez = (h.vez || 0) + 1;
  h.lendo = true; h.erro = '';
  if (DEMO) {
    const b = norm(h.busca.trim().replace(/^#/, ''));
    const todos = S.orders.filter(o => o.st > 2 && (h.st === '' || o.st === +h.st) && (!b || String(o.n) === b || norm([onde(o), o.nome, ...o.linhas.map(l => l.name)].join(' ')).includes(b))).sort((x, y) => x.criado < y.criado ? 1 : -1);
    const ate = (ult ? h.lista.length : 0) + 20;
    Object.assign(h, { lista: todos.slice(0, ate), mais: todos.length > ate, lendo: false, pronto: true });
    return tela.pagina(['historico']);
  }
  try {
    const r = await meuRpc('historico_pedidos', { p_busca: h.busca, p_st: h.st === '' ? null : +h.st, p_antes: ult?.criado || null, p_id: ult?.id || null, p_limite: 20 });
    if (vez !== h.vez) return;
    Object.assign(h, { lista: ult ? [...h.lista, ...r.pedidos] : r.pedidos, mais: r.mais, lendo: false, pronto: true });
  } catch (e) { if (vez !== h.vez) return; Object.assign(h, { lendo: false, erro: e.message }); caiu(e); }
  tela.pagina(['historico']);
}

/* ---------- indicadores ---------- */
const diaLocal = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: S.shop.fuso });
function resumoDemo(dias) {
  const atras = n => diaLocal(Date.now() - n * 864e5), ini = atras(dias - 1), feitos = S.orders.filter(o => o.st === 3), nele = feitos.filter(o => diaLocal(o.entregue) >= ini), q = {};
  for (const o of nele) for (const l of o.linhas) q[l.name] = (q[l.name] || 0) + l.q;
  const soma = l => l.reduce((a, o) => a + o.total, 0);
  return {
    algum: true, andamento: abertos().length, cancelados: S.orders.filter(o => o.st === 4).length, entregues: nele.length, valor: soma(nele),
    dias: Array.from({ length: Math.max(7, dias) }, (_, i) => atras(Math.max(7, dias) - 1 - i)).map(d => { const l = feitos.filter(o => diaLocal(o.entregue) === d); return { d, valor: soma(l), n: l.length }; }),
    produtos: Object.entries(q).map(([nome, q]) => ({ nome, q })).sort((a, b) => b.q - a.q).slice(0, 5),
    recentes: [...S.orders].sort((a, b) => a.criado < b.criado ? 1 : -1).slice(0, 5)
  };
}
export async function resumo() {
  const dias = U.dias || 1;
  if (P.resumo?.dias === dias && (P.resumo.lendo || Date.now() - P.resumo.em < 6e4)) return;
  if (DEMO) { P.resumo = { dias, em: Date.now(), d: resumoDemo(dias) }; return; }
  const antes = P.resumo?.dias === dias ? P.resumo.d : null, este = P.resumo = { dias, em: Date.now(), d: antes || P.ultimo?.[dias], lendo: true };
  try { este.d = await meuRpc('resumo_pedidos', { p_dias: dias }); (P.ultimo ||= {})[dias] = este.d; } catch (e) { este.erro = e.message; caiu(e); }
  este.lendo = false;
  if (P.resumo === este) tela.pagina(['inicio']);
}

/* ---------- som ---------- */
let audio = null;
export const somLigado = () => !!lido('cardapio-som');
export const somPronto = () => audio?.state === 'running';
/* o navegador só libera som depois de um toque na tela */
export const preparaSom = () => { if (!somLigado()) return; audio ||= new AudioContext(); if (audio.state !== 'running') audio.resume().catch(() => {}); };
export function trocaSom() {
  const liga = !somLigado();
  guardado('cardapio-som', liga || null);
  if (liga) { preparaSom(); apita(); } else { audio?.close(); audio = null; }
}
function apita() {
  if (!audio || !somLigado()) return;
  for (const d of [0, .22, .44]) {
    const o = audio.createOscillator(), g = audio.createGain(), i = audio.currentTime + d;
    o.frequency.value = 880;
    g.gain.setValueAtTime(.3, i); g.gain.exponentialRampToValueAtTime(.001, i + .2);
    o.connect(g).connect(audio.destination);
    o.start(i); o.stop(i + .2);
  }
}
