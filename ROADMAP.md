# Roadmap

O que ficou fora da primeira entrega do MVP. Nada desta lista existe no produto hoje, e o painel não mostra item de menu para nenhum deles.

- **Prioridade**: P1 é o próximo passo, P2 vem depois dos primeiros clientes pagantes, P3 só com demanda comprovada.
- **Complexidade**: baixa (um a dois arquivos, sem banco), média (tela nova ou SQL novo), alta (muda o modelo de dados, a segurança ou depende de terceiros).
- **Impacto comercial**: o quanto ajuda a vender ou a manter o cliente. É uma avaliação, não uma medição. Revise com os primeiros restaurantes.

## Antes de cobrar do primeiro cliente

Não são funcionalidades, mas bloqueiam a venda.

| Item | Por quê | Quem faz |
| --- | --- | --- |
| SMTP próprio no Supabase | O envio padrão é só para teste e tem limite baixo por hora. Sem ele, confirmação de conta e recuperação de senha falham. | Conta em um provedor de e-mail |
| Plano pago do Supabase | No gratuito, o projeto pode ser pausado depois de 7 dias com pouco uso, e os backups não podem ser baixados. | Decisão de custo (a partir de US$ 25 por mês) |
| Nome do produto e domínio | O painel usa "Cardápio Digital" como nome provisório. | Decisão |
| Termos de uso e política de privacidade | O sistema guarda nome do cliente e pedido. | Texto com revisão jurídica |
| Preço e forma de cobrança | A cobrança pode ser manual no piloto. | Decisão |

## Produto

| Item | Prioridade | Complexidade | Impacto | Observação |
| --- | --- | --- | --- | --- |
| Importar produtos por CSV | P1 | Média | Alto | Encurta o cadastro. Modelo para baixar, prévia com erros por linha, e só grava depois da confirmação. |
| Grupos de adicionais reutilizáveis, com mínimo e máximo | P1 | Alta | Alto | Hoje cada produto tem os próprios adicionais, sempre opcionais. Exige regra também no banco, em `faz_pedido`. |
| Horário de funcionamento automático | P1 | Média | Alto | Hoje a casa abre e fecha por um botão. O banco precisa recusar pedido fora do horário. |
| Preço promocional com validade | P2 | Média | Médio | O preço válido tem de ser calculado no banco, pelo fuso da casa. |
| Disponibilidade por dia e horário | P2 | Média | Médio | Almoço executivo, café da manhã. Usa a mesma base do horário automático. |
| Ingredientes e alergênicos | P2 | Baixa | Médio | Hoje cabem na descrição e nas etiquetas. |
| Ocultar produto sem marcar como esgotado | P2 | Baixa | Médio | Um terceiro estado, além de à venda e esgotado. |
| Importar cardápio por foto ou PDF com IA | P3 | Alta | Alto | Serviço pago. Depende da importação por CSV, que já traz a tela de conferência. |

## Operação

| Item | Prioridade | Complexidade | Impacto | Observação |
| --- | --- | --- | --- | --- |
| Impressão automática de comanda | P1 | Média | Alto | O navegador só imprime sozinho com configuração no computador da casa. Validar com um piloto antes. |
| Funcionários e permissões | P2 | Alta | Alto | Ver arquitetura abaixo. |
| Conta da mesa (somar pedidos e fechar) | P2 | Média | Médio | Não envolve pagamento, só a soma. |
| Relatórios por período, exportação e horário de pico | P2 | Média | Médio | A visão geral já traz hoje, 7 e 30 dias. |
| Aviso de pedido com o painel fechado | P2 | Alta | Médio | Notificação do navegador, com função no servidor. |
| Pagamento no pedido (Pix, cartão) | P3 | Alta | Alto | Integração financeira, fora do MVP por decisão. |
| Entrega e retirada com taxa | P3 | Alta | Médio | Muda o fluxo do pedido. |

## Plataforma

| Item | Prioridade | Complexidade | Impacto | Observação |
| --- | --- | --- | --- | --- |
| Administração da plataforma (casas, convites, bloqueio) | P1 | Média | Médio | Hoje o convite sai de `select novo_convite();`. |
| Período de teste | P2 | Média | Alto | Depende de planos. |
| Planos, assinaturas e cobrança | P2 | Alta | Alto | Depende do preço e do provedor. |
| Domínio próprio por casa | P3 | Alta | Médio | Avaliar o custo por domínio na Cloudflare. |
| Várias unidades na mesma conta | P3 | Alta | Baixo | A tabela `membros`, abaixo, já permite. |
| Realtime no lugar da consulta periódica | P3 | Média | Baixo | Ver avaliação abaixo. |

