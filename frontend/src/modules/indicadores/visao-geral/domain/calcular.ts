import type { DadosHome } from './dados'
import { diaLocal } from './datas'

export function calcularHome(
  dados: DadosHome,
  frente: string,
  dias: number,
  agora = new Date(),
  intervalo?: { inicio: string; fim: string },
) {
  const fim = new Date(`${intervalo?.fim || diaLocal(agora)}T12:00:00-03:00`)
  const inicio = new Date(fim)
  inicio.setDate(inicio.getDate() - dias + 1)
  if (intervalo) inicio.setTime(new Date(`${intervalo.inicio}T12:00:00-03:00`).getTime())
  const quantidadeDias = Math.round((fim.getTime() - inicio.getTime()) / 86400000) + 1
  const dentroDoPeriodo = (data?: Date) =>
    !!data && diaLocal(data) >= diaLocal(inicio) && diaLocal(data) <= diaLocal(fim)
  const daFrente = (item: { frente: string }) => !frente || item.frente === frente
  const registros = dados.registros.filter((item) => item.situacao !== 'RASCUNHO' && daFrente(item))
  const periodo = registros.filter((item) => dentroDoPeriodo(item.conclusao ?? item.inicio))
  const concluidas = registros.filter(
    (item) => item.situacao === 'CONCLUIDA' && dentroDoPeriodo(item.conclusao),
  )
  const prioridades = dados.ocorrencias
    .filter((item) => daFrente(item) && item.situacao !== 'RESOLVIDA')
    .sort((a, b) => {
      const peso = { CRITICA: 4, ALTA: 3, MEDIA: 2, BAIXA: 1 }
      return (
        peso[b.criticidade] - peso[a.criticidade] ||
        (a.prazoData?.getTime() ?? Infinity) - (b.prazoData?.getTime() ?? Infinity)
      )
    })
  const serie = Array.from({ length: quantidadeDias }, (_, indice) => {
    const data = new Date(inicio)
    data.setDate(data.getDate() + indice)
    return {
      dia: diaLocal(data),
      rotulo: new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'America/Sao_Paulo',
      }).format(data),
      valor: concluidas.filter((item) => diaLocal(item.conclusao!) === diaLocal(data)).length,
    }
  })
  const conforme = concluidas.reduce((total, item) => total + item.respostasConcluidas.conforme, 0)
  const nc = concluidas.reduce((total, item) => total + item.respostasConcluidas.nc, 0)
  return {
    registros,
    periodo,
    concluidas,
    prioridades,
    serie,
    conforme,
    nc,
    conformidade: conforme + nc ? Math.round((conforme / (conforme + nc)) * 100) : null,
    emAndamento: registros.filter((item) => item.situacao === 'EM_ANDAMENTO'),
    criticas: prioridades.filter((item) => item.criticidade === 'CRITICA'),
    atrasadas: prioridades.filter((item) => item.prazoData && item.prazoData < agora),
    envio: registros.filter(
      (item) => item.origem === 'CAMPO_DEMO' && item.situacao === 'CONCLUIDA',
    ),
    equipamentos: dados.equipamentos.filter(
      (item) => !frente || (item.frenteAtual ?? 'Sem frente') === frente,
    ),
  }
}
