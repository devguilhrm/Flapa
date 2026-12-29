# ADR 002 — Contextos de negócio e contratos operacionais

Decisão: adotada na execução da reorganização arquitetural.

## Contexto

Catalog reunia administração de acesso, Frota, Checklists e classificações. Regras Java impediam acesso externo a internals, mas não impediam essa concentração nem identificavam SQL transversal. A organização deve preservar HTTP e transações existentes.

## Decisão

Separar proprietários em access, fleet, checklists e nonconformities; manter serviceorders como Execução. Controllers dos proprietários mantêm as URLs antigas. Introduzir apenas APIs com consumidores reais: EquipmentAccess, ChecklistDefinition, DocumentSource e OrderScheduling. Preservar leituras SQL locais justificadas no context-map e os contratos já existentes de NC, eventos e sync. Remover o módulo catalog e sua composição genérica.

Portas de administração/diretório e tipos de publicação usados apenas pelo próprio contexto ficam em application. O pacote api contém contratos realmente consumidos entre contextos, sem tipos de domínio/aplicação em suas assinaturas. Append da outbox foi consolidado no contrato EventOutbox, mantendo o produtor do fato na transação de negócio.

## Alternativas e consequências

Só renomear pacotes manteria acoplamento operacional oculto. Separar bancos/microserviços destruiria a transação local de selagem sem necessidade. Substituir todos os joins por RPC por registro prejudicaria consulta e consistência. A opção adotada mantém um deploy/banco, restringe escrita ao proprietário, dá interfaces estáveis aos fluxos operacionais e documenta as leituras transversais necessárias. Outbox continua sendo persistência transacional, não publicação direta pelo agregado.

Testes de fronteira foram escritos antes das movimentações e falharam pelos contextos ausentes/concentração em catalog. Testes funcionais existentes caracterizam o contrato; novas regressões demonstram correções de autorização e entrada inválida. Não houve alteração de schema ou de hashes históricos.
