[CmdletBinding(SupportsShouldProcess)]
param([switch]$VerifyOnly)

$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$backupRoot = Join-Path $repositoryRoot 'backups/radar-before-details-20261217'
$snapshotRoot = Join-Path $backupRoot 'snapshot'
$manifest = Get-Content -LiteralPath (Join-Path $backupRoot 'manifest.json') -Encoding UTF8 -Raw | ConvertFrom-Json
$repositoryPrefix = $repositoryRoot + [IO.Path]::DirectorySeparatorChar
$snapshotPrefix = $snapshotRoot + [IO.Path]::DirectorySeparatorChar

# Valida todo o snapshot antes de sobrescrever qualquer arquivo.
$restores = foreach ($file in $manifest.files) {
    $source = [IO.Path]::GetFullPath((Join-Path $snapshotRoot $file.path))
    $destination = [IO.Path]::GetFullPath((Join-Path $repositoryRoot $file.path))
    if (-not $source.StartsWith($snapshotPrefix, [StringComparison]::OrdinalIgnoreCase) -or
        -not $destination.StartsWith($repositoryPrefix, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Caminho invalido no manifesto: $($file.path)"
    }
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
        throw "Arquivo ausente no backup: $($file.path)"
    }
    if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ne $file.sha256) {
        throw "Hash divergente no backup: $($file.path)"
    }
    [PSCustomObject]@{ Source = $source; Destination = $destination }
}
if ($VerifyOnly) {
    Write-Output "Backup integro: $($restores.Count) arquivos. Base Git: $($manifest.baseCommit)."
    return
}
foreach ($restore in $restores) {
    if ($PSCmdlet.ShouldProcess($restore.Destination, 'Restaurar arquivo do backup do radar')) {
        New-Item -ItemType Directory -Path (Split-Path $restore.Destination -Parent) -Force | Out-Null
        Copy-Item -LiteralPath $restore.Source -Destination $restore.Destination -Force
    }
}
if ($WhatIfPreference) {
    Write-Output 'Simulacao concluida: nenhum arquivo foi alterado.'
} else {
    Write-Output "Restauracao processada a partir do snapshot de $($manifest.createdAt). O Git nao foi alterado."
}
