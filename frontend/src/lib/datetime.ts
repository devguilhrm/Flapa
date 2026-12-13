/** Converte uma data/hora de parede para um instante, sem depender do fuso do navegador. */
export function instanteNoFuso(valor: string, fuso = 'America/Recife'): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor))
    throw new Error('Informe data e horário válidos.')
  const parede = Date.parse(`${valor}:00Z`)
  if (!Number.isFinite(parede) || new Date(parede).toISOString().slice(0, 16) !== valor)
    throw new Error('Informe data e horário válidos.')
  const formatador = new Intl.DateTimeFormat('sv-SE', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  let instante = parede
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const partes = Object.fromEntries(
      formatador.formatToParts(instante).map((parte) => [parte.type, parte.value]),
    )
    const observado = Date.UTC(
      Number(partes.year),
      Number(partes.month) - 1,
      Number(partes.day),
      Number(partes.hour),
      Number(partes.minute),
      Number(partes.second),
    )
    const diferenca = parede - observado
    if (!diferenca) return new Date(instante).toISOString()
    instante += diferenca
  }
  throw new Error('O horário não existe no fuso selecionado.')
}
