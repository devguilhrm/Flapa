# Banco, 3FN e migração

Para entender o caminho da persistência ao Java, use a [coleção das 36 entidades aplicadas](database/entities/README.md). Cada página explica campos, relações, arquivos envolvidos, regras, migrations e testes relacionados. O [índice Java](database/entities/source-map.md) oferece a navegação inversa por classe.

## Dois modelos distintos

A evolução V11 acrescenta versão ao equipamento, trilha imutável de alterações e índice único da frota normalizada. Legados iniciam em versão 1 sem eventos de autoria inventados. Se existirem frotas equivalentes em caixa/espaços, o índice recusa a migration: reconciliar antes da implantação. Checklist recebe fingerprint de publicação; NULL identifica publicações antigas sem identidade de comando recuperável. Nenhum conteúdo publicado anterior é reescrito.

[applied-model.dbml](database/applied-model.dbml) representa as 36 tabelas efetivamente criadas pelas migrations V1–V12. A V12 acrescenta amostra mensal e causas do radar, com origem declarada, identidade por equipamento/mês, preservação e verificação diferida do total de causas. O catálogo é exportado por `PostgresMigrationIT` após aplicação do Flyway. É a referência para esta versão executável. Seu [Mermaid](database/applied-model.mmd) é uma visão das colunas e FKs.

[target-model.dbml](database/target-model.dbml) é o alvo expandido do superprompt: inclui capacidades futuras como coleta de confiabilidade, medições e entrega push. Essas tabelas não existem automaticamente no banco aplicado. Não execute o SQL gerado do alvo sobre o banco da aplicação; Flyway é a autoridade do DDL.

O exportador aplicado cobre colunas, nulabilidade, PKs e FKs. Índices únicos secundários/parciais, checks, funções, triggers e comentários precisam ser consultados nas migrations. DBML/Mermaid não substituem essas garantias. O parser DBML também foi usado para verificar a sintaxe do alvo.

## Vocabulário

Tabelas em singular, nomes completos em português, `snake_case`, PK `id`, FK com `_id`. Instantes operacionais usam `_em`, intervalos usam início/fim. `ordem_servico` organiza o serviço; `revisao_ordem_servico` preserva seu conteúdo; `resposta_ordem_servico` responde um item; `nao_conformidade` representa um problema com tratamento próprio. Não há um agregado paralelo chamado inspeção.

## Dependências funcionais

Uma chave UUID não demonstra 3FN. Para cada dependência não trivial `X → A`, X deve ser superchave ou A integrar alguma chave candidata. Avaliar também chaves naturais e regras temporais.

| Relação/dependência | Decisão aplicada |
|---|---|
| Modelo → fabricante/categoria | Equipamento referencia modelo; não repete fabricante/categoria |
| Equipamento → lotações históricas | Frente corrente deriva da lotação aberta; não há `frente_atual_id` redundante no equipamento |
| Grupo → versão do checklist | Item referencia grupo; não repete versão |
| Revisão → versão do checklist | Resposta referencia revisão e item; não repete versão |
| `(revisão,item)` → resposta | Unicidade protege uma resposta por item; trigger exige versões compatíveis |
| `(modelo,numero)` → versão | Chave candidata explícita; uma publicação corrente por modelo |
| `(ordem,numero)` → revisão | Revisões ordenadas; um rascunho por ordem |
| `(NC,numero)` → ciclo | Intervenção e decisão referenciam ciclo; não repetem toda a identidade da NC |
| `(revisão,signatário)` → confirmação | Concordância vinculada ao hash daquela revisão |
| `(revisão,template)` → relatório | PDF emitido uma vez e preservado |
| `(dispositivo,operação)` → recibo | Corpo imutável identificado por hash; resultado terminal durável |
| `(consumidor,eventId)` → processamento | Inbox deduplica consumo; entrega não duplica fato de negócio |

Frente da ordem e da reserva são **fatos históricos**, não cópias da lotação corrente. A dependência equipamento → frente não vale ao longo do tempo; por isso a referência histórica precisa permanecer.

O núcleo relacional busca 3FN. O banco inteiro não deve ser apresentado como estritamente normalizado: hashes são derivados de bytes; manifesto e PDF são snapshots; estado/versão corrente convivem com histórico; outbox transporta um envelope redundante. São redundâncias deliberadas de integridade, rastreabilidade ou integração, com escrita controlada. Não são justificativa para duplicar fabricante, versão ou totais analíticos em todas as tabelas.

