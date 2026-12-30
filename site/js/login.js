/* Entrar, criar conta, recuperar senha e cadastrar a casa. */
import { $, esc, ic } from './base.js';
import { abreCasa } from './gravar.js';
import { guarda, meu, meuRpc, sb, sessao } from './rede.js';

const senha = (rotulo, auto) => `<label for="l-senha">${rotulo}</label><div class="senha"><input id="l-senha" type="password" autocomplete="${auto}" required><button type="button" class="so-ic" data-a="olho" aria-label="Mostrar senha" aria-pressed="false">${ic('olho')}</button></div>`;
const CAMPOS = {
  email: '<label for="l-email">E-mail</label><input id="l-email" type="email" autocomplete="username" required>',
  senha: senha('Senha', 'current-password'), nova: senha('Senha nova, com 10 caracteres ou mais', 'new-password'),
  casa: '<label for="l-casa">Nome do estabelecimento</label><input id="l-casa" maxlength="40" required><label for="l-conv">Código de convite</label><input id="l-conv" autocomplete="off" required>'
};
/* título, explicação, campos, botão, texto enquanto espera, outros caminhos */
const TELAS = {
  entrar: ['Entrar no painel', 'Acompanhe pedidos e cuide do seu cardápio.', ['email', 'senha'], 'Entrar', 'Entrando…', [['esqueci', 'Esqueci a senha'], ['criar', 'Criar conta']]],
  criar: ['Criar conta', 'Você vai precisar do código de convite na próxima etapa.', ['email', 'nova'], 'Criar conta', 'Criando…', [['entrar', 'Já tenho conta']]],
  esqueci: ['Recuperar a senha', 'Enviamos um link para você criar outra.', ['email'], 'Enviar link', 'Enviando…', [['entrar', 'Voltar']]],
  nova: ['Criar senha nova', 'Ela passa a valer em todos os aparelhos.', ['nova'], 'Salvar senha', 'Salvando…', []],
  casa: ['Cadastrar o estabelecimento', 'O convite vale uma vez e é enviado por quem contratou com você.', ['casa'], 'Continuar', 'Criando…', [['sair', 'Sair']]]
};
let pronto = () => {};
export const aoEntrar = f => pronto = f;

export function mostraLogin(k, msg, bom) {
  const F = $('login');
  F.hidden = !k;
  document.querySelector('main').hidden = !!k;
  if (!k) { F.innerHTML = ''; return; }
  const [h, d, campos, b, , outros] = TELAS[k], email = $('l-email')?.value || sessao.email || '';
  F.innerHTML = `<div class="vitrine"><p class="marca-p">${marca}Cardápio Digital</p><div><h2>O cardápio da sua casa, do seu jeito.</h2><p>Seis visuais prontos, pedidos direto na cozinha e QR Code em cada mesa.</p></div><div class="telas" aria-hidden="true"><img src="/temas/03.jpg" alt=""><img src="/temas/01.jpg" alt=""><img src="/temas/04.jpg" alt=""></div></div>
<div class="entrada"><p class="marca-p">${marca}Cardápio Digital</p><form id="fconta" data-k="${k}"><h1>${h}</h1><p class="mut">${d}</p>${campos.map(x => CAMPOS[x]).join('')}<p class="${bom ? 'bom' : 'err'}" id="lerr" role="alert">${esc(msg)}</p><button class="bt1">${b}</button><div class="outros">${outros.map(([i, n]) => `<button type="button" class="lnk" data-a="${i === 'sair' ? 'sair' : 'tela'}" data-id="${i}">${n}</button>`).join('')}</div></form><p class="demo-l">Ainda não conhece? <a href="/">Ver a demonstração</a></p></div>`;
  if ($('l-email')) $('l-email').value = email;
}
const marca = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7" fill="#690d20"/><path d="M8 8.5h12M8 14h7M8 19.5h9.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="19.5" cy="14" r="1.6" fill="#fff"/></svg>';

export async function abre() {
  const c = await abreCasa();
  if (!c) return mostraLogin('casa');
  mostraLogin('');
  pronto();
}
export async function conclui(k) {
  const er = $('lerr'), b = document.querySelector('#fconta .bt1'), v = i => $('l-' + i)?.value || '', email = v('email').trim(), volta = 'redirect_to=' + encodeURIComponent(location.origin + '/painel');
  er.textContent = ''; er.className = 'err';
  if (TELAS[k][2].includes('nova') && v('senha').length < 10) { er.textContent = 'Use uma senha com 10 caracteres ou mais.'; $('l-senha').focus(); return; }
  b.disabled = true; b.textContent = TELAS[k][4];
  try {
    if (k === 'entrar') { guarda(await sb('POST', '/auth/v1/token?grant_type=password', { email, password: v('senha') })); await abre(); }
    if (k === 'criar') {
      const r = await sb('POST', '/auth/v1/signup?' + volta, { email, password: v('senha') });
      if (r?.access_token) { guarda(r); await abre(); } else mostraLogin('entrar', 'Enviamos um link para o seu e-mail. Abra o link para confirmar a conta.', true);
    }
    if (k === 'esqueci') { await sb('POST', '/auth/v1/recover?' + volta, { email }); mostraLogin('entrar', 'Se houver conta com esse e-mail, o link para trocar a senha chega em instantes.', true); }
    if (k === 'nova') { await meu('PUT', '/auth/v1/user', { password: v('senha') }); await abre(); }
    if (k === 'casa') { await meuRpc('cria_casa', { p_nome: v('casa'), p_convite: v('conv') }); await abre(); }
  } catch (e) { if ($('lerr')) $('lerr').textContent = e.message; }
  if (b.isConnected) { b.disabled = false; b.textContent = TELAS[k][3]; }
}
export const ACOES = {
  tela: k => mostraLogin(k),
  olho() { const i = $('l-senha'), b = document.querySelector('[data-a=olho]'), ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', ver); b.setAttribute('aria-label', ver ? 'Ocultar senha' : 'Mostrar senha'); b.innerHTML = ic(ver ? 'semolho' : 'olho'); }
};
