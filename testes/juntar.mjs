// Junção de duas versões do cardápio. Uso: node testes/juntar.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { juntar } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../site/js/juntar.js', import.meta.url), 'utf8')));
const base = () => ({ shop: { name: 'Casa', open: true }, cats: [{ id: 'c1', name: 'Pratos' }, { id: 'c2', name: 'Bebidas' }], items: ['a', 'b', 'c'].map((id, n) => ({ id, cat: 'c1', name: id, price: 10 + n, on: true })) });
const caso = (nome, f) => { f(); console.log('ok   ' + nome); };
const com = (...fs) => { const x = base(); for (const f of fs) f(x); return x; };

caso('campos diferentes do mesmo produto se somam', () => {
  const r = juntar(base(), com(x => x.items[0].price = 99), com(x => x.items[0].on = false));
  assert.equal(r.conflitos.length, 0); assert.equal(r.menu.items[0].price, 99); assert.equal(r.menu.items[0].on, false);
});
caso('mesmo campo com valores diferentes vira conflito', () => {
  const m = com(x => x.items[0].price = 20), d = com(x => x.items[0].price = 30), r = juntar(base(), m, d);
  assert.deepEqual(r.conflitos.map(c => [c.chave, c.meu, c.deles]), [['items/a/price', 20, 30]]);
  assert.equal(juntar(base(), m, d, { 'items/a/price': 'deles' }).menu.items[0].price, 30);
  assert.equal(juntar(base(), m, d, { 'items/a/price': 'meu' }).conflitos.length, 0);
});
caso('mesma mudança nos dois não é conflito', () => assert.equal(juntar(base(), com(x => x.items[0].price = 20), com(x => x.items[0].price = 20)).conflitos.length, 0));
caso('produtos criados nos dois lados ficam', () => {
  const n = id => x => x.items.push({ id, cat: 'c1', name: id, price: 1, on: true });
  assert.deepEqual(juntar(base(), com(n('m')), com(n('d'))).menu.items.map(i => i.id).sort(), ['a', 'b', 'c', 'd', 'm']);
});
caso('apagado de um lado e intocado do outro some', () => assert.deepEqual(juntar(base(), com(x => x.items.shift()), base()).menu.items.map(i => i.id), ['b', 'c']));
caso('apagado de um lado e mudado do outro pergunta', () => {
  const m = com(x => x.items.shift()), d = com(x => x.items[0].price = 50), r = juntar(base(), m, d);
  assert.equal(r.conflitos[0].chave, 'items/a');
  assert.equal(juntar(base(), m, d, { 'items/a': 'deles' }).menu.items.find(i => i.id === 'a').price, 50);
  assert.ok(!juntar(base(), m, d, { 'items/a': 'meu' }).menu.items.some(i => i.id === 'a'));
});
caso('ordem mudada de um lado é mantida', () => {
  const vira = x => x.items.reverse();
  assert.deepEqual(juntar(base(), com(vira), com(x => x.shop.name = 'Outra')).menu.items.map(i => i.id), ['c', 'b', 'a']);
  assert.deepEqual(juntar(base(), com(x => x.shop.name = 'Outra'), com(vira)).menu.items.map(i => i.id), ['c', 'b', 'a']);
});
caso('produto não fica sem categoria', () => {
  const r = juntar(base(), com(x => x.items[0].cat = 'c2'), com(x => x.cats.pop()));
  assert.ok(r.menu.items.every(i => r.menu.cats.some(c => c.id === i.cat)));
});
