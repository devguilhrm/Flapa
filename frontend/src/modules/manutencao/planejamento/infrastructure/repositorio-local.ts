import type { RepositorioOrdens } from '../domain/contratos'
import type { OrdemManutencao } from '../domain/dados'

const chave = 'flapa-manutencao-ordens-v1'

function ordemValida(valor: unknown): valor is OrdemManutencao {
  if (!valor || typeof valor !== 'object') return false
  const ordem = valor as Record<string, unknown>
  return (
    ['id', 'mantenedorId', 'equipamento', 'atividade', 'inicio', 'fim'].every(
      (campo) => typeof ordem[campo] === 'string',
    ) && ordem.origem === 'local'
  )
}

export const repositorioOrdensLocal: RepositorioOrdens = {
  listar() {
    const bruto = localStorage.getItem(chave)
    if (!bruto) return []
    const dados: unknown = JSON.parse(bruto)
    if (!Array.isArray(dados) || !dados.every(ordemValida))
      throw new Error('Os dados de manutenção deste dispositivo estão inválidos.')
    return dados
  },
  salvar(ordens) {
    localStorage.setItem(chave, JSON.stringify(ordens))
  },
}
