import type { FonteConfiabilidade } from '../domain/contratos'
import { calcularConfiabilidade } from '../domain/confiabilidade'

export function criarConsultaConfiabilidade(fonte: FonteConfiabilidade) {
  return (equipamento = '') => {
    const todos = fonte.listar()
    const equipamentos = [...new Set(todos.map((registro) => registro.equipamento))].sort((a, b) =>
      a.localeCompare(b, 'pt-BR'),
    )
    const selecionados = equipamento
      ? todos.filter((registro) => registro.equipamento === equipamento)
      : todos
    const periodos = [...new Set(todos.map((registro) => registro.periodo))].sort()
    return {
      equipamentos,
      total: calcularConfiabilidade(selecionados),
      serie: periodos.map((periodo) => ({
        periodo,
        ...calcularConfiabilidade(selecionados.filter((registro) => registro.periodo === periodo)),
      })),
    }
  }
}
