import type { RepositorioInspecoesRascunho } from '../domain/contratos'

export function criarConsultaInspecaoRascunho(
  repositorio: RepositorioInspecoesRascunho,
  frente: () => string | undefined,
) {
  return async () => {
    const frenteId = frente()
    if (!frenteId) throw new Error('Selecione uma frente operacional antes de retomar a inspeção.')
    const inspecoes = await repositorio.listar(frenteId)
    const rascunho = inspecoes.find((item) => item.statusRevisao === 'RASCUNHO')
    if (!rascunho)
      throw new Error(
        'Não há inspeção em rascunho na API. Inicie uma inspeção antes de preencher o checklist.',
      )
    return rascunho.id
  }
}
