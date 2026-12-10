/** Datas legadas são interpretadas somente quando incluem data ou Hoje/Ontem. */
export function interpretarData(valor: string, agora = new Date()): Date | undefined {
  if (!valor || valor === 'A definir') return
  const relativa = /^(Hoje|Ontem),?\s*(\d{1,2}):(\d{2})$/.exec(valor)
  if (relativa) {
    const dia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora)
    const data = new Date(`${dia}T${relativa[2].padStart(2, '0')}:${relativa[3]}:00-03:00`)
    if (relativa[1] === 'Ontem') data.setUTCDate(data.getUTCDate() - 1)
    return data
  }
  const brasileira = /^(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}):(\d{2})$/.exec(valor)
  if (!brasileira && !/^\d{4}-\d{2}-\d{2}T/.test(valor)) return
  const data = new Date(
    brasileira
      ? `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}T${brasileira[4]}:${brasileira[5]}:00-03:00`
      : valor,
  )
  return Number.isNaN(data.getTime()) ? undefined : data
}

export function diaLocal(data: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(data)
}