## Garantias além de FKs

V1: usuário externo único, equipamento/frota, lotação aberta única, ordem, auditoria e outbox. V2: checklist publicado imutável, código de item único na versão, resposta compatível e revisão selada imutável. V3: inbox/notificação única e tentativas. V4: classificação e ciclos de tratamento, confirmação e evidência preservada. V5: dispositivo e recibo offline. V6: PDF/confirmacão imutáveis. V7: cancelamento completo, não sobreposição de lotações, publicação iniciando em rascunho, hash confirmado e retificação/vínculo da NC. V8: agenda com intervalos, não sobreposição e atendimento compatível. V9: identidade da selagem e preservação de intervenção, decisão e auditoria; verificador independente.

No backend, o equipamento é bloqueado antes de alterar reserva; ordem é bloqueada antes da revisão; tratamento bloqueia a NC. Constraints e atualização por versão protegem disputas. Escritas administrativas diretas devem ser excepcionais e respeitar o mesmo contrato; um DBA continua podendo alterar o schema e desativar proteções.

V10 preserva `conteudo` e `dependencia_id` das novas operações offline e torna recibos terminais imutáveis. Não há backfill fabricado: recibos antigos preservam hash e resultado, com conteúdo/dependência desconhecidos em NULL. Trigger exige payload em novas inserções e dependência APPLIED do mesmo dispositivo. Validar comparando recibos antes/depois de migrar e testando atualização/exclusão direta recusada. O hash continua sendo o do protocolo v1, sem recalcular identidades antigas.

## Tabelas que não devem ser criadas agora

Não materializar `dashboard`, `contador_fotos`, `percentual_progresso`, `mttr_por_nc`, cópias de fabricante/categoria na frota ou tabela genérica de cada enum. As consultas atuais calculam dados a partir dos fatos.

O alvo expandido inclui recursos ainda sem consumidor implementado. Não aplicar indiscriminadamente suas tabelas de rascunho, assinatura, push e confiabilidade. No contrato atual, classificação enviada na selagem usa diretamente o UUID da NC; uma categoria por modelo elimina uma tabela associativa desnecessária para essa cardinalidade. Reavaliar apenas quando um caso real exigir múltiplas categorias ou edição remota de classificação em rascunho.

## Migrar o legado

1. Congelar um inventário do banco antigo e mapear cada campo/enum para o contrato novo. O levantamento documental anterior não equivale a acesso ao banco de produção nesta execução.
2. Criar banco de destino separado e aplicar Flyway. Mapear identidades externas, usuários/frentes, fabricante/categoria/modelo/equipamento e períodos de lotação.
3. Importar checklists em rascunho, seus grupos e itens, validar unicidades e então publicar. Não desabilitar triggers para acomodar dados inválidos.
4. Preservar chaves antigas em um arquivo/tabela de correspondência de importação identificada. Registrar proveniência, datas originais e correções necessárias; não fabricar ator de selagem nem assinatura histórica.
5. Reconciliar respostas, fotos e classificações. Recalcular hashes dos bytes; conteúdo histórico sem manifesto confiável deve permanecer identificado como legado, sem afirmar confirmação inexistente.
6. Importar tratamento por ciclos e decisões conhecidas. NC não equivale a falha operacional; não inventar MTBF/MTTR.
7. Comparar contagens por frente/equipamento, chaves órfãs, períodos sobrepostos, hashes e amostras funcionais. Ensaiar com cópia anonimizada e medir tempo.
8. Definir janela de corte, congelamento de escrita, backup verificado e plano de retorno. Nenhuma dessas ações sobre produção foi executada aqui.

Uma migration já aplicada em ambiente compartilhado deve permanecer imutável. Evoluir por V10 em diante, com backfill e constraints progressivos. O teste de migrations começa em banco vazio; importação do legado exige seus próprios fixtures e validações.

## Regenerar diagramas

```powershell
.\mvnw.cmd '-Dit.test=PostgresMigrationIT' verify
Copy-Item target/applied-model.dbml docs/database/applied-model.dbml
python scripts/generate_database_diagram.py docs/database/applied-model.dbml
python scripts/generate_database_diagram.py
npx --yes --package=@dbml/cli dbml2sql docs/database/target-model.dbml --postgres -o target/target-model.sql
```

O script Python valida referências simples e gera Mermaid. O CLI valida sintaxe DBML; o SQL gerado do alvo é somente artefato de revisão.
