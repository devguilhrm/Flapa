import type { ConsultaTratamento, RepositorioTratamentoCentral } from '../domain/contratos'
export function criarTratamentoCentral<Arquivo>(
  repositorio: RepositorioTratamentoCentral<Arquivo>,
  contexto: () => { frenteId?: string; id?: string } | null,
) {
  function frente() {
    const id = contexto()?.frenteId
    if (!id) throw new Error('Selecione uma frente operacional.')
    return id
  }
  return {
    async listar(signal?: AbortSignal, consulta?: ConsultaTratamento) {
      return repositorio.listar(frente(), signal, consulta)
    },
    async atribuidas(signal?: AbortSignal) {
      const id = contexto()?.id
      if (!id) throw new Error('Selecione um usuário operacional.')
      const itens = await repositorio.listar(frente(), signal, { responsibleId: id })
      return itens.filter((item) => !['RESOLVIDA', 'CANCELADA'].includes(item.situacao))
    },
    async responsaveis(signal?: AbortSignal) {
      return repositorio.responsaveis(frente(), signal)
    },
    candidatas: repositorio.candidatas,
    vincular: repositorio.vincular,
    obter: repositorio.obter,
    evidencia: repositorio.evidencia,
    atribuir: repositorio.atribuir,
    submeter: repositorio.submeter,
    decidir: repositorio.decidir,
  }
}
