# Cardápio digital

Cardápio digital para restaurantes, cafés e pousadas. No ar em https://cardapio-digital.lucasalbinomoraes.workers.dev

| Endereço | O que é |
| --- | --- |
| `/` | Demonstração com um café fictício. Tudo fica no navegador de quem abriu. |
| `/?tema=01` até `/?tema=06` | A demonstração em tela cheia, como o cliente vê, em cada tema. |
| `/painel` | Conta do dono: itens, pedidos, loja, aparência, QR e impressão. |
| `/c/nome-da-casa` | Cardápio público da casa. `?mesa=7` já preenche a mesa. |
| `/imprimir` | Folha A4 do cardápio ou dos QR codes, aberta pelo painel. |

## Como funciona

- `site/` é tudo o que vai para a internet, sem etapa de build. As páginas usam o mesmo `app.js`. O painel usa `app.css` e o cardápio usa `temas.css`.
- O navegador fala direto com o Supabase (projeto `cardapio-digital`). A chave no `app.js` é pública. Quem protege os dados são as regras em `banco/001_inicial.sql`: cada dono só lê a própria casa, visitantes só usam as funções públicas e o preço do pedido vem sempre do cardápio salvo.
- O SQL fica em `banco/`, e não em `supabase/migrations/`, para que a ligação do GitHub com o Supabase não o aplique em outro projeto por engano. Ele já foi aplicado.
- Um push na `main` atualiza o site pela Cloudflare.

## Temas

Seis temas usam os mesmos dados e o mesmo fluxo de pedido: 01 Editorial (padrão), 02 Direto, 03 Urbano, 04 Contemporâneo, 05 Essencial e 06 Retrô.

- No painel, em Aparência, tocar em um tema mostra a prévia. Só "Salvar tema" muda o que o cliente vê.
- O tema fica em `menu.shop.tema`, no mesmo registro do cardápio, sem mudança no banco. Casa sem tema usa o 01.
- Por enquanto, o cliente também pode trocar o tema no topo do cardápio. Vale só no aparelho dele. Para retirar, mude `TROCA` para `false` no `app.js`.
- As cores, letras e bordas são variáveis no começo de cada bloco de `site/temas.css`. Nome e letras ficam em `TEMAS`, no `app.js`.
- O primeiro item destacado de cada categoria ganha a foto grande nos temas 01 e 04.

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
node testes/temas.js
PGDATABASE=banco_vazio node testes/real.js
```

`real.js` usa um Postgres local com o mesmo SQL e não toca no Supabase.

## Limites

- Os adicionais são sempre opcionais, sem número máximo por item. O tamanho é obrigatório quando existe.
- Uma conta por casa, sem acesso separado para funcionários.
- O pagamento é no caixa.
- O pedido por WhatsApp abre a conversa com a mensagem pronta, e o cliente toca em enviar.
- A cobrança das casas ainda não existe: depende de preço e de meio de pagamento.
- Belo Horizonte exige cardápio impresso ou tablet além do QR code.

## Fotos

Fotos do [Pexels](https://www.pexels.com/license/). O número de cada uma está na lista `ART`, em `site/app.js`.