## Consulta periódica ou Realtime

Hoje o painel aberto pergunta ao banco a cada 8 segundos. Com o script 002, ele envia uma assinatura do que já tem. Se nada mudou, a resposta tem cerca de 45 bytes, mais os cabeçalhos.

Contas para uma casa com um painel aberto 12 horas por dia, 30 dias. São estimativas, supondo 0,7 KB por resposta com cabeçalhos, sem medição em produção:

| | Consulta a cada 8 s (atual) | Supabase Realtime |
| --- | --- | --- |
| Chamadas por mês | 162 mil consultas | 1 conexão aberta, e mensagens só quando há pedido |
| Tráfego por mês | Cerca de 110 MB | Alguns MB |
| Atraso do pedido novo | Até 8 s, média de 4 s | Menos de 1 s, em geral |
| Limite no plano gratuito | 5 GB de tráfego: cerca de 45 painéis, sem contar fotos e cardápios | 200 conexões simultâneas e 2 milhões de mensagens |
| Limite no Pro (US$ 25) | 250 GB: cerca de 2.200 painéis, sem contar fotos e cardápios. Depois, US$ 0,09 por GB | 500 conexões e 5 milhões de mensagens. Depois, US$ 10 por mil conexões e US$ 2,50 por milhão de mensagens |
| Código no navegador | Nenhum a mais | Biblioteca ou cliente WebSocket próprio, com reconexão |
| Falha silenciosa | Uma consulta perdida se corrige na próxima | A conexão pode cair sem aviso. Ainda precisa de uma consulta de segurança |

**Recomendação: manter a consulta periódica.** Ela cabe com folga nos primeiros clientes, e 8 segundos não atrapalham uma cozinha. Com muitas casas, o primeiro limite a olhar é a carga de consultas no banco, que precisa de medição real.

Rever quando houver uma destas situações: mais de 100 painéis abertos ao mesmo tempo, tráfego acima de metade da cota, ou restaurante reclamando do atraso. Nesse caso, o Realtime entraria só como aviso ("há novidade"), com a consulta atual buscando os dados e rodando a cada 60 segundos como segurança.

Fontes: [tráfego](https://supabase.com/docs/guides/platform/manage-your-usage/egress), [Realtime](https://supabase.com/docs/guides/realtime/pricing), [pausa de projetos gratuitos](https://supabase.com/docs/guides/platform/free-project-pausing), consultadas em 30/12/2026.

## Arquitetura para virar SaaS

Plano, sem nada criado. Cada etapa é um script novo em `banco/`, que só acrescenta.

**1. Pessoas e permissões.** Hoje `casas.dono` guarda um único usuário, e toda função do dono parte dele.

- Tabela `membros (casa, pessoa, papel, criado)`, com papéis `dono`, `gerente` e `cozinha`. O script copia cada `casas.dono` para lá e mantém a coluna.
- Uma função `privado.pode(casa, acao)` passa a ser o único lugar que decide acesso. As regras e funções atuais trocam `dono = auth.uid()` por ela.
- Cozinha vê e move pedidos. Gerente também edita o cardápio. Só o dono vê conta e cobrança.
- As funções passam a receber a casa, para a mesma pessoa trabalhar em mais de uma.

**2. Convites de equipe.** Tabela `convites_equipe (casa, email, papel, codigo, expira, usado)`. O convite que abre casa nova continua separado.

**3. Administração da plataforma.** Tabela `plataforma_admins`, preenchida só por SQL. Página própria, fora do painel da casa, com funções que conferem essa tabela. Todo acesso a dados de uma casa fica registrado em `auditoria`.

**4. Planos e teste.** Tabelas `planos (id, nome, preco, limites)` e `assinaturas (casa, plano, estado, teste_ate, vence)`. Os limites valem no banco, não só na tela. Assinatura vencida deixa o painel em leitura e nunca apaga dados. O cardápio público tem alguns dias de tolerância.

**5. Cobrança.** O aviso do provedor de pagamento chega a uma função no servidor, que valida a assinatura da mensagem e grava o evento com chave única, para que um aviso repetido não conte duas vezes. Nenhuma chave secreta vai para `site/`.

**6. Cardápio em tabelas.** O cardápio é um documento JSON por casa, bom para ler de uma vez e simples de salvar. As fotos já ficam no Storage, em uma pasta por dono, e o documento guarda só o endereço delas. Vale separar em tabelas quando houver estoque, relatórios por produto entre casas ou edição por muitas pessoas ao mesmo tempo.

Ordem sugerida: 1 e 2 juntos, 3, 4 e depois 5.
