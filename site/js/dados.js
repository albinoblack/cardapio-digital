/* Formato do cardápio, temas, exemplos da demonstração e o estado compartilhado pelas telas. */
import { CLI, DEMO, PAINEL, copia, lido, money } from './base.js';
import { FOTOS } from './rede.js';

/* tema: nome, descrição, fundo e cor de ação (os mesmos de temas.css) e as letras do Google Fonts */
export const TEMAS = {
  '01':['Editorial','Marfim e vinho, letra de revista','#faf4ea','#690d20','Playfair+Display:ital,wght@0,600;0,700;1,500;1,600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400'],
  '02':['Direto','Lista compacta, branco e verde','#ffffff','#1a7a1e','Onest:wght@400;500;700;800'],
  '03':['Urbano','Grafite e laranja, em duas colunas','#161616','#ff6a00','Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,800'],
  '04':['Contemporâneo','Branco e coral, cantos suaves','#ffffff','#d63a2c','Figtree:wght@400;500;600;700'],
  '05':['Essencial','Preto e branco, muito espaço','#ffffff','#0a0a0a','Inter+Tight:wght@400;500;600;700'],
  '06':['Retrô','Creme e verde, fotos em arco','#fdf3dc','#0b4a26','Caprasimo&family=Pacifico&family=Onest:wght@400;500;600']};

export const TAGS = ['Vegetariano', 'Vegano', 'Sem glúten', 'Picante'];
/* A posição na lista é o número da etapa no banco. */
export const FLOW = ['Recebido', 'Em preparo', 'Pronto', 'Entregue', 'Cancelado'];
export const FUSOS = { 'America/Sao_Paulo': 'Brasília', 'America/Noronha': 'Fernando de Noronha', 'America/Manaus': 'Manaus e Cuiabá', 'America/Rio_Branco': 'Rio Branco' };

/* Fotos de exemplo: arquivo em fotos/, nome e página de origem no Pexels. */
export const ART = {
  prato: ['Sem foto'],
  coado: ['Café',7855564],
  cappuccino: ['Cappuccino',32845307],
  gelado: ['Café gelado',30714539],
  pao: ['Pão de queijo',34275502],
  tapioca: ['Tapioca',37050196],
  cuscuz: ['Cuscuz paulista',34314361],
  moqueca: ['Moqueca',32252190],
  galinhada: ['Galinhada',21822134],
  peixe: ['Peixe',6213713],
  pf: ['Prato feito',34284708],
  bolo: ['Bolo',1359321],
  pudim: ['Pudim',34474034],
  suco: ['Suco vermelho',20205945],
  limonada: ['Limonada',5668200],
  coco: ['Água de coco',1803516]
};
const semFoto = '<span class="nofoto">Sem foto</span>';
export const art = k => ART[k]?.[1] ? `<img src="/fotos/${k}.jpg" alt="" decoding="sync">` : semFoto;

/* Tudo que vem do banco passa por limpa() antes de ir para a tela: tipos, tamanhos e endereços de imagem. */
const txt = (v, n) => String(v ?? '').slice(0, n);
const lst = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const num = v => { const n = Math.round(+v * 100) / 100; return n >= 0 && n < 1e5 ? n : 0; };
const nomeId = v => /^[\w-]{1,40}$/.test(v || '');
export const imgOk = v => typeof v === 'string' && (/^data:image\/jpeg;base64,[\w+/=]+$/.test(v)
  || v.startsWith(FOTOS) && /^[\w-]+\/[\w-]+\.jpg$/.test(v.slice(FOTOS.length)));
