import type {
  RepositorioCadastroCentral,
  ComandoCadastroEquipamento,
} from '../domain/cadastro-central'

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
    historico: repositorio.historico,
    transferir: repositorio.transferir,
    alterarSituacao: repositorio.situacao,
  }
}
