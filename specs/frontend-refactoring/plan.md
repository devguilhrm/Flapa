# Plano de execução da refatoração

## Estado de partida

Em 10/12/2026, `frontend/src` tem 329 arquivos. A entrega anterior formatou a árvore, corrigiu imports e duplicidades, separou seções da página de ordens e organizou a consolidação da visão geral. Foram observados 280 testes aprovados, tipagem, lint e build. Esses resultados são uma referência histórica; precisam ser reexecutados conforme as mudanças futuras.

Permanecem serviços mistos em `services`, tipos e exemplos globais, tratamento e consultas no hook de inspeções, decisões de agenda na composição e referências cruzadas entre módulos. Por isso a refatoração ainda não está concluída.

## Sequência

| Etapa | Tarefas | Resultado esperado | Depende de |
| --- | --- | --- | --- |
| 1. Preparação | RF01–RF04 | Mapa de consumidores, aceites e evidências de referência | — |
| 2. Escrita e fiscalização | RF05–RF10 | Convenções e verificações que detectam regressões reais | Etapa 1 |
| 3. Contratos e composição | RF11–RF16 | Proprietários de tipos e fronteiras definidos | Etapa 1 |
| 4. Checklist | RF17–RF24 | Modelo, rascunho, HTTP e execução segregados | Etapas 2 e 3 |
| 5. Ordens e NC | RF25–RF35 | Consultas e tratamento fora dos hooks e serviços globais | Etapas 2 e 3 |
| 6. Visão geral e indicadores | RF36–RF43 | Tela consome contratos e mantém origem dos números | Etapas 4 e 5 |
| 7. Agenda e campo | RF44–RF49 | Regras de conflito e persistência com dono explícito | Etapas 3 e 5 |
| 8. Equipamento e funções transversais | RF50–RF55 | Consumidores e mecanismos compartilhados coerentes | Etapas 3–7 |
| 9. CSS e preservação visual | RF56–RF60 | Estilos com escopo e aparência comparável à referência | Etapas 4–8 |
| 10. Fechamento | RF61–RF66 | Validação, documentação e commits após refatoração | Etapas anteriores |

Essa sequência expressa dependências técnicas; não solicita uso de agentes nem execução em paralelo. As tarefas podem ser ajustadas com nova evidência, preservando os aceites.

## Estratégia para mover código

1. Localizar todos os consumidores com `rg`, inclusive mocks, imports dinâmicos, CSS e testes.
2. Executar os testes existentes do fluxo. Acrescentar caracterização somente onde não houver proteção para um comportamento que será deslocado.
3. Separar uma responsabilidade inteira: contrato, operação e adaptador. Não classificar um serviço misto como infraestrutura apenas mudando seu diretório.
4. Conectar as implementações no ponto de composição e atualizar os consumidores.
5. Confirmar compatibilidade de dados locais, URLs e contratos.
6. Remover a implementação antiga e as pontes sem consumidores. Preservar uma ponte temporária somente com consumidor identificado e tarefa de remoção.
7. Rodar os gates pertinentes e registrar o resultado na tarefa. Manter as alterações locais sem criar commits enquanto o fechamento global estiver pendente.

## Uso de testes

Refatoração sem alteração de comportamento parte dos testes existentes. Uma regressão nova precisa demonstrar um resultado observável, não a posição de um arquivo ou uma chamada interna irrelevante. Testes de domínio usam entradas e relógios controlados; aplicação usa fakes das portas; infraestrutura verifica serialização e armazenamento; interface verifica interação e apresentação.

Não transformar um teste que falhou em um teste aprovado apenas removendo sua expectativa. Primeiro comparar a regra atual, o comportamento desejado e o histórico da equipe. Caso o teste descreva uma interface anterior, atualizar a navegação e continuar verificando o resultado funcional.

## Estratégia de commits

O plano e a implementação ficam na branch `feature-003` do repositório FLAPA. Não criar `.git` no frontend. Não fazer push nesta fase.

Os próximos commits só serão preparados depois de RF01–RF65 concluídos e verificados. Em RF66, separar alterações coerentes de núcleo/aplicação, adaptadores/composição, apresentação e documentação quando o diff permitir. Cada commit deve continuar compilável; não separar um movimento de arquivo dos imports que o tornam utilizável. Usar o padrão de mensagem adotado: tipo/escopo, descrição em português e corpo com Contexto, Alterações e Validação.

Os commits anteriores não serão apagados automaticamente. Reescrever histórico é uma decisão distinta da refatoração solicitada.
