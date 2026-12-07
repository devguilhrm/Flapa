# Desenho

Equipment no módulo catalog protege frota e transições. EquipmentService autoriza e coordena TransactionRunner/Clock. EquipmentRepository persiste sob lock. Cadastro HTTP existente delega ao caso de uso; listagem existente permanece compatível. Histórico de lotação é consultado somente nas frentes autorizadas. ChecklistService coordena publicação através de porta de escrita, mantendo regras em ChecklistVersion.
