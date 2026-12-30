# Cardápio digital

Cardápio digital para restaurantes, cafés e pousadas. No ar em https://cardapio-digital.lucasalbinomoraes.workers.dev

| Endereço | O que é |
| --- | --- |
| `/` | Demonstração com um café fictício. Tudo fica no navegador de quem abriu. |
| `/painel` | Conta do dono: itens, pedidos, loja, aparência, QR e impressão. |
| `/c/nome-da-casa` | Cardápio público da casa. `?mesa=7` já preenche a mesa. |
| `/imprimir` | Folha A4 do cardápio ou dos QR codes, aberta pelo painel. |

## Como funciona

- `site/` é tudo o que vai para a internet, sem etapa de build. As páginas usam o mesmo `app.js` e `app.css`.
- O navegador fala direto com o Supabase (projeto `cardapio-digital`). A chave no `app.js` é pública. Quem protege os dados são as regras em `banco/001_inicial.sql`: cada dono só lê a própria casa, visitantes só usam as funções públicas e o preço do pedido vem sempre do cardápio salvo.
- O SQL fica em `banco/`, e não em `supabase/migrations/`, para que a ligação do GitHub com o Supabase não o aplique em outro projeto por engano. Ele já foi aplicado.
- Um push na `main` atualiza o site pela Cloudflare.

## Cadastrar uma casa

1. No SQL Editor do projeto `cardapio-digital`, rode `select novo_convite();` e copie o código. Cada código vale uma vez.
2. Em `/painel`, crie a conta, confirme o e-mail e informe o nome da casa e o código.

## Configurar no Supabase

- Authentication, URL Configuration: Site URL `https://cardapio-digital.lucasalbinomoraes.workers.dev` e redirect `https://cardapio-digital.lucasalbinomoraes.workers.dev/painel`.
- Para atender casas de verdade, configure um SMTP próprio. O envio de e-mails padrão é só para testes.

## Testes

```
npm i playwright wrangler && npx playwright install chromium
npx wrangler dev --port 8787
node testes/demo.js
PGDATABASE=banco_vazio node testes/real.js
```

`real.js` usa um Postgres local com o mesmo SQL e não toca no Supabase.

## Limites

- Uma conta por casa, sem acesso separado para funcionários.
- O pagamento é no caixa.
- O pedido por WhatsApp abre a conversa com a mensagem pronta, e o cliente toca em enviar.
- A cobrança das casas ainda não existe: depende de preço e de meio de pagamento.
- Belo Horizonte exige cardápio impresso ou tablet além do QR code.

## Fotos

Fotos do [Pexels](https://www.pexels.com/license/). O número de cada uma está na lista `ART`, em `site/app.js`. A capa é a foto 19781596.
