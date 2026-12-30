# Cardápio digital

Protótipo de cardápio digital para restaurantes, cafés e pousadas. O café "Pitangueira" é fictício.

## Como abrir

Abra `index.html` no navegador. Não precisa instalar nada.

- **Cliente** (`#cliente`): cardápio, busca e pedido.
- **Dono** (`#dono`): itens, categorias, pedidos e dados da loja.
- **O que falta** (`#falta`): lista para virar produto.

## Limites desta versão

- Os dados ficam só no navegador de quem abriu. Não há banco de dados nem login.
- O pedido por WhatsApp mostra a mensagem pronta, mas não envia nada.
- O painel do dono não tem senha. Não use com dados reais.

## Decisões

- Primeira versão: pedido por WhatsApp.
- Etapa seguinte: pedido na mesa, com painel na cozinha.

## Testes

```
npm i playwright
npx playwright install chromium
node testes/navegacao.js
```

## Fotos

Fotos do [Pexels](https://www.pexels.com/license/), só para demonstração. Os links de cada uma estão na página "O que falta".
