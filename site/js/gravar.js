/* Gravação do painel: salva pouco depois de cada mudança, aguenta queda de conexão e resolve mudanças feitas em outro aparelho.
   O que ainda não foi salvo fica guardado no navegador até o banco confirmar. */
import { DEMO, falha, guardado, lido, plural, tela, toast } from './base.js';
import { S, U, limpa } from './dados.js';
import { juntar } from './juntar.js';
import { meu, meuRpc, sessao } from './rede.js';

export const G = { conta: null, salvo: '', rede: navigator.onLine !== false, gravando: false, erro: '', conflito: null };
let timer = 0, falhas = 0, sairDaConta = () => {};
export const aoPerderSessao = f => sairDaConta = f;

export const menuJson = () => JSON.stringify({ shop: S.shop, cats: S.cats, items: S.items });
const chave = () => 'cardapio-pendente-' + sessao.id;
export const pendente = () => !DEMO && !!G.conta && menuJson() !== G.salvo;

/* ---------- indicador ---------- */
export const ESTADOS = {
  salvo: ['certo', 'Tudo salvo'], salvando: ['nuvem', 'Salvando'], pendente: ['nuvem', 'Alterações pendentes'],
  offline: ['semrede', 'Sem conexão'], erro: ['alerta', 'Erro ao salvar'], conflito: ['alerta', 'Conflito de versão']
};
export const situacao = () => DEMO ? 'salvo' : G.conflito ? 'conflito' : !G.rede ? 'offline' : G.gravando ? 'salvando' : G.erro ? 'erro' : pendente() ? 'pendente' : 'salvo';
let mostra = () => {};
export const aoMudarEstado = f => mostra = f;
export function temRede(sim) { if (G.rede !== sim) { G.rede = sim; mostra(); if (sim && pendente()) agenda(0); } }

/* ---------- salvar ---------- */
export function agenda(ms = 900) {
  if (DEMO || !G.conta) return;
  if (!pendente()) { if (!G.gravando) guardado(chave(), null); return mostra(); }
  guardado(chave(), { v: G.conta.v, base: JSON.parse(G.salvo), meu: JSON.parse(menuJson()) });
  if (G.conflito) return mostra();
  clearTimeout(timer);
  timer = setTimeout(grava, ms);
  mostra();
}
export async function grava() {
  if (G.gravando || G.conflito || !pendente()) return;
  clearTimeout(timer);
  const m = menuJson();
  G.gravando = true; mostra();
  try {
    const v = await meuRpc('salva_menu', { p_v: G.conta.v, p_menu: JSON.parse(m) });
    if (v === null) await concilia();
    else { G.conta.v = v; G.salvo = m; }
    G.erro = ''; falhas = 0; G.rede = true;
  } catch (e) {
    G.gravando = false;
    if (e.st === 401) { G.conta = null; return sairDaConta(); }
    if (e.st === 0) G.rede = false; else G.erro = e.message;
    timer = setTimeout(grava, Math.min(60000, 5000 * 2 ** falhas++));
    return mostra();
  }
  G.gravando = false;
  agenda();
}

/* ---------- duas versões ---------- */
const lêCasa = async () => (await meu('GET', '/rest/v1/casas?select=slug,v,menu'))[0];
const aplica = (m, servidor, v) => { Object.assign(S, m); G.salvo = JSON.stringify(servidor); G.conta.v = v; };

/* base: de onde os dois partiram. Sem disputa, junta e segue; com disputa, espera a pessoa escolher. */
function encontra(base, local, servidor, v) {
  const r = juntar(base, local, servidor);
  if (r.conflitos.length) {
    G.conflito = { base, servidor, v, lista: r.conflitos, escolhas: {} };
    Object.assign(S, local);
    U.os = { k: 'conflito' };
  } else {
    aplica(r.menu, servidor, v);
    if (pendente()) toast('Juntamos suas alterações com as feitas em outro aparelho.');
  }
  tela.desenha();
}
async function concilia() {
  const c = await lêCasa();
  if (!c) throw falha('Entre de novo na sua conta.', 401);
  encontra(JSON.parse(G.salvo), JSON.parse(menuJson()), limpa(c.menu), c.v);
}
export function resolveConflito() {
  const { base, servidor, v, escolhas, lista } = G.conflito;
  if (lista.some(c => !escolhas[c.chave])) return false;
  const r = juntar(base, JSON.parse(menuJson()), servidor, escolhas);
  G.conflito = r.conflitos.length ? { ...G.conflito, lista: [...lista, ...r.conflitos] } : null;
  if (G.conflito) return false;
  aplica(r.menu, servidor, v);
  toast('Conflito resolvido.');
  agenda(0);
  return true;
}

/* ---------- abrir ---------- */
export async function abreCasa() {
  const c = await lêCasa();
  if (!c) { G.conta = null; return null; }
  G.conta = { slug: c.slug, v: c.v, email: sessao.email };
  const servidor = limpa(c.menu), p = lido(chave());
  /* casa recém-criada: começa pelo primeiro acesso, fora do ar até a publicação */
  const nova = c.v === 1 && !servidor.items.length && c.menu.shop?.pub === undefined;
  aplica(servidor, servidor, c.v);
  if (nova) Object.assign(S.shop, { guia: 1, pub: false });
  if (p?.base && p.meu) {
    if (p.v === c.v) { Object.assign(S, limpa(p.meu)); toast('Recuperamos alterações que não tinham sido salvas.'); }
    else encontra(p.base, limpa(p.meu), servidor, c.v);
  }
  agenda();
  return G.conta;
}
/* outro aparelho salvou e aqui não há nada pendente: pega a versão nova sem perguntar */
export async function revalida() {
  if (!G.conta || G.gravando || G.conflito || pendente() || document.hidden) return;
  try {
    const [c] = await meu('GET', '/rest/v1/casas?select=v');
    temRede(true);
    if (!c || !G.conta || c.v === G.conta.v || G.gravando || pendente()) return;
    const n = await lêCasa();
    if (G.gravando || pendente()) return;
    const m = limpa(n.menu);
    aplica(m, m, n.v);
    tela.desenha();
  } catch (e) { if (e.st === 0) temRede(false); }
}
export const resumoConflito = () => plural(G.conflito.lista.length, 'campo foi mudado', 'campos foram mudados') + ' nos dois aparelhos';

if (!DEMO) {
  addEventListener('online', () => { temRede(true); revalida(); });
  addEventListener('offline', () => temRede(false));
}
