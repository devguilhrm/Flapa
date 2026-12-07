# Tarefas

- [x] Domínio Equipment e portas de aplicação.
- [x] Cadastro, detalhe, edição, transferência, baixa e histórico por HTTP.
- [x] Autorização contextual, versão, lock e transação.
- [x] Publicação de checklist coordenada pela aplicação.
- [x] Revalidar fluxo de inspeção existente e protocolo offline.
- [x] Migration incremental, testes PostgreSQL/arquitetura e documentação.

## Contratos e decisões

Prompt executado: [equipment-inspection-checklist-prompt.md](../../docs/equipment-inspection-checklist-prompt.md). Os contratos HTTP estão no [guia](../../docs/api-guide.md). Inspeção conserva OrderService/RevisionService/CompletionService/EvidenceService e os domínios ServiceOrder/Revision/ChecklistCompletion/Evidence; os mesmos casos de uso atendem sync.

Equipamento: Equipment, EquipmentService, EquipmentRepository, JdbcEquipmentRepository, EquipmentController e CatalogConfiguration. Cadastro antigo não possui caminho alternativo de escrita; CatalogController delega ao caso de uso. Referências globais de fabricante/categoria/modelo têm leitura paginada e cadastro exige catalog:write/usuário ativo. Listagem por frente existente é preservada.

Checklist: ChecklistService/ChecklistRepository coordenam publicação e transação. Versões sucessivas mantêm modelId e categoria, possuem novos IDs de grupos/itens e arquivam a publicação anterior. Fingerprint com manifesto de comprimentos explícitos distingue reenvio de troca de conteúdo. O registro legado sem fingerprint não é fabricado retroativamente.

Migration V11 adiciona versão de equipamento, histórico imutável, unicidade de frota normalizada e fingerprint de publicação. Não cria eventos de autoria para ativos legados. Colisões de frota legada precisam de reconciliação antes da aplicação do índice.

## Evidência

Verificação final em 07/12/2026: `.\mvnw.cmd -q verify` terminou com código 0; 63 testes, nenhuma falha, erro ou teste pulado (45 Surefire e 18 Failsafe). PostgreSQL real temporário e Kafka embarcado. Modelo aplicado exportado após Flyway: 34 tabelas/50 FKs; DBML e diagrama regenerados, inventário atualizado e `git diff --check` sem erros de whitespace.

Teste vermelho HTTP de detalhe de equipamento observado antes da implementação (404 em vez de 200). Teste vermelho do código de item com 41 caracteres observado antes da correção. Testes EquipmentTest e integrações cobrem normalização, versão antiga, usuário de outra frente, transferência sem reescrever frente da inspeção, baixa impedindo nova ordem, rollback de edição inválida, reenvio sem repetir auditoria, concorrência de edição e publicação sucessiva de checklist com conteúdo imutável.

O fluxo publicado é o backend operacional atual, com publicação integral de versões. Não inclui editor visual de checklist ou projeto Android, nem cria conceitos paralelos de inspeção. Transferência e baixa não cancelam ordens, reservas ou NCs automaticamente.
