import { equipamentos as dadosIniciais } from './dados-exemplo'
import type { RepositorioEquipamentos } from '../domain/contratos'
import type { Equipamento } from '../domain/dados'
import { preencherDatasEntradaFrota } from './datas-entrada-frota'

const chave = 'flapa-equipamentos-v1'
// Preenchimento demonstrativo único: cadastros futuros não recebem datas retroativas.
const chaveDatasEntrada = 'flapa-equipamentos-entrada-frota-v1'

export const repositorioEquipamentosLocal: RepositorioEquipamentos = {
  listar(): Equipamento[] {
    const salvos = localStorage.getItem(chave)
    const itens: unknown = salvos ? JSON.parse(salvos) : structuredClone(dadosIniciais)
    if (!Array.isArray(itens)) throw new Error('Não foi possível ler os equipamentos locais.')
    const equipamentos = itens as Equipamento[]
    if (localStorage.getItem(chaveDatasEntrada) === '1') return equipamentos
    const preenchidos = preencherDatasEntradaFrota(equipamentos)
    localStorage.setItem(chave, JSON.stringify(preenchidos))
    localStorage.setItem(chaveDatasEntrada, '1')
    return preenchidos
  },
  salvar(equipamentos) {
    localStorage.setItem(chave, JSON.stringify(equipamentos))
  },
}
