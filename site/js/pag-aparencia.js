/* Aparência: tema, cor, logotipo e capa ficam num rascunho e são publicados juntos. */
import { $, PAINEL, esc, ic, tela, toast } from './base.js';
import { S, TEMAS, U, contraste, imgOk, loja, rgb } from './dados.js';
import { foto } from './painel.js';
import { preparaFoto } from './pag-produtos.js';

const CORES = { '#690d20': 'Vinho', '#c81e2c': 'Vermelho', '#a8480f': 'Terracota', '#8a5a00': 'Mostarda', '#256b3a': 'Verde', '#0b5a73': 'Petróleo', '#3f4fa8': 'Azul', '#7a2f7d': 'Roxo', '#2b2b2b': 'Grafite' };
const CAMPOS = ['tema', 'cor', 'logo', 'capa'];
/* muda o rascunho; quando ele volta a ser igual ao publicado, deixa de existir */
export function tenta(v) {
  const r = { ...(U.visual || Object.fromEntries(CAMPOS.map(k => [k, S.shop[k]]))), ...v };
  U.visual = CAMPOS.some(k => r[k] !== S.shop[k]) ? r : null;
  U.tema = '';
}
export const galeria = () => `<div class="galeria" role="group" aria-label="Temas">${Object.entries(TEMAS).map(([k, T]) => `<button data-a="tema" data-id="${k}" aria-pressed="${loja().tema === k}"><img src="/temas/${k}.jpg" alt="" width="360" height="450" loading="lazy"><span><b>${T[0]}</b><small>${T[1]}</small></span>${k === S.shop.tema && U.pag !== 'guia' ? `<em>${ic('certo', 14)}Publicado</em>` : ''}</button>`).join('')}</div>`;
export const envioImagem = (k, n, d) => { const v = loja()[k]; return `<div class="foto-p"><div class="pic im-${k}">${imgOk(v) ? `<img src="${v}" alt="">` : `<span class="nofoto">${ic('imagem')}</span>`}</div><div><b>${n}</b><p class="mut">${d}</p><label class="bt2 envia" for="up-${k}">${v ? 'Trocar' : 'Enviar'}</label><input id="up-${k}" class="vh" data-up="${k}" type="file" accept="image/*">${v ? `<button type="button" class="lnk" data-a="semfoto" data-id="${k}">Remover</button>` : ''}</div></div>`; };
export function cores() {
  const v = loja(), c0 = TEMAS[v.tema][3], fora = v.cor && !CORES[v.cor];
  return `<div class="cores"><button data-a="cor" data-id="" class="ct" aria-pressed="${!v.cor}" style="background:${c0};color:${contraste(rgb(c0), [255, 255, 255]) >= 4.5 ? '#fff' : '#140a0c'}">Cor do tema</button>${Object.entries(CORES).map(([c, n]) => `<button data-a="cor" data-id="${c}" aria-pressed="${v.cor === c}" aria-label="${n}" title="${n}" style="background:${c}"></button>`).join('')}<label class="${fora ? 'usa' : ''}">Outra<input id="s-cor" type="color" value="${esc(v.cor || c0)}"></label></div>`;
}
export function html() {
  const v = loja();
  return `<section><h2>Tema</h2><p class="mut">Toque para ver na prévia. O cliente só vê a mudança depois que você publicar.</p>${galeria()}</section>
<section><h2>Cor de destaque</h2><p class="mut">Usada em botões, preços e títulos. O texto se ajusta sozinho para continuar legível.</p>${cores()}</section>
<section class="g2"><div><h2>Logotipo</h2>${envioImagem('logo', 'Ao lado do nome', 'Quadrado, com pelo menos 320 pixels.')}</div><div><h2>Capa, opcional</h2>${envioImagem('capa', 'No topo do cardápio', 'Foto deitada do salão ou de um prato.')}</div></section>
${v.cor || v.capa ? '<p><button class="lnk" data-a="original">Voltar ao visual original do tema</button></p>' : ''}
<div class="pe-f publica${U.visual ? '' : ' parado'}"><span role="status">${U.visual ? '<b>Alterações não publicadas</b>' : `Publicado: ${TEMAS[S.shop.tema][0]}`}</span>${U.visual ? '<button class="bt2" data-a="visualsai">Cancelar</button><button class="bt1" data-a="visualsalva">Publicar alterações</button>' : ''}</div>`;
}
export const publica = () => { const r = foto(), v = U.visual; if (!v) return; Object.assign(S.shop, v); U.visual = null; return r; };
export const ACOES = {
  tema: id => tenta({ tema: id }), cor: id => tenta({ cor: id || '' }), semfoto: k => tenta({ [k]: '' }),
  original: () => tenta({ cor: '', capa: '' }),
  visualsai: () => U.visual = null,
  visualsalva() { const r = publica(); if (r) toast('Aparência publicada', r); }
};
export function aoDigitar(el) { if (el.id === 's-cor') { tenta({ cor: el.value }); tela.previa(); } }
export function aoMudar(el) {
  const k = el.dataset.up;
  if (el.id === 's-cor') tela.desenha();
  if (!k || !el.files[0]) return;
  toast('Enviando a imagem…');
  preparaFoto(el.files[0], k === 'logo' ? [320, 320] : PAINEL ? [1200, 600] : [800, 400], k === 'logo').then(v => { tenta({ [k]: v }); toast('Imagem pronta na prévia'); tela.desenha(); }).catch(e => toast(e.message));
}