const im = v => imgOk(v) ? v : '';
const trad = (v, comDesc) => {
  const o = {};
  for (const l of ['en', 'es']) {
    const name = txt(v?.[l]?.name, 60), desc = txt(v?.[l]?.desc, 200);
    if (name || desc) o[l] = comDesc ? { name, desc } : { name };
  }
  return o;
};
const opcoesDe = v => lst(v, 12).map(x => ({ n: txt(x?.n, 40), p: num(x?.p) })).filter(x => x.n);
const limpaLoja = s => ({
  name: txt(s.name, 40), line: txt(s.line, 60), hours: txt(s.hours, 60), open: !!s.open,
  mode: ['ver', 'mesa', 'zap'].includes(s.mode) ? s.mode : 'ver',
  fee: !!s.fee, zap: txt(s.zap, 30).replace(/\D/g, '').slice(0, 15),
  cor: /^#[0-9a-f]{6}$/i.test(s.cor || '') && (TEMAS[s.tema] || s.cor !== '#c81e2c') ? s.cor : '',
  tema: TEMAS[s.tema] ? s.tema : '01', prazo: txt(s.prazo, 20), logo: im(s.logo), capa: im(s.capa),
  fuso: FUSOS[s.fuso] ? s.fuso : 'America/Sao_Paulo',
  alvo: s.alvo >= 1 && s.alvo <= 180 ? Math.round(s.alvo) : 20,   // minutos esperados até o pedido ficar pronto
  pub: s.pub !== false,                                          // casas antigas não têm o campo e já estão no ar
  guia: s.guia >= 1 && s.guia <= 6 ? Math.round(s.guia) : 0      // etapa do primeiro acesso; 0 quando acabou
});
const limpaItem = i => ({
  id: i.id, cat: i.cat, name: txt(i.name, 60), desc: txt(i.desc, 200), price: num(i.price),
  art: /^[a-z]{1,20}$/.test(i.art || '') ? i.art : 'prato', img: im(i.img), tags: lst(i.tags, 4).map(x => txt(x, 20)),
  star: !!i.star, on: !!i.on, sizes: opcoesDe(i.sizes), extras: opcoesDe(i.extras), tr: trad(i.tr, true)
});
export function limpa(m) {
  const cats = lst(m?.cats, 40).filter(c => nomeId(c?.id)).map(c => ({ id: c.id, name: txt(c.name, 30), tr: trad(c.tr) }));
  const ids = new Set(cats.map(c => c.id));
  return { shop: limpaLoja(m?.shop || {}), cats, items: lst(m?.items, 400).filter(i => nomeId(i?.id) && ids.has(i.cat)).map(limpaItem) };
}

