/* Configurações, conta, mesas com QR Code e impressão. */
import { $, DEMO, PAINEL, copia, esc, guardado, ic, tela, toast } from './base.js';
import { FUSOS, S, U, novo } from './dados.js';
import { G, grava, pendente } from './gravar.js';
import { enderecoCardapio } from './painel.js';
import { P } from './pedidos.js';
import { guarda, meu, sb } from './rede.js';

/* ---------- atendimento, também usado no primeiro acesso ---------- */
const numeroZap = () => S.shop.zap.replace(/^55(?=\d{10,11}$)/, '');
export const atendimento = () => {
  const s = S.shop, op = (v, n, d) => `<label><input type="radio" name="mode" value="${v}" ${s.mode === v ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`;
  return `<fieldset class="opt"><legend>Como o cliente pede</legend>${op('ver', 'Só consulta', 'O cliente vê o cardápio e chama a equipe.')}${op('zap', 'Pelo WhatsApp', 'O pedido chega como mensagem pronta. Você confirma na conversa.')}${op('mesa', 'Na mesa, direto no painel', 'O pedido vai do celular do cliente para a página Pedidos.')}</fieldset>
<label ${s.mode === 'zap' ? '' : 'hidden'}>WhatsApp com DDD<input id="s-zap" type="tel" inputmode="tel" maxlength="20" placeholder="Ex.: 31 99999-0000" value="${esc(numeroZap())}"><small class="mut" id="zapmsg">${s.mode === 'zap' && !s.zap ? DEMO ? 'Preencha para testar a abertura do WhatsApp.' : 'Sem o número, o cliente não consegue pedir.' : ''}</small></label>`;
};
export const dados = () => { const s = S.shop, c = (k, n, max, ph = '') => `<label>${n}<input id="s-${k}" data-s="${k}" maxlength="${max}" placeholder="${ph}" value="${esc(s[k])}"></label>`; return `<div class="g2">${c('name', 'Nome', 40)}${c('line', 'Frase curta', 60, 'Ex.: café e cozinha brasileira')}${c('hours', 'Horário mostrado', 60, 'Ex.: das 8h às 22h')}${c('prazo', 'Tempo de preparo mostrado, opcional', 20, 'Ex.: 25–35 min')}</div>`; };

export function html() {
  const s = S.shop;
  return `<section><h2>Estabelecimento</h2>${dados()}</section>
<section><h2>Atendimento</h2>${atendimento()}<label class="liga"><input type="checkbox" data-liga="fee" ${s.fee ? 'checked' : ''}><span><b>Sugerir serviço de 10%</b><small>O cliente pode retirar antes de enviar.</small></span></label></section>
<section><h2>Cozinha</h2><div class="g2"><label>Tempo esperado, em minutos<input id="s-alvo" type="number" inputmode="numeric" min="1" max="180" value="${s.alvo}"><small class="mut">Depois disso, o pedido aparece como atrasado.</small></label><label>Fuso horário<select id="s-fuso">${Object.entries(FUSOS).map(([k, n]) => `<option value="${k}" ${s.fuso === k ? 'selected' : ''}>${n}</option>`).join('')}</select><small class="mut">Define quando começa o dia nos números.</small></label></div></section>
${DEMO ? '<section><h2>Demonstração</h2><p class="mut">Desfaz tudo o que você mudou neste navegador.</p><button class="bt2" data-a="reset">Restaurar o exemplo</button></section>' : s.pub && !s.guia ? '' : '<section><h2>Publicação</h2><p class="mut">Seu cardápio ainda não está no ar.</p><button class="bt1" data-a="publica">Publicar cardápio</button></section>'}`;
}
export const contaHTML = () => `<section><h2>Acesso</h2><p>${esc(G.conta?.email)}</p></section>
<section><h2>Trocar a senha</h2><form id="fsenha"><div class="g2"><label>Senha atual<input id="p-atual" type="password" autocomplete="current-password"></label><label>Senha nova, com 10 caracteres ou mais<input id="p-nova" type="password" autocomplete="new-password"></label></div><p class="err" id="perr" role="alert"></p><button class="bt1">Trocar senha</button></form></section>
<section><h2>Sair</h2><p class="mut">Encerra a conta só neste aparelho.</p><button class="bt2" data-a="sair">${ic('sair', 18)}Sair da conta</button></section>`;

