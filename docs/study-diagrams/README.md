# FLAPA — esquemas para estudo

Quadros em PNG, com estilo de desenho à mão inspirado nas referências fornecidas. Leia nesta ordem:

1. [Arquitetura](01-system-architecture.png): frontend, monólito modular, camadas, PostgreSQL e notificações.
2. [Inspeção até o documento](02-inspection-to-document.png): respostas, evidências, pendências, selagem, confirmação e PDF.
3. [Tratamento de NC](03-nonconformity-cycle.png): responsável, ações, ciclos, verificação independente e histórico.
4. [Notificações](04-notifications-outbox-kafka.png): transação local, outbox, Kafka, inbox, repetição e replay.

## Como interpretar

As setas mostram o fluxo didático das operações, não um diagrama completo de dependências de classes. O backend é um monólito modular, com um deploy e um PostgreSQL. A outbox é persistida nesse banco; sua posição fora do cilindro no primeiro quadro apenas destaca a etapa de publicação.

Na inspeção, selagem, abertura idempotente de NC, histórico e outbox compartilham uma transação local. Abrir NC depende da existência de anomalia aplicável. A confirmação vincula intenção, signatário e manifesto; não representa certificação digital. A retificação preserva as revisões e documentos anteriores.

No tratamento, o identificador do ciclo corrente deve acompanhar a decisão. Resolver a NC não libera automaticamente o equipamento. Em notificações, entrega repetida exige deduplicação: não há promessa de entrega exatamente uma vez pelo broker. Inbox e efeito persistido precisam respeitar a mesma garantia transacional.

A consulta pela interface no último quadro representa o consumo previsto do contrato. O frontend ainda usa dados demonstrativos em diversos fluxos; esses desenhos não comprovam integração completa, push entregue ou APK offline pronto.

## Origem e geração

Base técnica: [arquitetura do projeto](../architecture.md). Data: 11/12/2026. Geração com a ferramenta integrada de imagens, em modo de geração nova, sem edição das capturas de referência. Os quatro PNGs foram revisados visualmente quanto à legibilidade e coerência dos fluxos.

Direção comum dos prompts: quadro didático em português, paisagem, fundo marfim, título verde, caixas azuis, bancos laranja, setas claras, texto curto e legível; sem marcas de infraestrutura externa ou tempos inventados.

Temas dos prompts: (1) monólito modular e fronteiras; (2) fluxo da inspeção e garantias de revisão; (3) ciclo corrente de NC e separação executor/verificador; (4) publicação assíncrona com outbox, inbox, retry e DLQ. Cada tema recebeu as regras e ressalvas descritas acima para orientar a geração.
