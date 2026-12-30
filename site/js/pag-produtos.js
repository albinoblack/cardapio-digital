/* Produtos e categorias: lista, edição rápida, ações em lote, ordem e cadastro completo. */
import { $, DEMO, PAINEL, brl, copia, dec, esc, ic, money, norm, plural, reduzFoto, tela, toast, uid } from './base.js';
import { ART, S, TAGS, U, art, base, doRascunho, pic } from './dados.js';
import { foto, vai } from './painel.js';
import { enviaFoto } from './rede.js';

U.oq = ''; U.fc = ''; U.fd = ''; U.sel = [];
const daCat = id => S.items.filter(i => i.cat === id);
const visivel = i => (!U.fc || i.cat === U.fc) && (!U.fd || (U.fd === 'venda') === i.on) && (!U.oq.trim() || norm(i.name).includes(norm(U.oq.trim())));
const filtrando = () => !!(U.oq.trim() || U.fd);

/* ---------- lista ---------- */
function linha(i, x, n) {
  const nome = esc(i.name), ord = filtrando() ? '' : `<button class="alca" data-arrasta="item" data-id="${i.id}" tabindex="-1" aria-hidden="true">${ic('alca', 18)}</button>`;
  const preco = i.sizes.length ? `<button class="preco-t" data-a="edit" data-id="${i.id}"><small>a partir de</small> ${brl(base(i))}</button>` : `<label class="preco-r"><span>R$</span><input id="pr-${i.id}" data-preco="${i.id}" inputmode="decimal" maxlength="9" value="${dec(i.price)}" aria-label="Preço de ${nome}"></label>`;
  const setas = filtrando() ? '' : `<button class="so-ic" data-a="up" data-id="${i.id}" ${x ? '' : 'disabled'} aria-label="Subir ${nome}">${ic('sobe', 18)}</button><button class="so-ic" data-a="dn" data-id="${i.id}" ${x < n - 1 ? '' : 'disabled'} aria-label="Descer ${nome}">${ic('desce', 18)}</button>`;
  return `<li class="prod${i.on ? '' : ' off'}" data-id="${i.id}">${ord}<input type="checkbox" data-sel="${i.id}" ${U.sel.includes(i.id) ? 'checked' : ''} aria-label="Selecionar ${nome}"><div class="pic">${pic(i)}</div><button class="nome-p" data-a="edit" data-id="${i.id}" aria-label="Editar ${nome}"><b>${nome}</b><small>${[i.sizes.length && plural(i.sizes.length, 'tamanho', 'tamanhos'), i.extras.length && plural(i.extras.length, 'adicional', 'adicionais'), i.star && 'em destaque'].filter(Boolean).join(', ') || esc(i.desc) || 'Sem descrição'}</small></button>${preco}<button class="sw disp" role="switch" aria-checked="${i.on}" data-a="on" data-id="${i.id}" aria-label="${nome} à venda"><span>${i.on ? 'À venda' : 'Esgotado'}</span></button><span class="mv">${setas}<button class="so-ic" data-a="dup" data-id="${i.id}" aria-label="Duplicar ${nome}" title="Duplicar">${ic('duplicar', 18)}</button></span></li>`;
}
export function html() {
  if (!S.items.length) return `<section class="vazio">${ic('produtos', 28)}<h2>Cadastre o primeiro produto</h2><p>Nome, preço e uma foto bastam para começar. O resto você completa depois.</p><button class="bt1" data-a="new">Novo produto</button></section>`;
  const grupos = S.cats.map(c => [c, daCat(c.id), S.items.filter(i => i.cat === c.id && visivel(i))]).filter(([c, , v]) => v.length || !filtrando() && (!U.fc || U.fc === c.id));
  const fora = S.items.filter(i => !i.on).length;
  const lista = grupos.map(([c, todos, v]) => `<section class="grupo-p"><header><h2>${esc(c.name)}</h2><span class="mut">${plural(todos.length, 'produto', 'produtos')}</span><button class="lnk" data-a="cat" data-id="${c.id}" aria-label="Editar categoria ${esc(c.name)}">Editar categoria</button></header>${v.length ? `<ul data-lista="item">${v.map((i, x) => linha(i, x, v.length)).join('')}</ul>` : '<p class="nada">Nenhum produto nesta categoria.</p>'}</section>`).join('');
  return `<div class="filtros"><label class="busca-p">${ic('lupa', 18)}<input id="oq" type="search" placeholder="Buscar produto" aria-label="Buscar produto" value="${esc(U.oq)}"></label><select id="fc" aria-label="Categoria"><option value="">Todas as categorias</option>${S.cats.map(c => `<option value="${c.id}" ${U.fc === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><div class="seg" role="group" aria-label="Disponibilidade">${[['', 'Todos'], ['venda', 'À venda'], ['fora', `Esgotados${fora ? ` (${fora})` : ''}`]].map(([k, n]) => `<button data-a="fd" data-id="${k}" aria-pressed="${U.fd === k}">${n}</button>`).join('')}</div><button class="bt1" data-a="new">${ic('mais', 18)}Novo produto</button></div>
${lista || `<section class="vazio"><h2>Nenhum produto encontrado</h2><p>Tente outro nome ou limpe os filtros.</p><button class="bt2" data-a="limpaf">Limpar filtros</button></section>`}
${U.sel.length ? `<div class="lote" role="region" aria-label="Ações em lote"><b>${plural(U.sel.length, 'selecionado', 'selecionados')}</b><button data-a="lote" data-id="on">Colocar à venda</button><button data-a="lote" data-id="off">Marcar esgotado</button><button data-a="lotecat">Mudar categoria</button><button data-a="lotedel">Excluir</button><button class="so-ic" data-a="lote0" aria-label="Limpar seleção">${ic('x', 18)}</button></div>` : ''}`;
}

/* ---------- categorias ---------- */
export function categoriasHTML() {
  return `<div class="topo-p"><p>A ordem daqui é a ordem do cardápio.</p><button class="bt1" data-a="cat">${ic('mais', 18)}Nova categoria</button></div>${S.cats.length ? `<ul class="cats-p" data-lista="cat">${S.cats.map((c, x) => `<li data-id="${c.id}"><button class="alca" data-arrasta="cat" data-id="${c.id}" tabindex="-1" aria-hidden="true">${ic('alca', 18)}</button><button class="nome-p" data-a="cat" data-id="${c.id}" aria-label="Editar categoria ${esc(c.name)}"><b>${esc(c.name)}</b><small>${plural(daCat(c.id).length, 'produto', 'produtos')}</small></button><span class="mv"><button class="so-ic" data-a="cup" data-id="${c.id}" ${x ? '' : 'disabled'} aria-label="Subir ${esc(c.name)}">${ic('sobe', 18)}</button><button class="so-ic" data-a="cdn" data-id="${c.id}" ${x < S.cats.length - 1 ? '' : 'disabled'} aria-label="Descer ${esc(c.name)}">${ic('desce', 18)}</button></span></li>`).join('')}</ul>` : '<p class="nada">Nenhuma categoria.</p>'}`;
}
export function categoriaHTML(s) {
  const c = S.cats.find(c => c.id === s.id), n = c ? daCat(c.id).length : 0;
  return `<form class="in" id="fcat"><h2>${c ? 'Editar categoria' : 'Nova categoria'}</h2><label>Nome<input id="cname" maxlength="30" value="${esc(s.name)}"></label><div class="g2"><label>Em inglês, opcional<input id="cen" maxlength="30" value="${esc(s.en)}"></label><label>Em espanhol, opcional<input id="ces" maxlength="30" value="${esc(s.es)}"></label></div>${c && n ? '<p class="mut">Para excluir, mova ou apague os produtos antes.</p>' : ''}<p class="err" id="err" role="alert"></p><div class="acoes-f">${c ? `<button type="button" class="lnk perigo" data-a="cdel" ${n ? 'disabled' : ''}>Excluir</button>` : ''}<button type="button" class="bt2" data-a="close">Cancelar</button><button class="bt1">Salvar categoria</button></div></form>`;
}
export const loteHTML = () => `<form class="in" id="flote"><h2>Mudar categoria</h2><label>Mover ${plural(U.sel.length, 'produto', 'produtos')} para<select id="lcat">${S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><div class="acoes-f"><button type="button" class="bt2" data-a="close">Cancelar</button><button class="bt1">Mover</button></div></form>`;

/* ---------- cadastro completo ---------- */
const paraEditar = i => {
  const ops = l => l.map(o => ({ n: o.n, p: dec(o.p) }));
  return i ? { ...copia(i), price: dec(i.price), sizes: ops(i.sizes), extras: ops(i.extras) }
    : { id: '', cat: U.fc || S.cats[0]?.id, name: '', desc: '', price: '', art: 'prato', img: '', tags: [], star: false, on: true, sizes: [], extras: [], tr: {} };
};
function edita(i) {
  const d = paraEditar(i);
  U.ed = { d, antes: JSON.stringify(d) };
  vai('produto');
  mostraPrevia();
}
export const mexido = () => { colhe(); return !!U.ed && JSON.stringify(U.ed.d) !== U.ed.antes; };
export function mostraPrevia() {
  U.previa = doRascunho(U.ed.d);
  U.cs = { k: 'item', id: 'previa', q: 1, obs: '', size: U.previa.sizes[0]?.n || '', ex: [] };
}
const opcoes = (d, k, n, h) => `<div class="ops"><div class="tit-s"><h3>${n}</h3><button type="button" class="lnk" data-a="opadd" data-id="${k}" ${d[k].length < 12 ? '' : 'disabled'}>Incluir</button></div>${d[k].length ? d[k].map((o, x) => `<div class="op"><input id="${k}-n-${x}" maxlength="40" placeholder="Nome" aria-label="Nome" value="${esc(o.n)}"><input id="${k}-p-${x}" inputmode="decimal" placeholder="0,00" aria-label="Preço em reais" value="${esc(o.p)}"><button type="button" class="so-ic" data-a="opdel" data-id="${k}" data-i="${x}" aria-label="Remover">${ic('x', 18)}</button></div>`).join('') : `<p class="mut">${h}</p>`}</div>`;
export function editorHTML() {
  const d = U.ed.d, usaArt = !d.img && ART[d.art]?.[1];
  return `<form id="fitem" class="editor" novalidate>
<section><h2>Produto</h2><div class="foto-p"><div class="pic">${pic(d)}</div><div><label class="bt2 envia" for="file">${ic('imagem', 18)}${d.img ? 'Trocar foto' : 'Enviar foto'}</label><input id="file" class="vh" type="file" accept="image/*">${d.img || usaArt ? '<button type="button" class="lnk" data-a="noimg">Remover</button>' : ''}<p class="mut">JPG ou PNG. Cortamos no centro, em formato quadrado.</p></div></div>
<label>Nome<input id="f-name" maxlength="60" value="${esc(d.name)}"></label><label>Descrição<textarea id="f-desc" maxlength="200" placeholder="Ingredientes principais e tamanho da porção">${esc(d.desc)}</textarea></label>
<div class="g2"><label>Preço em reais<input id="f-price" inputmode="decimal" placeholder="0,00" value="${esc(d.price)}" ${d.sizes.length ? 'disabled' : ''}>${d.sizes.length ? '<small class="mut">Vale o preço de cada tamanho.</small>' : ''}</label><label>Categoria<select id="f-cat">${S.cats.map(c => `<option value="${c.id}" ${c.id === d.cat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
<div class="marcas"><label><input type="checkbox" id="f-on" ${d.on ? 'checked' : ''}>À venda</label><label><input type="checkbox" id="f-star" ${d.star ? 'checked' : ''}>Destacar com foto grande</label></div></section>
<section><h2>Opções</h2>${opcoes(d, 'sizes', 'Tamanhos', 'O cliente escolhe um. Ex.: pequeno e grande.')}${opcoes(d, 'extras', 'Adicionais', 'O cliente soma quantos quiser. Ex.: borda recheada.')}</section>
<section><h2>Etiquetas</h2><div class="marcas">${TAGS.map((t, i) => `<label><input type="checkbox" id="t-${i}" ${d.tags.includes(t) ? 'checked' : ''}>${t}</label>`).join('')}</div></section>
<details ${d.tr.en?.name || d.tr.es?.name ? 'open' : ''}><summary>Tradução para inglês e espanhol</summary>${[['en', 'inglês'], ['es', 'espanhol']].map(([l, n]) => `<label>Nome em ${n}<input id="tn-${l}" maxlength="60" value="${esc(d.tr[l]?.name)}"></label><label>Descrição em ${n}<textarea id="td-${l}" maxlength="200">${esc(d.tr[l]?.desc)}</textarea></label>`).join('')}</details>
<details ${usaArt ? 'open' : ''}><summary>Usar uma foto de exemplo</summary><p class="mut">Servem enquanto você não tem a foto do seu prato.</p><div class="arts" role="group" aria-label="Fotos de exemplo">${Object.entries(ART).map(([k, a]) => `<button type="button" data-a="art" data-id="${k}" aria-pressed="${!d.img && d.art === k}" aria-label="${a[0]}">${art(k)}</button>`).join('')}</div></details>
<div class="pe-f"><p class="err" id="err" role="alert"></p>${d.id ? `<button type="button" class="lnk perigo" data-a="del">Excluir</button><button type="button" class="bt2" data-a="dup" data-id="${d.id}">Duplicar</button>` : ''}<button class="bt1">Salvar produto</button></div></form>`;
}
/* lê os campos da tela para o rascunho antes de qualquer redesenho */
export function colhe() {
  const d = U.ed?.d, v = id => $(id).value;
  if (d && $('f-name')) {
    const ops = k => d[k].map((o, x) => $(`${k}-n-${x}`) ? { n: v(`${k}-n-${x}`), p: v(`${k}-p-${x}`) } : o);
    Object.assign(d, { name: v('f-name'), desc: v('f-desc'), price: v('f-price'), cat: v('f-cat'), star: $('f-star').checked, on: $('f-on').checked, tags: TAGS.filter((_, i) => $('t-' + i).checked), sizes: ops('sizes'), extras: ops('extras') });
    for (const l of ['en', 'es']) { const o = { name: v('tn-' + l), desc: v('td-' + l) }; if (o.name || o.desc || d.tr[l]) d.tr[l] = o; }
  }
  if (U.os?.k === 'cat' && $('cname')) Object.assign(U.os, { name: v('cname'), en: v('cen'), es: v('ces') });
}
/* confere o rascunho e devolve o produto pronto, ou o erro com o campo a corrigir */
export function valida(d) {
  const ops = k => d[k].filter(o => o.n.trim() || o.p.trim()).map(o => ({ n: o.n.trim(), p: money(o.p.trim()) })), sizes = ops('sizes'), extras = ops('extras'), n = d.name.trim();
  if (!n) return { erro: 'Dê um nome para o produto.', campo: 'f-name' };
  if (!d.cat) return { erro: 'Crie uma categoria antes.', campo: 'f-cat' };
  if ([...sizes, ...extras].some(o => !o.n || !(o.p >= 0)) || sizes.some(o => !o.p)) return { erro: 'Confira nome e preço dos tamanhos e adicionais.' };
  if ([sizes, extras].some(l => new Set(l.map(o => o.n)).size < l.length)) return { erro: 'Há nomes repetidos nos tamanhos ou adicionais.' };
  const price = sizes.length ? Math.min(...sizes.map(o => o.p)) : money(d.price);
  if (!(price > 0)) return { erro: 'Informe um preço válido, como 18,50.', campo: 'f-price' };
  const tr = Object.fromEntries(Object.entries(d.tr).map(([l, o]) => [l, { name: o.name.trim(), desc: (o.desc || '').trim() }]).filter(([, o]) => o.name || o.desc));
  return { item: { ...d, name: n, desc: d.desc.trim(), price, sizes, extras, tr, id: d.id || uid() } };
}
const mostraErro = (e, campo) => { $('err').textContent = e; if (campo) $(campo)?.focus(); return false; };

export function aoEnviar(f) {
  if (f.id === 'fcat') {
    const s = U.os, n = s.name.trim(), c = S.cats.find(c => c.id === s.id), tr = {};
    if (!n) return mostraErro('Dê um nome para a categoria.', 'cname');
    if (!c && S.cats.length >= 40) return mostraErro('O limite é de 40 categorias.');
    for (const l of ['en', 'es']) if (s[l].trim()) tr[l] = { name: s[l].trim() };
    c ? Object.assign(c, { name: n, tr }) : S.cats.push({ id: uid(), name: n, tr });
    U.os = null; toast('Categoria salva');
  }
  if (f.id === 'flote') {
    const r = foto(), c = $('lcat').value;
    for (const i of S.items) if (U.sel.includes(i.id)) i.cat = c;
    toast(`${plural(U.sel.length, 'produto movido', 'produtos movidos')} para ${S.cats.find(x => x.id === c).name}`, r);
    U.sel = []; U.os = null;
  }
  if (f.id === 'fitem') {
    const { item, erro, campo } = valida(U.ed.d);
    if (erro) return mostraErro(erro, campo);
    const r = foto(), x = S.items.findIndex(i => i.id === item.id);
    if (x < 0 && S.items.length >= 400) return mostraErro('O limite é de 400 produtos.');
    /* só os campos mexidos aqui; o que outro aparelho mudou no produto enquanto isso continua valendo */
    const antes = JSON.parse(U.ed.antes), mudou = Object.keys(item).filter(k => k !== 'id' && JSON.stringify(U.ed.d[k]) !== JSON.stringify(antes[k]));
    if (mudou.includes('sizes')) mudou.push('price');
    x < 0 ? S.items.push(item) : Object.assign(S.items[x], Object.fromEntries(mudou.map(k => [k, item[k]])));
    if (DEMO && item.img && !tela.salva()) { r(); return mostraErro('A foto não coube na memória do navegador. Tente outra ou use uma foto de exemplo.'); }
    U.ed = null; vai('produtos'); toast(`${item.name} salvo`, r);
  }
}

/* ---------- campos ---------- */
export function aoDigitar(el) {
  if (el.id === 'oq') { U.oq = el.value; tela.pagina(['produtos']); }
  if (el.closest('#fitem')) { colhe(); mostraPrevia(); tela.previa(); }
}
export function aoMudar(el) {
  if (el.id === 'fc') { U.fc = el.value; tela.pagina(['produtos']); }
  if (el.dataset.sel) { U.sel = el.checked ? [...U.sel, el.dataset.sel] : U.sel.filter(x => x !== el.dataset.sel); tela.pagina(['produtos']); document.querySelector(`[data-sel="${el.dataset.sel}"]`)?.focus(); }
  if (el.dataset.preco) {
    const i = S.items.find(i => i.id === el.dataset.preco), p = money(el.value.trim()), antes = i.price;
    if (!(p > 0)) { el.value = dec(antes); toast('Informe um preço válido, como 18,50.'); return; }
    if (p === antes) { el.value = dec(p); return; }
    i.price = p; el.value = dec(p);
    toast(`${i.name}: ${brl(p)}`, () => { S.items.find(x => x.id === i.id).price = antes; });
    tela.salva();
  }
  if (el.id === 'file' && el.files[0]) {
    const ed = U.ed;
    $('err').textContent = 'Enviando a foto…';
    preparaFoto(el.files[0], PAINEL ? [1000, 1000] : [640, 640]).then(v => { if (U.ed !== ed) return; colhe(); ed.d.img = v; mostraPrevia(); tela.desenha(); })
      .catch(e => { if (U.ed === ed && $('err')) $('err').textContent = e.message; });
  }
}
/* na conta de verdade a foto vai para o armazenamento e o cardápio guarda só o endereço */
export async function preparaFoto(arquivo, tam, inteira) {
  const b = await reduzFoto(arquivo, tam, inteira);
  return PAINEL ? enviaFoto(b) : new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
}

/* ---------- ordem ---------- */
const troca = (a, x, y) => { [a[x], a[y]] = [a[y], a[x]]; };
const passo = (id, d) => { const i = S.items.find(i => i.id === id), l = daCat(i.cat), o = l[l.indexOf(i) + d]; if (o) troca(S.items, S.items.indexOf(i), S.items.indexOf(o)); };
const passoCat = (id, d) => { const x = S.cats.findIndex(c => c.id === id); if (S.cats[x + d]) troca(S.cats, x, x + d); };
/* arrastar com mouse, dedo ou caneta: a linha se move na tela e a ordem é gravada ao soltar */
document.addEventListener('pointerdown', e => {
  const alca = e.target.closest?.('[data-arrasta]');
  if (!alca || e.button) return;
  e.preventDefault();
  const li = alca.closest('li'), ul = li.parentNode, ordem = () => [...ul.children].map(x => x.dataset.id), antes = ordem().join();
  li.classList.add('arrasta');
  alca.setPointerCapture(e.pointerId);
  const move = ev => {
    const outro = [...ul.children].find(x => { const r = x.getBoundingClientRect(); return x !== li && ev.clientY > r.top && ev.clientY < r.bottom; });
    if (!outro) return;
    const r = outro.getBoundingClientRect(), depois = ev.clientY > r.top + r.height / 2;
    const alvo = depois ? outro.nextSibling : outro;
    if (alvo !== li && alvo !== li.nextSibling) { ul.insertBefore(li, alvo); alca.setPointerCapture(ev.pointerId); }
  };
  const solta = () => {
    alca.removeEventListener('pointermove', move); alca.removeEventListener('pointerup', solta); alca.removeEventListener('pointercancel', solta);
    li.classList.remove('arrasta');
    const ids = ordem();
    if (ids.join() === antes) return;
    const r = foto(), lista = ul.dataset.lista === 'cat' ? S.cats : S.items, casas = lista.map((o, x) => ids.includes(o.id) ? x : -1).filter(x => x >= 0), novos = ids.map(id => lista.find(o => o.id === id));
    casas.forEach((x, k) => lista[x] = novos[k]);
    toast('Ordem alterada', r);
    tela.desenha();
  };
  alca.addEventListener('pointermove', move); alca.addEventListener('pointerup', solta); alca.addEventListener('pointercancel', solta);
});

/* ---------- ações ---------- */
const abreCat = (id, extra) => { const c = S.cats.find(c => c.id === id); U.os = { k: 'cat', id, name: c?.name || '', en: c?.tr?.en?.name || '', es: c?.tr?.es?.name || '', ...extra }; };
export const ACOES = {
  new: () => S.cats.length ? edita() : (toast('Crie uma categoria antes.'), abreCat()),
  edit: id => edita(S.items.find(i => i.id === id)),
  on(id) { const i = S.items.find(i => i.id === id); i.on = !i.on; },
  up: id => passo(id, -1), dn: id => passo(id, 1),
  fd: v => U.fd = v || '', limpaf: () => { U.fd = U.fc = U.oq = ''; },
  dup(id) {
    const i = S.items.find(i => i.id === id), r = foto(), c = { ...copia(i), id: uid(), name: `${i.name.slice(0, 52)} (cópia)`, star: false };
    if (mexido()) return toast('Salve o produto antes de duplicar.');
    if (S.items.length >= 400) return toast('O limite é de 400 produtos.');
    S.items.splice(S.items.indexOf(i) + 1, 0, c);
    if (U.ed) edita(c);
    toast(`${i.name} duplicado`, () => { r(); if (U.ed?.d.id === c.id) { U.ed = null; vai('produtos'); } });
  },
  del() {
    const r = foto(), { id, name } = U.ed.d;
    S.items = S.items.filter(i => i.id !== id); U.ed = null; vai('produtos');
    toast(`${name || 'Produto'} excluído`, r);
  },
  lote(id) { const r = foto(), n = U.sel.length; for (const i of S.items) if (U.sel.includes(i.id)) i.on = id === 'on'; U.sel = []; toast(`${plural(n, 'produto', 'produtos')} ${id === 'on' ? 'à venda' : n === 1 ? 'esgotado' : 'esgotados'}`, r); },
  lotecat: () => U.os = { k: 'lote' }, lote0: () => U.sel = [],
  lotedel() {
    const n = U.sel.length;
    U.os = { k: 'confirma', t: `Excluir ${plural(n, 'produto', 'produtos')}?`, d: 'Eles saem do cardápio na hora. Pedidos já feitos não mudam.', b: 'Excluir', perigo: 1, faz() { const r = foto(); S.items = S.items.filter(i => !U.sel.includes(i.id)); U.sel = []; toast(plural(n, 'produto excluído', 'produtos excluídos'), r); } };
  },
  cat: abreCat, cup: id => passoCat(id, -1), cdn: id => passoCat(id, 1),
  cdel() { const r = foto(), { id } = U.os; S.cats = S.cats.filter(c => c.id !== id); U.os = null; toast('Categoria excluída', r); },
  opadd(k) { const d = U.ed.d; if (d[k].length < 12) { d[k].push({ n: '', p: '' }); U.foco = `${k}-n-${d[k].length - 1}`; } }, opdel: (k, i) => U.ed.d[k].splice(i, 1),
  art(k) { U.ed.d.art = k; U.ed.d.img = ''; mostraPrevia(); }, noimg() { U.ed.d.img = ''; U.ed.d.art = 'prato'; mostraPrevia(); }
};
