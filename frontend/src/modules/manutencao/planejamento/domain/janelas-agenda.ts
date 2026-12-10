export const janelaPlanejamento = { inicio: 8 * 60, fim: 18 * 60 }

export function minutosDoDia(data: string) {
  return Number(data.slice(11, 13)) * 60 + Number(data.slice(14, 16))
}

export function janelasSemAgendamento(ocupacoes: { inicio: number; duracao: number }[]) {
  let cursor = janelaPlanejamento.inicio
  const janelas: { inicio: number; fim: number }[] = []
  for (const item of [...ocupacoes].sort((a, b) => a.inicio - b.inicio)) {
    const inicio = Math.max(janelaPlanejamento.inicio, item.inicio)
    const fim = Math.min(janelaPlanejamento.fim, item.inicio + item.duracao)
    if (!Number.isFinite(fim) || fim <= cursor || fim <= inicio) continue
    if (inicio > cursor) janelas.push({ inicio: cursor, fim: inicio })
    cursor = fim
  }
  if (cursor < janelaPlanejamento.fim) janelas.push({ inicio: cursor, fim: janelaPlanejamento.fim })
  return janelas
}
