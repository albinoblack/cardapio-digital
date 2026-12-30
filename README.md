# Cardápio digital

Cardápio digital para restaurantes, cafés e pousadas. No ar em https://cardapio-digital.lucasalbinomoraes.workers.dev

| Endereço | O que é |
| --- | --- |
| `/` | Demonstração com um café fictício. Tudo fica no navegador de quem abriu. |
| `/?tema=01` até `/?tema=06` | A demonstração em tela cheia, como o cliente vê, em cada tema. |
| `/painel` | Conta do dono: visão geral, pedidos, produtos, aparência, QR e impressão. |
| `/c/nome-da-casa` | Cardápio público da casa. `?mesa=7` já preenche a mesa. |
| `/imprimir` | Folha A4 do cardápio ou dos QR codes, aberta pelo painel. |

O que ainda não existe, com prioridade, está em [ROADMAP.md](ROADMAP.md).

## Como funciona

- `site/` é tudo o que vai para a internet, sem etapa de build. É JavaScript nativo, em módulos.
- O navegador fala direto com o Supabase (projeto `cardapio-digital`). A chave em `site/js/rede.js` é pública. Quem protege os dados são as regras em `banco/`: cada dono só lê a própria casa, visitantes só usam as funções públicas e o preço do pedido vem sempre do cardápio salvo.
- Um push na `main` atualiza o site pela Cloudflare.

| Arquivo em `site/` | O que faz |
| --- | --- |
| `app.js` | Liga tudo: abertura, eventos e desenho da tela. |
| `js/base.js`, `js/rede.js`, `js/dados.js`, `js/idiomas.js` | Utilidades e ícones, conversa com o Supabase, dados e temas, textos em outros idiomas. |
| `js/cliente.js` | Cardápio público, sacola e envio do pedido. |
| `js/gravar.js`, `js/juntar.js` | Gravação do cardápio, trabalho sem internet e junção de mudanças feitas em dois aparelhos. |
| `js/pedidos.js` | Consulta de pedidos, som, histórico e resumo. |
| `js/painel.js`, `js/pag-*.js`, `js/login.js` | Estrutura do painel, uma página por arquivo, e a entrada. |
| `app.css`, `painel.css`, `temas.css` | Base comum, painel e os seis temas do cardápio. |

### Pedidos

- Cada pedido leva uma chave única. Se a resposta se perder e o navegador enviar de novo, o banco devolve o pedido que já existe.
- Se um preço mudou enquanto o cliente escolhia, nada é gravado: ele vê o valor novo e confirma.
- As etapas são recebido, em preparo, pronto, entregue e cancelado. O banco só aceita a mudança se a etapa ainda for a que a tela mostrava.
- O painel consulta a cada 8 segundos, e a resposta vem vazia quando nada mudou. Pedidos abertos aparecem todos, sem limite. O histórico vem em páginas.
- "Valor entregue" é a soma dos pedidos marcados como entregues. Não indica pagamento recebido.

### Gravação do cardápio

A mudança fica guardada no aparelho até o banco confirmar. Se outro aparelho gravou antes, as mudanças em campos diferentes são somadas, e o mesmo campo com dois valores pede uma escolha.

## Banco

O SQL fica em `banco/`, e não em `supabase/migrations/`, para que a ligação do GitHub com o Supabase não o aplique em outro projeto por engano. Rode os scripts em ordem, no SQL Editor do projeto `cardapio-digital`.

| Script | Situação | O que faz |
| --- | --- | --- |
| `001_inicial.sql` | Aplicado em 29/12/2026 | Tabelas, regras e funções. |
| `002_pedidos_confiaveis.sql` | **Ainda não aplicado em produção** | Chave do pedido, conferência de preço, cancelamento, horários de cada etapa, histórico e resumo. Só acrescenta: não apaga pedido nem cardápio. |

O `002` precisa rodar **antes** de publicar esta versão do site. O site anterior continua funcionando com ele aplicado.

## Temas

Seis temas usam os mesmos dados e o mesmo fluxo de pedido: 01 Editorial (padrão), 02 Direto, 03 Urbano, 04 Contemporâneo, 05 Essencial e 06 Retrô.

- No painel, em Aparência, tocar em um tema mostra a prévia. O cliente só vê a mudança depois de publicar.
- O tema fica em `menu.shop.tema`, no mesmo registro do cardápio, sem mudança no banco. Casa sem tema usa o 01.
- O botão que troca o tema no topo do cardápio aparece só na demonstração, nunca no cardápio de uma casa.
- As miniaturas da galeria são fotos reais dos temas. Depois de mudar `temas.css`, rode `node testes/miniaturas.js`.
- As cores, letras e bordas são variáveis no começo de cada bloco de `site/temas.css`. Nome e letras ficam em `TEMAS`, em `site/js/dados.js`.
- O primeiro item destacado de cada categoria ganha a foto grande nos temas 01 e 04.

## Cadastrar uma casa

1. No SQL Editor do projeto `cardapio-digital`, rode `select novo_convite();` e copie o código. Cada código vale uma vez.
2. Em `/painel`, crie a conta, confirme o e-mail e informe o nome da casa e o código.
3. Os primeiros passos levam a casa até o cardápio publicado: dados, identidade, tema, atendimento, produtos e publicação. Antes de publicar, o endereço não aceita pedidos.

## Configurar no Supabase

- Authentication, URL Configuration: Site URL `https://cardapio-digital.lucasalbinomoraes.workers.dev` e redirect `https://cardapio-digital.lucasalbinomoraes.workers.dev/painel`.
- Para atender casas de verdade, configure um SMTP próprio. O envio de e-mails padrão é só para testes.

## Testes

```
npm i playwright wrangler && npx playwright install chromium
npx wrangler dev --port 8787
node testes/juntar.mjs                          # junção de duas versões do cardápio
node testes/demo.js                             # compra e painel na demonstração
node testes/temas.js                            # seis temas em quatro larguras
PGDATABASE=banco_vazio_1 node testes/real.js      # painel e pedidos com o SQL de verdade
PGDATABASE=banco_vazio_2 node testes/larguras.js  # todas as páginas do painel em seis larguras
```

`real.js` e `larguras.js` usam um Postgres local com o mesmo SQL e não tocam no Supabase. Cada um precisa do próprio banco vazio. Com `OUT=pasta`, as capturas das telas são guardadas.

## Limites

- Até 50 unidades por produto e 40 linhas por pedido.
- Até 60 pedidos em 10 minutos por endereço de internet, porque os clientes no Wi-Fi do salão dividem o mesmo.
- Os adicionais são sempre opcionais, sem número máximo por item. O tamanho é obrigatório quando existe.
- Uma conta por casa, sem acesso separado para funcionários.
- O pagamento é no caixa.
- O pedido por WhatsApp abre a conversa com a mensagem pronta, e o cliente toca em enviar.
- A cobrança das casas ainda não existe: depende de preço e de meio de pagamento.
- Belo Horizonte exige cardápio impresso ou tablet além do QR code.

## Fotos

Fotos do [Pexels](https://www.pexels.com/license/). O número de cada uma está na lista `ART`, em `site/js/dados.js`.
