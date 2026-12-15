import type { Equipamento } from './dados'

export type SituacaoEquipamento = 'todos' | 'ativos' | 'inativos'
export type FiltrosEquipamentos = {
  frota: string
  placa: string
  finalPlaca: string
  patrimonio: string
  modelo: string
  fabricante: string
  categoria: string
  setor: string
  situacao: SituacaoEquipamento
  inicio: string
  fim: string
}

export const filtrosVazios: FiltrosEquipamentos = {
  frota: '',
  placa: '',
  finalPlaca: '',
  patrimonio: '',
  modelo: '',
  fabricante: '',
  categoria: '',
  setor: '',
  situacao: 'todos',
  inicio: '',
  fim: '',
}
export const setorNaoInformado = '__sem_frente__'

const normalizar = (valor?: string | null) => valor?.trim().toLocaleLowerCase('pt-BR') ?? ''
const normalizarPlaca = (valor?: string | null) => normalizar(valor).replace(/[^a-z0-9]/g, '')

function dataValida(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const data = new Date(`${valor}T12:00:00Z`)
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor
}

export function validarPeriodoEventos(inicio: string, fim: string): string {
  if ((inicio && !dataValida(inicio)) || (fim && !dataValida(fim)))
    return 'Informe datas válidas para o período.'
  if (inicio && fim && inicio > fim)
    return 'A data inicial deve ser anterior ou igual à data final.'
  return ''
}

export function filtrarEquipamentos(
  equipamentos: Equipamento[],
  filtros: FiltrosEquipamentos,
): Equipamento[] {
  return equipamentos.filter((item) => {
    const campos = [
      [filtros.frota, item.frota],
      [filtros.patrimonio, item.patrimonio],
    ]
    if (campos.some(([criterio, valor]) => criterio && normalizar(criterio) !== normalizar(valor)))
      return false
    if (
      [
        [filtros.modelo, item.modelo_id, item.modelo],
        [filtros.fabricante, item.fabricante_id, item.fabricante],
        [filtros.categoria, item.categoria_id, item.categoria],
      ].some(
        ([criterio, id, nome]) =>
          criterio && criterio !== id && normalizar(criterio) !== normalizar(nome),
      )
    )
      return false
    if (filtros.placa && normalizarPlaca(filtros.placa) !== normalizarPlaca(item.placa))
      return false
    if (filtros.finalPlaca && normalizarPlaca(item.placa).slice(-1) !== filtros.finalPlaca)
      return false
    if (filtros.setor === setorNaoInformado && normalizar(item.frenteAtual)) return false
    if (
      filtros.setor &&
      filtros.setor !== setorNaoInformado &&
      normalizar(filtros.setor) !== normalizar(item.frenteAtual)
    )
      return false
    if (filtros.situacao !== 'todos' && item.ativo !== (filtros.situacao === 'ativos')) return false
    return true
  })
}

export function obterOpcoesFiltros(equipamentos: Equipamento[]) {
  function valores(extrair: (item: Equipamento) => string | null | undefined) {
    const unicos = new Map<string, string>()
    for (const item of equipamentos) {
      const valor = extrair(item)?.trim()
      if (valor) unicos.set(normalizar(valor), valor)
    }
    return [...unicos.values()].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
  }
  return {
    frota: valores((item) => item.frota),
    placa: valores((item) => item.placa),
    finalPlaca: valores((item) => normalizarPlaca(item.placa).match(/\d$/)?.[0]),
    patrimonio: valores((item) => item.patrimonio),
    modelo: valores((item) => item.modelo),
    fabricante: valores((item) => item.fabricante),
    categoria: valores((item) => item.categoria),
    setor: valores((item) => item.frenteAtual),
    temSemSetor: equipamentos.some((item) => !normalizar(item.frenteAtual)),
  }
}

export function contarFiltros(filtros: FiltrosEquipamentos): number {
  const campos = [
    'frota',
    'placa',
    'finalPlaca',
    'patrimonio',
    'modelo',
    'fabricante',
    'categoria',
    'setor',
  ] as const
  return (
    campos.filter((campo) => filtros[campo]).length +
    Number(filtros.situacao !== 'todos') +
    Number(Boolean(filtros.inicio || filtros.fim))
  )
}
