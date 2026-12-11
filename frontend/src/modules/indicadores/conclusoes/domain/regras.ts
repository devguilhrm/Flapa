import type {
  AgendamentoConclusoes,
  AnaliseConclusoes,
  DiaConclusoes,
  EquipamentoComNc,
  OcorrenciaConclusoes,
  PontoConclusoes,
  RegistroConclusoes,
} from './dados'

const diaSaoPaulo = (data: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(data)
const emAnalise = new Set(['EM_TRATAMENTO', 'AGUARDANDO_VERIFICACAO', 'RESOLVIDA'])

export function equipamentosComMaisNc(
  registros: RegistroConclusoes[],
  ocorrencias: OcorrenciaConclusoes[],
  frente: string,
  inicio: string,
  fim: string,
): EquipamentoComNc[] {
  const porInspecao = new Map<string, number>()
  for (const caso of ocorrencias)
    porInspecao.set(caso.inspecaoCodigo, (porInspecao.get(caso.inspecaoCodigo) ?? 0) + 1)
  const porFrota = new Map<string, EquipamentoComNc>()
  for (const item of registros) {
    if (item.situacao !== 'CONCLUIDA' || !item.conclusao || (frente && item.frente !== frente))
      continue
    const dia = diaSaoPaulo(item.conclusao)
    if (dia < inicio || dia > fim) continue
    const nc = Math.max(item.respostasConcluidas.nc, porInspecao.get(item.codigo) ?? 0)
    if (!nc) continue
    const atual = porFrota.get(item.frota) ?? {
      frota: item.frota,
      categoria: item.categoria,
      inspecoes: 0,
      nc: 0,
      ultimaConclusao: dia,
    }
    if (!atual.categoria && item.categoria) atual.categoria = item.categoria
    atual.inspecoes += 1
    atual.nc += nc
    if (dia > atual.ultimaConclusao) atual.ultimaConclusao = dia
    porFrota.set(item.frota, atual)
  }
  return [...porFrota.values()].sort(
    (a, b) => b.nc - a.nc || b.inspecoes - a.inspecoes || a.frota.localeCompare(b.frota, 'pt-BR'),
  )
}

export function correcoesNc(
  registros: RegistroConclusoes[],
  ocorrencias: OcorrenciaConclusoes[],
  frente: string,
  inicio: string,
  fim: string,
  categoria: string,
) {
  const selecionadas = registros.filter(
    (item) =>
      item.situacao === 'CONCLUIDA' &&
      item.conclusao &&
      (!frente || item.frente === frente) &&
      (!categoria || item.categoria === categoria) &&
      diaSaoPaulo(item.conclusao) >= inicio &&
      diaSaoPaulo(item.conclusao) <= fim,
  )
  const porInspecao = new Map<string, OcorrenciaConclusoes[]>()
  for (const caso of ocorrencias)
    porInspecao.set(caso.inspecaoCodigo, [...(porInspecao.get(caso.inspecaoCodigo) ?? []), caso])
  const total = selecionadas.reduce(
    (soma, item) =>
      soma + Math.max(item.respostasConcluidas.nc, porInspecao.get(item.codigo)?.length ?? 0),
    0,
  )
  const sanadas = selecionadas.reduce(
    (soma, item) =>
      soma +
      Math.min(
        Math.max(item.respostasConcluidas.nc, porInspecao.get(item.codigo)?.length ?? 0),
        (porInspecao.get(item.codigo) ?? []).filter((caso) => caso.situacao === 'RESOLVIDA').length,
      ),
    0,
  )
  return {
    total,
    sanadas,
    semResolucao: total - sanadas,
    percentual: total ? Math.round((sanadas / total) * 100) : 0,
  }
}

export function analisarConclusoes(
  serie: DiaConclusoes[],
  registros: RegistroConclusoes[],
  ocorrencias: OcorrenciaConclusoes[],
  agendamentos: AgendamentoConclusoes[] | null,
  frente: string,
  agora: Date,
): AnaliseConclusoes {
  const dias = new Set(serie.map((item) => item.dia))
  const registrosDaFrente = registros.filter(
    (item) => item.situacao !== 'RASCUNHO' && (!frente || item.frente === frente),
  )
  const concluidas = registrosDaFrente.filter(
    (item) =>
      item.situacao === 'CONCLUIDA' && item.conclusao && dias.has(diaSaoPaulo(item.conclusao)),
  )
  const casosPorInspecao = new Map<string, OcorrenciaConclusoes[]>()
  for (const caso of ocorrencias)
    casosPorInspecao.set(caso.inspecaoCodigo, [
      ...(casosPorInspecao.get(caso.inspecaoCodigo) ?? []),
      caso,
    ])

  const pendentes = agendamentos?.filter((item) => {
    const programada = new Date(item.programadaPara)
    if (
      item.situacao !== 'PENDENTE' ||
      Number.isNaN(programada.getTime()) ||
      programada >= agora ||
      !dias.has(diaSaoPaulo(programada)) ||
      (frente && item.frente !== frente)
    )
      return false
    return !registrosDaFrente.some(
      (registro) =>
        registro.frota === item.frota &&
        registro.responsavel === item.inspetor &&
        (registro.inicio || registro.conclusao) &&
        diaSaoPaulo((registro.inicio ?? registro.conclusao)!) === diaSaoPaulo(programada),
    )
  })

  const pontos = serie.map((dia) => {
    const doDia = concluidas.filter((item) => diaSaoPaulo(item.conclusao!) === dia.dia)
    const porExecutor = new Map<string, number>()
    for (const item of doDia)
      porExecutor.set(item.responsavel, (porExecutor.get(item.responsavel) ?? 0) + 1)
    const executores = [...porExecutor]
      .map(([nome, quantidade]) => ({ nome, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, 'pt-BR'))
    const comNc = doDia.filter(
      (item) =>
        item.respostasConcluidas.nc > 0 ||
        item.resultado === 'REPROVADA' ||
        (casosPorInspecao.get(item.codigo)?.length ?? 0) > 0,
    ).length
    const ncIdentificadas = doDia.reduce(
      (soma, item) =>
        soma +
        Math.max(item.respostasConcluidas.nc, casosPorInspecao.get(item.codigo)?.length ?? 0),
      0,
    )
    const ncAnalisadas = doDia.reduce((soma, item) => {
      const total = Math.max(
        item.respostasConcluidas.nc,
        casosPorInspecao.get(item.codigo)?.length ?? 0,
      )
      return (
        soma +
        Math.min(
          total,
          (casosPorInspecao.get(item.codigo) ?? []).filter((caso) => emAnalise.has(caso.situacao))
            .length,
        )
      )
    }, 0)
    return {
      ...dia,
      executores,
      comNc,
      ncIdentificadas,
      ncAnalisadas,
      naoExecutadas: pendentes
        ? pendentes.filter((item) => diaSaoPaulo(new Date(item.programadaPara)) === dia.dia).length
        : null,
      taxaAnalise: ncIdentificadas ? Math.round((ncAnalisadas / ncIdentificadas) * 100) : null,
    }
  })
  const soma = (campo: 'valor' | 'comNc' | 'ncIdentificadas' | 'ncAnalisadas') =>
    pontos.reduce((total, item) => total + item[campo], 0)
  const ncIdentificadas = soma('ncIdentificadas')
  const ncAnalisadas = soma('ncAnalisadas')
  return {
    pontos,
    totais: {
      concluidas: soma('valor'),
      naoExecutadas: pendentes?.length ?? null,
      comNc: soma('comNc'),
      ncIdentificadas,
      ncAnalisadas,
      taxaAnalise: ncIdentificadas ? Math.round((ncAnalisadas / ncIdentificadas) * 100) : null,
    },
    agendaIndisponivel: agendamentos === null,
  }
}

export function agruparConclusoes(pontos: PontoConclusoes[]) {
  const tamanho = pontos.length <= 7 ? 1 : pontos.length <= 90 ? 7 : Math.ceil(pontos.length / 12)
  const grupos = []
  for (let indice = 0; indice < pontos.length; indice += tamanho) {
    const dias = pontos.slice(indice, indice + tamanho)
    const porExecutor = new Map<string, number>()
    for (const dia of dias)
      for (const item of dia.executores ?? [])
        porExecutor.set(item.nome, (porExecutor.get(item.nome) ?? 0) + item.quantidade)
    const executores = [...porExecutor]
      .map(([nome, quantidade]) => ({ nome, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, 'pt-BR'))
      .slice(0, 3)
    const soma = (campo: 'valor' | 'comNc' | 'ncIdentificadas' | 'ncAnalisadas') =>
      dias.reduce((total, item) => total + item[campo], 0)
    const ncIdentificadas = soma('ncIdentificadas')
    const ncAnalisadas = soma('ncAnalisadas')
    grupos.push({
      dia: dias[0].dia,
      executores,
      rotulo: dias[0].rotulo,
      intervalo: dias.length === 1 ? dias[0].rotulo : `${dias[0].rotulo} a ${dias.at(-1)!.rotulo}`,
      valor: soma('valor'),
      comNc: soma('comNc'),
      ncIdentificadas,
      ncAnalisadas,
      naoExecutadas: dias.some((item) => item.naoExecutadas === null)
        ? null
        : dias.reduce((total, item) => total + item.naoExecutadas!, 0),
      taxaAnalise: ncIdentificadas ? Math.round((ncAnalisadas / ncIdentificadas) * 100) : null,
    })
  }
  return grupos
}
