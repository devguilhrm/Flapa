# Refatoração estrutural do frontend FLAPA

## Objetivo

Concluir a organização da escrita e das responsabilidades do frontend segundo os princípios já aplicados ao backend: módulos por capacidade, domínio independente, casos de uso, adaptadores, composição explícita, contratos claros, testes comportamentais e ausência de abstrações sem consumidor.

O projeto está em `frontend/`, no repositório FLAPA, branch `feature-003`. O planejamento não autoriza considerar concluída uma tarefa ainda não implementada. Novos commits devem ocorrer somente depois da refatoração prevista e das validações obrigatórias. Os commits locais anteriores `0acb0de` e `0c6ebab` já existem; este plano não prevê apagá-los ou reescrevê-los.

## Comportamento preservado

- Cadastro, filtros, detalhes, histórico, calendário e identificação de equipamentos.
- Checklist por categoria, seleção de equipamento, respostas, observações, evidências, progresso e recuperação de rascunho.
- Listagem, pesquisa e filtros de ordens, além da agenda e das abas de ocorrências e NC.
- Seletores de período, limpeza de filtros e melhorias visuais incorporadas por Jônathas.
- Funcionalidades de equipamento e checklist incorporadas por Gleidson.
- Tratamento de NC, exigência de verificação já existente na interface e histórico das alterações.
- Fórmulas, filtros, séries, Pareto, MTBF, MTTR e confiabilidade existentes no radar.
- Rotas e parâmetros de URL; chaves, formatos e identificadores de dados locais; contratos HTTP em uso.
- Navegação por perfil, responsividade, tema, acessibilidade e suporte a movimento reduzido.

Preservar comportamento em uma refatoração não significa homologar todas as regras atuais como o produto final. Alterações de regra de negócio serão propostas separadamente, com aceites próprios.

## Padrões de destino

| Responsabilidade | Destino | Limite |
| --- | --- | --- |
| Regras, políticas, estados e fórmulas | `modules/<área>/<fluxo>/domain` | Sem React, navegador, cliente HTTP, armazenamento ou composição. |
| Coordenação de operações | `application` | Recebe portas e dados; não importa adaptadores concretos. |
| HTTP, DTOs, serialização, armazenamento e exemplos | `infrastructure` | Traduz mecanismos externos para o contrato da aplicação. |
| Páginas, componentes e estado de interação | `presentation` | Não contém regras de negócio ou gravações diretas. |
| Conexão dos casos de uso com implementações | `app/composicao` | Não decide conflitos de agenda nem regras de tratamento. |
| Contrato entre capacidades | Contrato público do proprietário | Sem import de infraestrutura privada de outro módulo. Criar `api` somente quando houver fronteira e consumidor reais. |
| Componentes compartilhados | `components/<responsabilidade>` | Sem depender de páginas e infraestrutura específicas de um fluxo. |
| Formatação e imports | Prettier, TypeScript e verificação arquitetural | Não substituem revisão de responsabilidade ou testes. |

Não reproduzir Spring, JPA, controladores Java ou uma interface por classe no React. A adaptação é das responsabilidades. Manter o vocabulário português já adotado no frontend e os nomes técnicos das camadas; registrar exceções de nomes para não misturar convenções durante a migração.

## Critérios de aceite globais

1. Serviços globais mistos migrados por operação, com consumidores atualizados e pontes removidas quando perderem o último consumidor.
2. Domínio e aplicação independentes de apresentação e de adaptadores; contratos usados entre módulos e composição sem regras de negócio.
3. Hooks coordenam interação e chamadas de aplicação. Validação, cálculo e criação de eventos pertencem ao núcleo apropriado.
4. Cada arquivo tem responsabilidade identificável. Quebras de linha, imports e JSX são legíveis e verificados automaticamente.
5. Persistência, modo demonstrativo e HTTP têm responsabilidades explícitas; não há uma segunda fonte de tipos ou de regras.
6. Evidências de preservação funcional e visual registradas, incluindo cenários negativos pertinentes a cada fluxo.
7. Tipagem, formatação, regras arquiteturais, testes afetados, suíte completa e build aprovados. Teste pulado não conta como aprovação.
8. Documentação descreve a estrutura real. Dependência remanescente exige justificativa e tarefa identificada; não pode ser omitida para declarar a migração pronta.
9. Nenhum novo commit antes do fechamento da refatoração e dos gates definidos em `tasks.md`.

## Fora desta refatoração

Implementar autenticação real, novos endpoints do backend, PDF, sincronização offline durável, novas fórmulas, mudança de regra de liberação, alteração de perfis e publicação em produção. Lacunas desses recursos serão registradas como trabalho funcional, sem serem misturadas à organização do código.

## Referências locais

- [Tarefas verificáveis](tasks.md).
- [Plano e dependências](plan.md).
- [Princípios implementados no backend](../../docs/architecture.md).
- [Instruções do frontend](../../frontend/AGENTS.md).
- [Revisão anterior e limitações](../../frontend/docs/revisao-codigo-feature-003.md).

## Ajuste visual da checklist — 15/12/2026

- Área central limitada a 960 px e respostas/detalhes a 560 px, respeitando a largura disponível.
- Aviso de pendências e salvamento acima do preenchimento, no fluxo da página, sem cobrir a navegação entre grupos.
- Estados de erro no tema escuro usam texto claro sobre fundo vermelho escuro; a marca de seleção contrasta com o círculo nos dois temas.
- O preenchimento exibe todos os itens do grupo, sem o botão “Só pendentes”.
