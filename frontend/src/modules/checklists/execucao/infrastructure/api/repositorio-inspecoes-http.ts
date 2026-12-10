import { requisitarApi } from '../../../../../lib/api'
import type { RepositorioInspecoesRascunho } from '../../domain/contratos'

type InspecaoApi = { id: string; revisao_atual: { status: string } | null }

export const repositorioInspecoesRascunhoHttp: RepositorioInspecoesRascunho = {
  async listar() {
    const pagina = await requisitarApi<{ results: InspecaoApi[] }>('inspecoes/')
    return pagina.results.map((item) => ({
      id: item.id,
      statusRevisao: item.revisao_atual?.status ?? null,
    }))
  },
}
