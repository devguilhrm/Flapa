# Aceites da reorganização

Executar os requisitos FRO-01–04, CHK-01–03, EXE-01–05, NC-01, SYN-01–02, NOT-01, AGE-01, ANA-01 e ARQ-01–07 do [guia mestre](../../docs/architecture-master-guide.md). Preservar rotas, JSON, versões, erros, hashes e dados históricos. Cada proprietário tem um caminho de escrita; nenhuma mudança física de banco é necessária para mover os contextos.

Refatorações usam baseline e caracterização; regras novas e defeitos exigem RED de comportamento antes da produção. Regras de fronteira são escritas antes de migrar classes. Não enfraquecer regras para tornar a movimentação verde.