/* ---------- QR e papel ---------- */
export function svgQR(x) {
  try { const q = qrcode(0, 'M'); q.addData(x); q.make(); return q.createSvgTag({ cellSize: 4, margin: 12, scalable: true, alt: 'QR Code do cardápio' }); } catch { return ''; }
}
const link = () => PAINEL ? enderecoCardapio() : location.origin + '/';
export const blocoQR = () => `<div class="qrb"><div id="qr">${svgQR(link())}</div><div><h2>Link do cardápio</h2><p class="link">${esc(link())}</p><button class="bt2" type="button" data-a="copia" data-id="${esc(link())}">${ic('copiar', 18)}Copiar link</button> <button class="bt2" type="button" data-a="baixaqr">Baixar QR Code</button></div></div>`;
export const mesasHTML = () => `<section>${blocoQR()}${DEMO ? '<p class="aviso-l">Na conta de cada estabelecimento, este código abre o cardápio dele. Aqui, abre esta demonstração.</p>' : ''}</section>
<section><h2>Um código por mesa</h2><p class="mut">Quem lê o código já entra com a mesa preenchida.</p><div class="linha-f"><label>Quantas mesas<input id="mesas" type="number" inputmode="numeric" min="1" max="100" value="${U.mesas || 10}"></label><button class="bt1" data-a="impqr">${ic('impressao', 18)}Abrir folha de códigos</button></div></section>`;
export const impressaoHTML = () => `<section><h2>Cardápio em papel</h2><p class="mut">Folha A4 com os produtos à venda, para casas e cidades que pedem cardápio impresso. Também dá para salvar em PDF.</p><button class="bt1" data-a="impmenu">${ic('impressao', 18)}Abrir para imprimir</button></section>
<section><h2>Códigos das mesas</h2><p class="mut">Folha com um QR Code por mesa, pronta para recortar.</p><button class="bt2" data-a="ir" data-id="mesas">Escolher as mesas</button></section>`;
/* a folha é montada em outra aba com os dados desta */
function imprime(q) {
  if (!guardado('cardapio-imprimir', { q, link: link(), shop: S.shop, cats: S.cats, items: S.items })) return toast('O navegador não deixou preparar a impressão.');
  if (!open('/imprimir', '_blank')) toast('Libere a abertura de abas para imprimir.');
}

export const ACOES = {
  copia(id) { navigator.clipboard.writeText(id).then(() => toast('Link copiado'), () => toast('Não conseguimos copiar. Selecione o link e copie.')); },
  baixaqr() { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([svgQR(link())], { type: 'image/svg+xml' })); a.href = u; a.download = 'qr-cardapio.svg'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); },
  impqr() { U.mesas = Math.min(100, Math.max(1, +$('mesas').value || 10)); imprime('qr=' + U.mesas); }, impmenu: () => imprime('menu=1'),
  reset() { const c = copia(S); Object.assign(S, novo()); P.resumo = null; U.visual = null; toast('Exemplo restaurado', () => { Object.assign(S, c); P.resumo = null; }); },
  async sair() {
    if (pendente()) await grava();
    G.conta = null;
    await meu('POST', '/auth/v1/logout?scope=local').catch(() => {});
    guarda(null);
    location.reload();
  }
};
export function aoDigitar(el) {
  if (el.dataset.s) { S.shop[el.dataset.s] = el.value; tela.salva(); tela.previa(); }
  if (el.id === 's-zap') {
    const d = el.value.replace(/\D/g, ''), ok = /^\d{10,11}$/.test(d);
    S.shop.zap = ok ? '55' + d : /^55\d{10,11}$/.test(d) ? d : '';
    $('zapmsg').textContent = S.shop.zap || !d ? '' : 'Digite DDD e número, com 10 ou 11 dígitos.';
    tela.salva();
  }
}
export function aoMudar(el) {
  if (el.name === 'mode') { S.shop.mode = el.value; U.cs = null; tela.desenha(); }
  if (el.dataset.liga) { S.shop[el.dataset.liga] = el.checked; tela.salva(); }
  if (el.id === 's-alvo') { S.shop.alvo = Math.min(180, Math.max(1, Math.round(+el.value) || 20)); el.value = S.shop.alvo; tela.salva(); }
  if (el.id === 's-fuso') { S.shop.fuso = el.value; P.resumo = null; tela.salva(); }
}
export async function aoEnviar(f) {
  if (f.id !== 'fsenha') return;
  const er = $('perr'), n = $('p-nova').value;
  if (n.length < 10) { er.textContent = 'Use uma senha nova com pelo menos 10 caracteres.'; return false; }
  try {
    guarda(await sb('POST', '/auth/v1/token?grant_type=password', { email: G.conta.email, password: $('p-atual').value }));
    await meu('PUT', '/auth/v1/user', { password: n });
    await meu('POST', '/auth/v1/logout?scope=others').catch(() => {});
    toast('Senha trocada. Os outros aparelhos saíram da conta.');
  } catch (e) { er.textContent = e.message; return false; }
}
