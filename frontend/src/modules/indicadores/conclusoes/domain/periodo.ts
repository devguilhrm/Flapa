export type TipoPeriodoConclusoes = {
  tipo: '7' | '30' | '90' | 'mes' | 'personalizado'
  inicio?: string
  fim?: string
}

const dia = (data: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(data)

export function periodoConclusoesAtual(valor: TipoPeriodoConclusoes, agora: Date) {
  const fim = dia(agora)
  if (valor.tipo === 'personalizado' && valor.inicio && valor.fim)
    return { inicio: valor.inicio, fim: valor.fim }
  if (valor.tipo === 'mes') return { inicio: `${fim.slice(0, 7)}-01`, fim }
  const inicio = new Date(`${fim}T12:00:00-03:00`)
  inicio.setDate(inicio.getDate() - Number(valor.tipo) + 1)
  return { inicio: dia(inicio), fim }
}

export function periodoValido(valor: TipoPeriodoConclusoes | null): valor is TipoPeriodoConclusoes {
  return (
    !!valor &&
    ['7', '30', '90', 'mes', 'personalizado'].includes(valor.tipo) &&
    (valor.tipo !== 'personalizado' || !!(valor.inicio && valor.fim && valor.inicio <= valor.fim))
  )
}
