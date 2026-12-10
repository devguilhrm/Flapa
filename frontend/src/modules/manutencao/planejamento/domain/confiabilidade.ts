import type { IndicadoresConfiabilidade, RegistroConfiabilidade } from './dados'

export function calcularConfiabilidade(
  registros: RegistroConfiabilidade[],
): IndicadoresConfiabilidade {
  const totais = registros.reduce(
    (atual, registro) => {
      if (
        !Number.isFinite(registro.horasOperacao) ||
        !Number.isFinite(registro.horasReparo) ||
        registro.horasOperacao < 0 ||
        registro.horasReparo < 0 ||
        !Number.isInteger(registro.falhasResolvidas) ||
        registro.falhasResolvidas < 0
      ) {
        throw new Error('A amostra de confiabilidade contém horas ou falhas inválidas.')
      }
      atual.horasOperacao += registro.horasOperacao
      atual.horasReparo += registro.horasReparo
      atual.falhasResolvidas += registro.falhasResolvidas
      return atual
    },
    { horasOperacao: 0, horasReparo: 0, falhasResolvidas: 0 },
  )

  const { horasOperacao, horasReparo, falhasResolvidas } = totais
  return {
    ...totais,
    mtbf: falhasResolvidas ? horasOperacao / falhasResolvidas : null,
    mttr: falhasResolvidas ? horasReparo / falhasResolvidas : null,
    disponibilidade:
      horasOperacao + horasReparo ? (horasOperacao / (horasOperacao + horasReparo)) * 100 : null,
  }
}
