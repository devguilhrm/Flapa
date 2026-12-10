# Aprendendo o FLAPA

Esta trilha é para quem conhece o básico de Java e precisa entender este backend, inclusive sem experiência com DDD. Leia com o projeto aberto: os links levam aos arquivos reais, e os exemplos distinguem o comportamento implementado das possibilidades futuras.

## Ordem de leitura

| Guia | O que você vai aprender | Ao terminar, você consegue… |
|---|---|---|
| [01 — Java e Spring na prática](01-java-and-spring.md) | Records, interfaces, injeção, HTTP, JDBC, transações e testes usados no projeto | Acompanhar um método do controller até o banco |
| [02 — Domínio e arquitetura](02-domain-and-architecture.md) | DDD, contextos, agregados, invariantes, portas e adaptadores | Decidir onde colocar uma regra e explicar suas dependências |
| [03 — Mapa da codebase e execução](03-codebase-map.md) | Pastas, módulos, inicialização, arquivos centrais e fases do sistema | Localizar uma funcionalidade e investigar seu fluxo completo |
| [04 — Arquivos de checklist](04-reading-checklist-files.md) | Publicação, consulta, domínio, SQL e tipos de resposta | Explicar por que os dois controllers têm responsabilidades diferentes |
| [05 — Arquivos do radar](05-reading-radar-files.md) | Tipos, coleções, fórmulas, serviço, store e constraints | Seguir uma amostra até o indicador e conferir sua origem |

Os três primeiros guias formam a base da trilha; 04 e 05 aprofundam fluxos concretos. Para começar pela persistência, use a [coleção das 36 entidades aplicadas](../database/entities/README.md): cada tabela tem campos, relações, leitura dos arquivos envolvidos, migrations e testes relacionados. O [mapa Java por entidade](../database/entities/source-map.md) permite navegação inversa por classe.

O inventário de **todos os arquivos Java, recursos e testes** está em [arquivos e pastas](../project-structure.md). Ele complementa as explicações; não é necessário decorar suas classes antes de ler os guias.

## Como estudar

1. Comece pelo guia 01 e acompanhe o exemplo de transferência de equipamento.
2. Leia o guia 02 para entender por que autorização, transição e SQL ficam em lugares diferentes.
3. Use o guia 03 como mapa enquanto navega entre arquivos na IDE.
4. Abra o teste indicado e compare a expectativa com o código que a satisfaz.
5. Faça os exercícios em uma branch própria e valide as mudanças pelo teste adequado.

Os termos de código estão em inglês; a explicação e as mensagens de negócio estão em português. `ServiceOrder` é ordem de serviço. A inspeção acontece por meio de uma ordem e suas revisões; não há um agregado separado chamado `Inspection`.

## Referências para consultar durante a leitura

- [Contratos HTTP e corpos JSON](../api-guide.md).
- [Contextos, propriedade das tabelas e contratos entre módulos](../context-map.md).
- [Modelos e invariantes](../domain-modeling.md).
- [Banco aplicado, normalização e migrations](../database-guide.md).
- [Algoritmos e indicadores](../algorithms.md).
- [Sincronização offline](../offline-guide.md).
- [Execução local](../operations.md) e [validação observada](../validation.md).

Este material explica o estado do repositório. Ele não afirma que o aplicativo Android, o provedor de identidade ou a entrega push estejam implementados aqui. Esses limites aparecem no guia 03 e nos documentos de contrato.
