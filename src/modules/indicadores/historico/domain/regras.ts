import { diaBrasil, type Evento, type FiltroHistorico, type Observacao } from './dados'

export function registrarObservacoes(
  eventos: Evento[],
  observacoes: Observacao[],
  agora: Date,
): Evento[] {
  const novos = [...eventos]
  for (const item of observacoes) {
    const anterior = [...novos]
      .reverse()
      .find((evento) => evento.id === item.id && evento.entidade === item.entidade)
    if (
      !anterior ||
      Object.entries(item).some(([chave, valor]) => {
        // Enriquecer o último registro antigo não representa uma alteração de cadastro.
        if (chave === 'cadastroJson' && anterior.cadastroJson === undefined) return false
        return anterior[chave as keyof Observacao] !== valor
      })
    ) {
      novos.push({ ...item, quando: agora.toISOString(), inicial: !anterior })
    } else if (!anterior.cadastroJson && item.cadastroJson) {
      novos[novos.indexOf(anterior)] = { ...anterior, cadastroJson: item.cadastroJson }
    }
  }
  return novos
}

export function consultarEventos(eventos: Evento[], filtro: FiltroHistorico) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(filtro.inicio) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(filtro.fim) ||
    filtro.inicio > filtro.fim
  ) {
    throw new Error('Informe um intervalo válido. O término deve ser igual ou posterior ao início.')
  }
  const corresponde = (e: Evento) =>
    (!filtro.frente || e.frente === filtro.frente) &&
    (!filtro.equipamentoId || e.equipamentoId === filtro.equipamentoId) &&
    (!filtro.categoria || e.categoria === filtro.categoria) &&
    (e.entidade === 'equipamento' || !filtro.tipo || e.tipo === filtro.tipo)
  const grupos = new Map<string, Evento[]>()
  for (const evento of eventos) {
    const chave = `${evento.entidade}:${evento.id}`
    grupos.set(chave, [...(grupos.get(chave) ?? []), evento])
  }
  const pendentes: Evento[] = [],
    inativos: Evento[] = [],
    sanadas: Evento[] = []
  for (const grupo of grupos.values()) {
    grupo.sort((a, b) => a.quando.localeCompare(b.quando))
    grupo.forEach((evento, i) => {
      const dia = diaBrasil(new Date(evento.quando))
      const proximo = grupo[i + 1]
      const sobrepoe =
        dia <= filtro.fim && (!proximo || diaBrasil(new Date(proximo.quando)) >= filtro.inicio)
      if (!corresponde(evento)) return
      if (evento.entidade === 'equipamento' && evento.situacao === 'INATIVO' && sobrepoe)
        inativos.push(evento)
      if (
        evento.entidade === 'nc' &&
        !['RESOLVIDA', 'EXCLUIDA'].includes(evento.situacao) &&
        sobrepoe
      )
        pendentes.push(evento)
      if (
        evento.entidade === 'nc' &&
        evento.situacao === 'RESOLVIDA' &&
        !evento.inicial &&
        grupo[i - 1]?.situacao !== 'RESOLVIDA' &&
        dia >= filtro.inicio &&
        dia <= filtro.fim
      )
        sanadas.push(evento)
    })
  }
  const unicos = (itens: Evento[], equipamento = false) => [
    ...new Map(itens.map((item) => [equipamento ? item.equipamentoId : item.id, item])).values(),
  ]
  return {
    pendentes: unicos(pendentes),
    equipamentosNc: unicos(pendentes, true),
    inativos: unicos(inativos, true),
    sanadas: unicos(sanadas),
  }
}
