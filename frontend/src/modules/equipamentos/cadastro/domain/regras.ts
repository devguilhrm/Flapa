import type { Equipamento } from './dados'

export function buscarEquipamentos(equipamentos: Equipamento[], termo: string): Equipamento[] {
  const pesquisa = termo.trim().toLocaleLowerCase('pt-BR')
  return equipamentos.filter((equipamento) =>
    [
      equipamento.frota,
      equipamento.patrimonio,
      equipamento.placa,

      equipamento.numeroSerie,
      equipamento.modelo,
      equipamento.fabricante,
      equipamento.categoria,
      equipamento.frenteAtual,

      equipamento.numero_serie,
      equipamento.numeroSerie,
      equipamento.fabricante,
      equipamento.modelo,
      equipamento.categoria,
      equipamento.frenteAtual,
      equipamento.modelo_id,
      equipamento.frente_atual_id,
    ].some((valor) => valor?.toLocaleLowerCase('pt-BR').includes(pesquisa)),
  )
}

export function validarEquipamento(
  candidato: Equipamento,
  existentes: Equipamento[],
): string | null {
  const outros = existentes.filter((item) => item.id !== candidato.id)
  const frota = candidato.frota.trim().toLocaleLowerCase('pt-BR')

  if (outros.some((item) => item.frota.toLocaleLowerCase('pt-BR') === frota)) {
    return 'Já existe um equipamento com esse número de frota.'
  }

  const placa = candidato.placa?.trim().toUpperCase()
  if (placa && outros.some((item) => item.placa?.toUpperCase() === placa)) {
    return 'Essa placa já está cadastrada.'
  }

  return null
}
