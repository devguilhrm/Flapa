import type { Inspecao } from '../../models/inspecoesModel'
import { inspecoes as dadosIniciais } from '../../data/inspecoes'

let inspecoes: Inspecao[] = [...dadosIniciais]

export const inspecoesService = {
  // Lista todas as inspeções
  listar(): Inspecao[] {
    return [...inspecoes]
  },

  // Busca uma inspeção pelo ID
  buscarPorId(id: string): Inspecao | undefined {
    return inspecoes.find((inspecao) => inspecao.id === id)
  },

  // Pesquisa inspeções por equipamento ou inspetor
  buscar(termo: string): Inspecao[] {
    const pesquisa = termo.trim().toLocaleLowerCase('pt-BR')

    if (!pesquisa) return [...inspecoes]
    return inspecoes.filter((inspecao) => {
      const campos = [
        inspecao.frota,
        inspecao.equipamento,
        inspecao.categoria,
        inspecao.inspetor,
        inspecao.modeloChecklist,
        inspecao.status,
        inspecao.resultado,
      ]

      return campos.some((valor) => valor?.toLocaleLowerCase('pt-BR').includes(pesquisa))
    })
  },

  // Filtra inspeções por status
  listarPorStatus(status: Inspecao['status']): Inspecao[] {
    return inspecoes.filter((inspecao) => inspecao.status === status)
  },

  // Cadastra uma nova inspeção
  cadastrar(novaInspecao: Inspecao): void {
    inspecoes = [...inspecoes, novaInspecao]
  },

  // Atualiza os dados de uma inspeção
  atualizar(id: string, dados: Partial<Inspecao>): boolean {
    if (!inspecoes.some((inspecao) => inspecao.id === id)) {
      return false
    }

    inspecoes = inspecoes.map((inspecao) =>
      inspecao.id === id ? { ...inspecao, ...dados } : inspecao,
    )

    return true
  },

  // Remove uma inspeção
  excluir(id: string): boolean {
    if (!inspecoes.some((inspecao) => inspecao.id === id)) {
      return false
    }

    inspecoes = inspecoes.filter((inspecao) => inspecao.id !== id)

    return true
  },
}
