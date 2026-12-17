# Restauração do radar

O backup local em `backups/radar-before-details-20261217/` foi substituído em 17/12/2026, antes da última revisão visual. Ele contém o frontend e as melhorias de cards, transições e arraste mobile que ainda não estavam no commit base `45d29bc`.

Confira a integridade sem alterar arquivos:

```powershell
.\scripts\restore-radar-backup.ps1 -VerifyOnly
```

Para voltar ao estado salvo:

```powershell
.\scripts\restore-radar-backup.ps1
```

O script verifica os hashes de todos os arquivos antes de copiar. Restaura os caminhos do manifesto, sem apagar arquivos novos nem alterar o histórico Git. `-WhatIf` permite simular a restauração. O snapshot inclui os demais arquivos do frontend existentes naquele instante; trabalhos posteriores nesses caminhos serão sobrescritos ao restaurar.

O backup está ignorado pelo Git para manter bundles e cópias locais fora dos commits. O script e este guia ficam versionados. Banco de dados e dados do navegador não fazem parte desse backup.
