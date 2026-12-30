/* Junta duas versões do cardápio que partiram da mesma base, campo a campo.
   Só vira conflito o campo que os dois aparelhos mudaram para valores diferentes.
   escolhas: { 'items/i1/price': 'meu' | 'deles' }. Sem escolha, o resultado usa a versão deste aparelho e lista o conflito. */
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function juntar(base, meu, deles, escolhas = {}) {
  const conflitos = [];
  const decide = (chave, dados) => {
    const e = escolhas[chave];
    if (!e) conflitos.push({ chave, ...dados });
    return e === 'deles' ? dados.deles : dados.meu;
  };
  const campos = (b, m, d, chave, nome) => {
    const r = {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(d)])) {
      r[k] = igual(m[k], d[k]) || igual(d[k], b?.[k]) ? m[k] : igual(m[k], b?.[k]) ? d[k]
        : decide(`${chave}/${k}`, { nome, campo: k, meu: m[k], deles: d[k] });
    }
    return r;
  };
  const lista = tipo => {
    const [B, M, D] = [base, meu, deles].map(x => new Map(x[tipo].map(o => [o.id, o]))), pronto = new Map();
    for (const id of new Set([...M.keys(), ...D.keys()])) {
      const b = B.get(id), m = M.get(id), d = D.get(id), chave = `${tipo}/${id}`;
      let r;
      if (m && d) r = campos(b, m, d, chave, m.name);
      else if (!b) r = m || d;                                 // criado em um dos lados
      else if (igual(m || d, b)) r = null;                     // apagado de um lado, intocado do outro
      else r = decide(chave, { nome: b.name, campo: '', meu: m || null, deles: d || null });
      if (r) pronto.set(id, r);
    }
    const ordem = x => x[tipo].map(o => o.id).filter(id => B.has(id) && M.has(id) && D.has(id));
    const [um, outro] = igual(ordem(meu), ordem(base)) ? [D, M] : [M, D];
    return [...new Set([...um.keys(), ...outro.keys()])].filter(id => pronto.has(id)).map(id => pronto.get(id));
  };
  const shop = campos(base.shop, meu.shop, deles.shop, 'shop', ''), cats = lista('cats'), items = lista('items');
  /* um produto nunca fica sem categoria: se ela foi apagada no outro aparelho, volta */
  for (const i of items) if (!cats.some(c => c.id === i.cat)) {
    const c = [...meu.cats, ...deles.cats, ...base.cats].find(c => c.id === i.cat);
    if (c) cats.push(c);
  }
  return { menu: { shop, cats, items }, conflitos };
}
