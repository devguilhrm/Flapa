import type { RepositorioInspecoesRascunho } from '../domain/contratos'

export function criarConsultaInspecaoRascunho(repositorio: RepositorioInspecoesRascunho) {
  return async () => {
    const inspecoes = await repositorio.listar()
    const rascunho = inspecoes.find((item) => item.statusRevisao === 'RASCUNHO')
    if (!rascunho)
      throw new Error(
        'Não há inspeção em rascunho na API. Inicie uma inspeção antes de preencher o checklist.',
      )
    return rascunho.id
  }
}