/* ---------- demonstração ---------- */
const TR_CATS = [['Coffee', 'Cafés'], ['Breakfast', 'Desayuno'], ['Mains', 'Platos'], ['Desserts', 'Postres'], ['Drinks', 'Bebidas']];
const TR = {
  a1: ['Filter coffee','House beans, freshly brewed in a cloth filter. 200 ml.','Café de filtro','Café de la casa, recién hecho en filtro de tela. 200 ml.'],
  a2: ['Cappuccino','Espresso, steamed milk and a touch of cinnamon.','Capuchino','Espresso, leche vaporizada y un toque de canela.'],
  a3: ['Iced coffee with orange','Double espresso, orange juice and plenty of ice.','Café helado con naranja','Espresso doble, zumo de naranja y mucho hielo.'],
  b1: ['Cheese bread','Six warm bites made with semi-cured cheese.','Pan de queso','Seis unidades calientes, con queso semicurado.'],
  b2: ['Tapioca with strawberry and coconut','Thin tapioca crepe, fresh strawberries and grated coconut.','Tapioca de fresa con coco','Crepe fina de tapioca, fresas frescas y coco rallado.'],
  b3: ['São Paulo-style couscous','Corn flour, tomato, boiled egg and herbs. Generous slice.','Cuscús paulista','Harina de maíz, tomate, huevo cocido y hierbas.'],
  d1: ['Fish moqueca','Coconut milk, dendê oil, peppers and coriander. With rice and farofa.','Moqueca de pescado','Leche de coco, aceite de dendê, pimientos y cilantro. Con arroz y farofa.'],
  d2: ['House chicken and rice','Fluffy rice, free-range chicken, tomato and herbs.','Arroz con pollo de la casa','Arroz suelto, pollo de corral, tomate y hierbas.'],
  d3: ['Grilled whole fish','Catch of the day with lemon and fresh herbs.','Pescado a la brasa','Pescado entero del día, con limón y hierbas frescas.'],
  d4: ['Brazilian lunch plate','Rice, beans with farofa and crispy pork. At lunchtime.','Plato del día','Arroz, frijoles con farofa y cerdo crujiente. Al mediodía.'],
  e1: ['Homemade cake','Thick, fluffy slice served warm.','Bizcocho casero','Porción gruesa y esponjosa, servida tibia.'],
  e2: ['Milk flan','Silky, with dark caramel sauce.','Flan de leche','Cremoso, con caramelo oscuro.'],
  f1: ['Red berry juice','Strawberry and seasonal fruit, blended to order.','Zumo de frutos rojos','Fresa y fruta de temporada, batidas al momento.'],
  f2: ['Mint lemonade','Freshly squeezed lime, mint and lots of ice. 400 ml.','Limonada con menta','Limón recién exprimido, menta y mucho hielo. 400 ml.'],
  f3: ['Coconut water','Served chilled, in the coconut.','Agua de coco','Servida fría, en el propio coco.']
};
const exemplo = () => {
  const I = (id, cat, name, price, art, desc, tags = [], star = false, on = true) => {
    const [en, enDesc, es, esDesc] = TR[id];
    return { id, cat, name, price, art, desc, tags, star, on, img: '', sizes: [], extras: [], tr: { en: { name: en, desc: enDesc }, es: { name: es, desc: esDesc } } };
  };
  const m = {
    shop: { ...limpaLoja({ tema: '01' }), name: 'Pitangueira', line: 'Café e cozinha brasileira', hours: 'Hoje, das 8h às 22h', open: true, mode: 'zap', fee: true, prazo: '20–30 min' },
    cats: ['Cafés', 'Café da manhã', 'Pratos', 'Doces', 'Bebidas'].map((name, i) => ({ id: 'c' + (i + 1), name, tr: { en: { name: TR_CATS[i][0] }, es: { name: TR_CATS[i][1] } } })),
    items: [
      I('a1','c1','Café coado',9,'coado','Grão da casa, passado na hora em filtro de pano. 200 ml.',['Vegano','Sem glúten']),
      I('a2','c1','Cappuccino',14.5,'cappuccino','Espresso, leite vaporizado e um toque de canela.',['Vegetariano'],true),
      I('a3','c1','Café gelado com laranja',17,'gelado','Espresso duplo, suco de laranja e bastante gelo.',['Vegano']),
      I('b1','c2','Pão de queijo',16,'pao','Seis unidades quentinhas, com queijo meia cura.',['Vegetariano','Sem glúten'],true),
      I('b2','c2','Tapioca de morango com coco',22,'tapioca','Goma fina, morangos frescos e coco ralado.',['Vegetariano','Sem glúten']),
      I('b3','c2','Cuscuz paulista',19.9,'cuscuz','Farinha de milho, tomate, ovo cozido e ervas. Fatia generosa.'),
      I('d1','c3','Moqueca de peixe',48,'moqueca','Leite de coco, dendê, pimentões e coentro. Vem com arroz e farofa.',['Picante'],true),
      I('d2','c3','Galinhada da casa',44,'galinhada','Arroz soltinho, frango caipira, tomate e cheiro-verde.',['Sem glúten']),
      I('d3','c3','Peixe na brasa',62,'peixe','Peixe inteiro do dia, com limão e ervas frescas.',['Sem glúten'],true),
      I('d4','c3','Prato feito',34.9,'pf','Arroz, feijão-tropeiro e carne de porco crocante. No almoço.'),
      I('e1','c4','Bolo caseiro',12,'bolo','Fatia grossa, massa fofinha, servida morna.',['Vegetariano']),
      I('e2','c4','Pudim de leite',15,'pudim','Sem furinhos, com calda de caramelo escuro.',['Vegetariano'],true),
      I('f1','c5','Suco de frutas vermelhas',14,'suco','Morango e frutas da estação, batidos na hora.',['Vegano'],false,false),
      I('f2','c5','Limonada com hortelã',13,'limonada','Limão espremido na hora, hortelã e muito gelo. 400 ml.',['Vegano']),
      I('f3','c5','Água de coco',12,'coco','Servida gelada, no próprio coco.',['Vegano'])
    ]
  };
  const ex = (id, v) => Object.assign(m.items.find(i => i.id === id), v);
  ex('a2', { sizes: [{ n: 'Pequeno', p: 11 }, { n: 'Grande', p: 14.5 }], extras: [{ n: 'Leite de aveia', p: 3 }, { n: 'Dose extra de café', p: 4 }] });
  ex('d3', { extras: [{ n: 'Porção de arroz', p: 9 }, { n: 'Farofa', p: 7 }] });
  return m;
};

export const totalDe = o => Math.round((o.taxa + o.linhas.reduce((a, l) => a + l.q * l.price, 0)) * 100) / 100;
/* Pedidos fictícios, só da demonstração: três abertos agora e uma semana de entregues. */
function pedidosExemplo(itens) {
  const agora = Date.now(), MIN = 6e4, DIA = 864e5, lista = [];
  const linha = (id, q, obs = '') => { const i = itens.find(x => x.id === id); return { q, name: i.name, size: i.sizes.at(-1)?.n || '', extras: [], obs, price: i.price }; };
  const poe = (n, mesa, nome, st, ms, linhas, taxa = 0) => {
    const h = x => new Date(ms + x * MIN).toISOString();
    const o = { id: 'demo-' + n, n, mesa, nome, st, taxa, linhas, criado: h(0), preparo: st > 0 ? h(3) : null, pronto: st > 1 ? h(16) : null, entregue: st === 3 ? h(20) : null, cancelado: null, motivo: '' };
    lista.push({ ...o, total: totalDe(o) });
  };
  const ids = ['a2', 'b1', 'd2', 'a1', 'd4', 'e1', 'b2', 'f2', 'd1', 'e2', 'a3', 'b3'], porDia = [5, 7, 6, 9, 11, 8, 4];
  let n = 1;
  porDia.forEach((qtd, d) => {
    for (let k = 0; k < qtd; k++) {
      const ms = d === 6 ? agora - (qtd - k) * 35 * MIN - 30 * MIN : agora - (6 - d) * DIA - k * 40 * MIN;
      poe(n, 'Mesa ' + (1 + n * 5 % 9), ['', 'Marina', 'João', '', 'Lúcia'][n % 5], 3, ms, [linha(ids[(n * 7) % 12], 1 + n % 2), linha(ids[(n * 5 + 3) % 12], 1)]);
      n++;
    }
  });
  poe(n++, 'Mesa 2', '', 2, agora - 24 * MIN, [linha('a2', 2), linha('e1', 1)]);
  poe(n++, 'Mesa 5', 'Rafael', 1, agora - 27 * MIN, [linha('d2', 1), linha('d3', 1, 'Sem coentro, por favor')]);
  poe(n++, 'Mesa 7', 'Bia', 0, agora - 2 * MIN, [linha('d2', 1), linha('b1', 1, 'Trazer primeiro')], 6);
  return lista;
}

