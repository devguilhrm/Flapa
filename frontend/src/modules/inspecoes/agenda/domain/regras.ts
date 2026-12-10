import { diaAgenda, type Agendamento, type FiltroAgenda } from './dados'

function calendario(dia: string) {
  const data = new Date(`${dia}T12:00:00Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dia) ||
    Number.isNaN(data.getTime()) ||
    data.toISOString().slice(0, 10) !== dia
  )
    throw new Error('Selecione uma data válida para consultar a agenda.')
  return data
}
const iso = (data: Date) => data.toISOString().slice(0, 10)

export function intervaloAgenda(filtro: FiltroAgenda, agora: Date) {
  const inicio = calendario(filtro.periodo === 'data' ? filtro.data : diaAgenda(agora))
  const fim = new Date(inicio)
  if (filtro.periodo === 'semana') {
    inicio.setUTCDate(inicio.getUTCDate() - ((inicio.getUTCDay() + 6) % 7))
    fim.setTime(inicio.getTime())
    fim.setUTCDate(fim.getUTCDate() + 6)
  } else if (filtro.periodo === 'mes') {
    inicio.setUTCDate(1)
    fim.setUTCMonth(fim.getUTCMonth() + 1, 0)
  }
  return { inicio: iso(inicio), fim: iso(fim) }
}

export function resumirAgenda(itens: Agendamento[], filtro: FiltroAgenda, agora: Date) {
  const intervalo = intervaloAgenda(filtro, agora)
  const registros = itens
    .filter((item) => {
      const dia = diaAgenda(new Date(item.programadaPara))
      return (
        dia >= intervalo.inicio &&
        dia <= intervalo.fim &&
        (!filtro.frente || filtro.frente === item.frente)
      )
    })
    .sort((a, b) => a.programadaPara.localeCompare(b.programadaPara) || a.id.localeCompare(b.id))
  const dias =
    Math.round(
      (calendario(intervalo.fim).getTime() - calendario(intervalo.inicio).getTime()) / 86400000,
    ) + 1
  const serie: { rotulo: string; descricao: string; quantidade: number; ids: string[] }[] = []
  if (dias === 1) {
    for (let hora = 0; hora < 24; hora += 4) {
      const itensDaFaixa = registros.filter((item) => {
        const h = Number(
          new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit',
            hourCycle: 'h23',
            timeZone: 'America/Sao_Paulo',
          }).format(new Date(item.programadaPara)),
        )
        return h >= hora && h < hora + 4
      })
      serie.push({
        rotulo: `${String(hora).padStart(2, '0')}h`,
        descricao: `${intervalo.inicio.split('-').reverse().join('/')} · ${String(hora).padStart(2, '0')}h às ${String(hora + 4).padStart(2, '0')}h`,
        quantidade: itensDaFaixa.length,
        ids: itensDaFaixa.map((item) => item.id),
      })
    }
  } else {
    const passo = dias > 7 ? 7 : 1
    for (let indice = 0; indice < dias; indice += passo) {
      const de = calendario(intervalo.inicio)
      de.setUTCDate(de.getUTCDate() + indice)
      const ate = new Date(de)
      ate.setUTCDate(ate.getUTCDate() + Math.min(passo, dias - indice) - 1)
      const itensDaFaixa = registros.filter((item) => {
        const dia = diaAgenda(new Date(item.programadaPara))
        return dia >= iso(de) && dia <= iso(ate)
      })
      serie.push({
        rotulo:
          passo === 1
            ? `${de.getUTCDate()}/${de.getUTCMonth() + 1}`
            : `${de.getUTCDate()} a ${ate.getUTCDate()}`,
        descricao:
          passo === 1
            ? iso(de).split('-').reverse().join('/')
            : `${iso(de).split('-').reverse().join('/')} a ${iso(ate).split('-').reverse().join('/')}`,
        quantidade: itensDaFaixa.length,
        ids: itensDaFaixa.map((item) => item.id),
      })
    }
  }
  return {
    ...intervalo,
    registros,
    serie,
    total: registros.length,
    previstas: registros.filter((i) => i.situacao === 'PENDENTE').length,
    realizadas: registros.filter((i) => i.situacao === 'ATENDIDA').length,
    canceladas: registros.filter((i) => i.situacao === 'CANCELADA').length,
  }
}
