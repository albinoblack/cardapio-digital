# Cardápio digital

Demonstração de cardápio digital para restaurantes, cafés e pousadas. O café "Pitangueira" é fictício.

## Como abrir

Abra `site/index.html` no navegador. Não precisa instalar nada.

- **Cliente** (`#cliente`): cardápio, busca e pedido.
- **Dono** (`#dono`): itens, categorias, pedidos e dados da loja.

## Publicação

Só a pasta `site/` vai para a internet. Não há etapa de build. A página pede aos buscadores que não a indexem.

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

Fotos do [Pexels](https://www.pexels.com/license/), só para demonstração. O número de cada foto está na lista `ART`, em `site/index.html`. A capa é a foto 19781596.

## O que falta para virar produto

1. Banco de dados e login do dono
2. Link e QR code por estabelecimento e por mesa
3. Envio real do pedido pelo WhatsApp
4. Tamanhos e adicionais
5. Versão para imprimir (Belo Horizonte exige cardápio impresso ou tablet além do QR code)
6. Pedido na mesa, com painel na cozinha
7. Aparência editável: cores, logotipo e capa
8. Fotos da casa e tradução
9. Cobrança