/* ---------- estado ---------- */
const vazio = () => ({ shop: limpaLoja({ tema: '01' }), cats: [], items: [] });
const sacolaVazia = { cart: [], tip: true, who: '', where: '', mine: null, tent: null };
const hoje = () => new Date().toDateString();
export const novo = () => {
  if (!DEMO) return { ...vazio(), ...copia(sacolaVazia), orders: [] };
  const m = exemplo(), orders = pedidosExemplo(m.items);
  return { ...m, ...copia(sacolaVazia), orders, n: orders.length + 1, dia: hoje() };
};

export const SLUG = CLI ? location.pathname.split('/')[2] || '' : '';
export const KEY = DEMO ? 'cardapio-demo-4' : 'cardapio-' + SLUG;
const QS = new URLSearchParams(location.search);
export const CHEIA = DEMO && QS.has('tema');
/* o cliente da demonstração pode trocar o tema; no cardápio de uma casa, vale o que o dono salvou */
export const TROCA = DEMO;

export const S = novo();
if (DEMO) {
  const s = lido(KEY);
  if (s?.items && s.shop && s.cats) {
    Object.assign(S, s);
    if (s.dia !== hoje()) { S.orders = pedidosExemplo(exemplo().items); S.n = S.orders.length + 1; S.dia = hoje(); S.mine = null; }
  }
}
export const U = {
  tema: CHEIA && TEMAS[QS.get('tema')] ? QS.get('tema') : '',   // troca do visitante, na demonstração
  visual: null,                                                // rascunho de aparência, ainda não publicado
  v: PAINEL ? 'dono' : 'cliente', pag: 'inicio', cs: null, os: null
};
/* a loja como deve aparecer agora: o que está salvo, com o rascunho de aparência por cima */
export const loja = () => ({ ...S.shop, ...(U.tema ? { tema: U.tema } : {}), ...(U.visual || {}) });

/* ---------- contas do cardápio ---------- */
export const it = id => id === 'previa' ? U.previa : S.items.find(i => i.id === id);
export const base = i => i.sizes?.length ? Math.min(...i.sizes.map(x => x.p)) : i.price;
export const val = (i, l) => (i.sizes?.length ? i.sizes.find(x => x.n === l.size)?.p ?? NaN : i.price)
  + (l.ex || []).reduce((a, n) => a + (i.extras?.find(x => x.n === n)?.p ?? NaN), 0);
export const opts = l => [l.size, ...(l.ex || l.extras || []), l.obs].filter(Boolean).join(', ');
export const temFoto = i => imgOk(i.img) || !!ART[i.art]?.[1];
export const pic = i => imgOk(i.img) ? `<img src="${i.img}" alt="">` : art(i.art);

/* Item em edição no painel, com os campos ainda como texto, vira um item de verdade para a prévia. */
export const doRascunho = d => {
  const v = x => { const n = money(String(x)); return n >= 0 ? n : 0; };
  const sizes = d.sizes.filter(o => o.n.trim()).map(o => ({ n: o.n.trim(), p: v(o.p) }));
  return { ...d, id: 'previa', name: d.name.trim() || 'Nome do produto', price: sizes.length ? Math.min(...sizes.map(o => o.p)) : v(d.price), sizes, extras: d.extras.filter(o => o.n.trim()).map(o => ({ n: o.n.trim(), p: v(o.p) })) };
};

/* cor da casa: texto legível sobre ela e versões dela para fundo claro e escuro */
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const lum = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const ateLegivel = (cor, alvo, fundo) => {
  let k = cor;
  for (let i = 0; i < 20 && contraste(k, fundo) < 4.6; i++) k = k.map((v, j) => v + (alvo[j] - v) * .12);
  return `rgb(${k.map(Math.round)})`;
};
