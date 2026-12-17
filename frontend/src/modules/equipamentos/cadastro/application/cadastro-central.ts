import type {
  RepositorioCadastroCentral,
  ComandoCadastroEquipamento,
  ReferenciasFrota,
  ConsultaFrota,
} from '../domain/cadastro-central'
import type { FiltrosEquipamentos } from '../domain/filtros'

export function criarCadastroCentral(
  repositorio: RepositorioCadastroCentral,
  contexto: () => { frenteId?: string } | null,
) {
  function frente() {
    const id = contexto()?.frenteId
    if (!id) throw new Error('Selecione uma frente operacional antes de consultar a frota.')
    return id
  }
  return {
    async pesquisar(
      busca: string,
      filtros: FiltrosEquipamentos,
      referencias: ReferenciasFrota,
      signal?: AbortSignal,
    ) {
      const frenteId = frente()
      if (
        filtros.setor &&
        !referencias.frentes.some((item) => item.id === frenteId && item.nome === filtros.setor)
      )
        return []
      const consulta: ConsultaFrota = {}
      if (busca.trim()) consulta.q = busca.trim()
      if (filtros.frota) consulta.fleetNumber = filtros.frota
      if (filtros.placa) consulta.licensePlate = filtros.placa
      if (filtros.finalPlaca) consulta.plateEnding = filtros.finalPlaca
      if (filtros.patrimonio) consulta.assetNumber = filtros.patrimonio
      if (filtros.situacao !== 'todos') consulta.active = String(filtros.situacao === 'ativos')
      for (const [campo, colecao, parametro] of [
        ['modelo', 'modelos', 'modelId'],
        ['fabricante', 'fabricantes', 'manufacturerId'],
        ['categoria', 'categorias', 'categoryId'],
      ] as const) {
        if (!filtros[campo]) continue
        const referencia =
          referencias[colecao].find((item) => item.id === filtros[campo]) ??
          referencias[colecao].find((item) => item.nome === filtros[campo])
        if (!referencia) return []
        consulta[parametro] = referencia.id
      }
      return repositorio.listar(frenteId, signal, consulta)
    },
    async cadastrarReferencia(
      tipo: 'manufacturers' | 'categories' | 'models',
      id: string,
      nome: string,
      fabricanteId?: string,
      categoriaId?: string,
    ) {
      if (!nome.trim() || (tipo === 'models' && (!fabricanteId || !categoriaId)))
        throw new Error('Informe nome e referências obrigatórias.')
      await repositorio.cadastrarReferencia(tipo, id, nome.trim(), fabricanteId, categoriaId)
    },
    async consultar(signal?: AbortSignal) {
      const [equipamentos, referencias] = await Promise.all([
        repositorio.listar(frente(), signal),
        repositorio.referencias(signal),
      ])
      return { equipamentos, referencias }
    },
    async salvar(comando: ComandoCadastroEquipamento) {
      if (!comando.frota.trim() || !comando.modeloId || !comando.frenteId)
        throw new Error('Informe frota, modelo e frente.')
      if (comando.versao === undefined) await repositorio.criar(comando)
      else await repositorio.editar(comando)
    },
    consultarMedidores: repositorio.consultarMedidores,
    salvarMedidores: repositorio.salvarMedidores,
    historico: repositorio.historico,
    transferir: repositorio.transferir,
    alterarSituacao: repositorio.situacao,
    declararEstado: repositorio.declararEstado,
  }
}
