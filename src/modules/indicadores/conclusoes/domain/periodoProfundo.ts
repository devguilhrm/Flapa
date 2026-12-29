export type AtalhoProfundo =
  | 'hoje'
  | 'ontem'
  | 'semana'
  | 'mes'
  | 'bimestre'
  | 'trimestre'
  | 'semestre'
  | 'personalizado'

const iso = (data: Date) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`

export function intervaloProfundo(
  tipo: AtalhoProfundo,
  agora: Date,
  personalizado?: { inicio: string; fim: string },
) {
  const fim = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  const inicio = new Date(fim)
  if (tipo === 'personalizado' && personalizado) return personalizado
  if (tipo === 'ontem') {
    inicio.setDate(inicio.getDate() - 1)
    fim.setDate(fim.getDate() - 1)
  }
  if (tipo === 'semana') inicio.setDate(inicio.getDate() - 6)
  if (tipo === 'mes') inicio.setDate(1)
  if (tipo === 'bimestre') inicio.setMonth(Math.floor(agora.getMonth() / 2) * 2, 1)
  if (tipo === 'trimestre') inicio.setMonth(Math.floor(agora.getMonth() / 3) * 3, 1)
  if (tipo === 'semestre') inicio.setMonth(Math.floor(agora.getMonth() / 6) * 6, 1)
  return { inicio: iso(inicio), fim: iso(fim) }
}
