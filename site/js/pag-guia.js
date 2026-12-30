/* Primeiro acesso: seis etapas. A etapa fica salva no cardápio, então dá para parar e continuar em outro aparelho. */
import { $, brl, esc, ic, plural, tela, toast } from './base.js';
import { S, U, pic } from './dados.js';
import { atendimento, blocoQR, dados } from './pag-ajustes.js';
import { cores, envioImagem, galeria, publica } from './pag-aparencia.js';
import { preparaFoto, valida } from './pag-produtos.js';
import { foto, vai } from './painel.js';

const ETAPAS = ['Dados', 'Identidade', 'Tema', 'Atendimento', 'Produtos', 'Publicação'];
const novoRapido = () => ({ id: '', cat: U.rapido?.cat || S.cats[0]?.id, name: '', desc: '', price: '', art: 'prato', img: '', tags: [], star: false, on: true, sizes: [], extras: [], tr: {} });

const TELAS = [
  () => `<h1>Como se chama o seu estabelecimento?</h1><p>Estes dados aparecem no topo do cardápio. Você pode mudar depois.</p>${dados()}`,
  () => `<h1>Logotipo e cor</h1><p>Se ainda não tem logotipo, pule: o nome aparece sozinho.</p>${envioImagem('logo', 'Logotipo', 'Quadrado, com pelo menos 320 pixels.')}<h2>Cor de destaque</h2>${cores()}`,
  () => `<h1>Escolha o visual do cardápio</h1><p>Todos usam os mesmos produtos. Dá para trocar quando quiser.</p>${galeria()}`,
  () => `<h1>Como o cliente vai pedir?</h1><p>Na dúvida, comece pela consulta e mude depois em Configurações.</p>${atendimento()}`,
  () => {
    const d = U.rapido ||= novoRapido();
    return `<h1>Cadastre os primeiros produtos</h1><p>Três ou quatro já mostram como fica. Tamanhos, adicionais e traduções ficam na página Produtos.</p>
<div class="rapido"><div class="pic">${pic(d)}</div><div><label>Nome<input id="r-name" maxlength="60" value="${esc(d.name)}"></label><div class="g2"><label>Preço em reais<input id="r-price" inputmode="decimal" placeholder="0,00" value="${esc(d.price)}"></label><label>Categoria<select id="r-cat">${S.cats.map(c => `<option value="${c.id}" ${c.id === d.cat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div><label>Descrição, opcional<input id="r-desc" maxlength="200" value="${esc(d.desc)}"></label><p class="err" id="err" role="alert"></p><label class="bt2 envia" for="r-file">${ic('imagem', 18)}${d.img ? 'Trocar foto' : 'Enviar foto'}</label><input id="r-file" class="vh" type="file" accept="image/*"> <button type="button" class="bt2" data-a="rapido">${ic('mais', 18)}Adicionar produto</button></div></div>
${S.items.length ? `<ul class="feitos">${S.items.map(i => `<li><div class="pic">${pic(i)}</div><b>${esc(i.name)}</b><span>${brl(i.price)}</span></li>`).join('')}</ul>` : ''}`;
  },
  () => `<h1>${S.items.length ? 'Tudo pronto para publicar' : 'Falta cadastrar um produto'}</h1><p>${S.items.length ? `Seu cardápio tem ${plural(S.items.length, 'produto', 'produtos')}. Depois de publicar, quem tiver o link ou ler o QR Code já consegue ver.` : 'Um cardápio vazio não ajuda o cliente. Volte uma etapa e cadastre pelo menos um.'}</p>${S.items.length ? blocoQR() : ''}`
];
export function html() {
  const n = S.shop.guia || 1;
  return `<form id="fguia" class="guia" novalidate><ol class="passos">${ETAPAS.map((e, i) => `<li class="${i + 1 < n ? 'feito' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><i>${i + 1 < n ? ic('certo', 14, 2.5) : i + 1}</i><span>${e}</span></li>`).join('')}</ol><div class="etapa">${TELAS[n - 1]()}</div><p class="err" id="gerr" role="alert"></p>
<div class="pe-f"><button type="button" class="lnk" data-a="guiadepois">Continuar depois</button>${n > 1 ? '<button type="button" class="bt2" data-a="guiavolta">Voltar</button>' : ''}<button class="bt1" ${n === 6 && !S.items.length ? 'disabled' : ''}>${n === 6 ? 'Publicar cardápio' : 'Continuar'}</button></div></form>`;
}
export function colhe() { if (U.rapido && $('r-name')) Object.assign(U.rapido, { name: $('r-name').value, price: $('r-price').value, desc: $('r-desc').value, cat: $('r-cat').value }); }

function adiciona() {
  const { item, erro, campo } = valida(U.rapido);
  if (erro) { U.erroGuia = [erro, campo?.replace('f-', 'r-')]; return false; }
  S.items.push(item); U.rapido = novoRapido(); U.foco = 'r-name';
  return true;
}
export const ACOES = {
  rapido: adiciona,
  guiavolta() { S.shop.guia = Math.max(1, S.shop.guia - 1); },
  guiadepois() { publica(); vai('inicio'); }
};
/* escreve o erro depois do redesenho, que apaga o texto anterior */
export function depois() { if (!U.erroGuia) return; const [e, c] = U.erroGuia; U.erroGuia = null; if ($('err')) $('err').textContent = e; $(c)?.focus(); }
export function aoEnviar(f) {
  if (f.id !== 'fguia') return;
  const n = S.shop.guia || 1;
  if (n === 1 && !S.shop.name.trim()) { $('gerr').textContent = 'Escreva o nome do estabelecimento.'; $('s-name').focus(); return false; }
  if (n === 4 && S.shop.mode === 'zap' && !S.shop.zap) { $('gerr').textContent = 'Preencha o número do WhatsApp ou escolha outra forma de pedir.'; $('s-zap').focus(); return false; }
  if (n === 5 && U.rapido.name.trim() && !adiciona()) return;
  publica();   // logotipo, cor e tema escolhidos na etapa valem a partir daqui; o cardápio só vai ao ar no fim
  if (n < 6) { S.shop.guia = n + 1; $('obody').scrollTop = 0; return; }
  const r = foto();
  Object.assign(S.shop, { guia: 0, pub: true }); U.rapido = null; vai('mesas');
  toast('Cardápio publicado', r);
}
export function aoMudar(el) {
  if (el.id !== 'r-file' || !el.files[0]) return;
  const d = U.rapido;
  $('err').textContent = 'Enviando a foto…';
  preparaFoto(el.files[0], [1000, 1000]).then(v => { colhe(); d.img = v; tela.desenha(); }).catch(e => { if ($('err')) $('err').textContent = e.message; });
}
