import type { EventoFrota, PeriodoCalendario, VisualizacaoCalendario } from './dados'

const formatoDiaBrasil = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' })
export const diaBrasil = (data: Date) => formatoDiaBrasil.format(data)
export const dataCalendario = (dia: string) => new Date(`${dia}T12:00:00Z`)
export function somarDias(dia: string, quantidade: number): string {
  const data = dataCalendario(dia)
  data.setUTCDate(data.getUTCDate() + quantidade)
  return data.toISOString().slice(0, 10)
}

export function periodoVisivel(
  referencia: string,
  visualizacao: VisualizacaoCalendario,
): PeriodoCalendario {
  const data = dataCalendario(referencia)
  const ano = data.getUTCFullYear()
  const mes = data.getUTCMonth()
  if (visualizacao === 'ano') return { inicio: `${ano}-01-01`, fim: `${ano}-12-31` }
  if (visualizacao === 'semana') {
    const inicio = somarDias(referencia, -((data.getUTCDay() + 6) % 7))
    return { inicio, fim: somarDias(inicio, 6) }
  }
  return {
    inicio: `${ano}-${String(mes + 1).padStart(2, '0')}-01`,
    fim: new Date(Date.UTC(ano, mes + 1, 0, 12)).toISOString().slice(0, 10),
  }
}

export function diasDoMes(referencia: string): string[] {
  const mes = periodoVisivel(referencia, 'mes')
  const inicio = periodoVisivel(mes.inicio, 'semana').inicio
  const quantidade =
    Math.ceil(
      (((dataCalendario(mes.inicio).getUTCDay() + 6) % 7) + Number(mes.fim.slice(-2))) / 7,
    ) * 7
  return Array.from({ length: quantidade }, (_, indice) => somarDias(inicio, indice))
}

export function moverCalendario(
  referencia: string,
  visualizacao: VisualizacaoCalendario,
  direcao: number,
): string {
  if (visualizacao === 'semana') return somarDias(referencia, direcao * 7)
  const data = dataCalendario(referencia)
  return new Date(
    Date.UTC(
      data.getUTCFullYear() + (visualizacao === 'ano' ? direcao : 0),
      data.getUTCMonth() + (visualizacao === 'mes' ? direcao : 0),
      1,
      12,
    ),
  )
    .toISOString()
    .slice(0, 10)
}

export function eventoNoDia(evento: EventoFrota, dia: string): boolean {
  const inicio = diaBrasil(new Date(evento.inicio))
  const fim = evento.fim ? diaBrasil(new Date(evento.fim)) : inicio
  return inicio <= dia && fim >= dia
}

export function resumirEventos(
  eventos: EventoFrota[],
  oficinaDisponivel: boolean,
  periodo: PeriodoCalendario,
) {
  const contar = (tipo: EventoFrota['tipo']) =>
    eventos.filter((evento) => evento.tipo === tipo).length
  const diasOficina = new Set<string>()
  if (oficinaDisponivel)
    for (const evento of eventos.filter((item) => item.tipo === 'oficina')) {
      const inicio = diaBrasil(new Date(evento.inicio))
      const fim = diaBrasil(new Date(evento.fim ?? evento.inicio))
      for (
        let dia = inicio > periodo.inicio ? inicio : periodo.inicio;
        dia <= fim && dia <= periodo.fim;
        dia = somarDias(dia, 1)
      )
        diasOficina.add(`${evento.equipamento.id}:${dia}`)
    }
  return {
    adicionados: contar('adicionado'),
    alteracoes: contar('alterado'),
    excluidos: contar('excluido'),
    inspecoes: contar('inspecao'),
    agendamentos: contar('agendamento'),
    manutencoes: oficinaDisponivel ? contar('oficina') : null,
    diasOficina: oficinaDisponivel ? diasOficina.size : null,
  }
}
