import type { RegistrarHistoricoEquipamentos, RepositorioEquipamentos } from '../domain/contratos'
import type { Equipamento } from '../domain/dados'
import { buscarEquipamentos, validarEquipamento } from '../domain/regras'

export function criarCadastroEquipamentos(
  repositorio: RepositorioEquipamentos,
  registrarHistorico: RegistrarHistoricoEquipamentos,
  gerarId: () => string,
  agora: () => Date = () => new Date(),
) {
  function listar() {
    const equipamentos = repositorio.listar()
    registrarHistorico(equipamentos)
    return equipamentos
  }

  function salvar(equipamentos: Equipamento[], excluido?: Equipamento) {
    const anteriores = repositorio.listar()
    repositorio.salvar(equipamentos)
    try {
      registrarHistorico(equipamentos, excluido)
    } catch (erro) {
      // Os dois registros locais precisam concordar; não anunciar uma operação sem histórico.
      try {
        repositorio.salvar(anteriores)
      } catch {
        throw new Error(
          'O cadastro foi gravado, mas o histórico falhou e não foi possível restaurar os dados anteriores. Recarregue a frota antes de tentar novamente.',
        )
      }
      throw erro
    }
  }

  function cadastrar(equipamento: Equipamento) {
    salvar([...listar(), equipamento])
  }

  function atualizar(id: string, dados: Partial<Equipamento>) {
    const equipamentos = listar()
    if (!equipamentos.some((item) => item.id === id)) return false
    salvar(equipamentos.map((item) => (item.id === id ? { ...item, ...dados } : item)))
    return true
  }

  return {
    listar,
    buscarPorId: (id: string) => listar().find((item) => item.id === id),
    buscar: (termo: string) => buscarEquipamentos(listar(), termo),
    cadastrar,
    atualizar,
    alterarSituacao: (id: string, ativo: boolean) => atualizar(id, { ativo }),
    excluir(id: string) {
      const equipamentos = listar()
      const excluido = equipamentos.find((item) => item.id === id)
      if (!excluido) return false
      salvar(
        equipamentos.filter((item) => item.id !== id),
        excluido,
      )
      return true
    },
    salvarRascunho(rascunho: Omit<Equipamento, 'id'>, id: string | null) {
      if (
        [rascunho.frota, rascunho.fabricante, rascunho.modelo, rascunho.categoria].some(
          (valor) => !valor.trim(),
        )
      ) {
        throw new Error('Preencha frota, fabricante, modelo e categoria.')
      }
      const existentes = listar()
      const anterior = id ? existentes.find((item) => item.id === id) : undefined
      const equipamento: Equipamento = {
        ...rascunho,
        id: id ?? gerarId(),
        frota: rascunho.frota.trim(),
        fabricante: rascunho.fabricante.trim(),
        modelo: rascunho.modelo.trim(),
        categoria: rascunho.categoria.trim(),
        criadoEm: id ? anterior?.criadoEm : agora().toISOString(),
      }
      const erro = validarEquipamento(equipamento, existentes)
      if (erro) throw new Error(erro)
      if (id) {
        if (!atualizar(id, equipamento))
          throw new Error('Equipamento não encontrado neste dispositivo.')
      } else cadastrar(equipamento)
      return equipamento
    },
  }
}
