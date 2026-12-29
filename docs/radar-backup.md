# Backup histórico do Radar na 004

A branch 004 referenciava `backups/radar-before-details-20261217/`, um snapshot local ignorado pelo Git. Esse conteúdo não acompanha o repositório. O script `restore-radar-backup.ps1` dependia do manifesto e dos arquivos ausentes e não foi incorporado à 006.

Os refinamentos foram incorporados pelo histórico Git da `feature-004`, com decisões em [Feature 006](../specs/006-merge-features/plan.md). Não execute uma restauração sobre a união integrada usando um snapshot anterior. Os resultados antigos de verificação desse backup são históricos e não constituem validação da 006.
