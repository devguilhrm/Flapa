import type { AgendamentoPanorama, AvisoPanorama, InspecaoPanorama } from './dados'

export function montarPanorama(
  registros: InspecaoPanorama[],
  agenda: AgendamentoPanorama[],
  frente: string,
): AvisoPanorama[] {
  const daFrente = (item: { frente: string }) => !frente || item.frente === frente
  const agendadas: AvisoPanorama[] = agenda
    .filter((item) => daFrente(item) && item.situacao === 'PENDENTE')
    .map((item) => ({
      id: `agenda-${item.id}`,
      tipo: 'AGENDADA',
      frota: item.frota,
      tecnico: item.inspetor,
      quando: new Date(item.programadaPara),
      frente: item.frente,
      exemplo: false,
    }))
  const inspecoes: AvisoPanorama[] = registros
    .filter(
      (item) =>
        daFrente(item) &&
        ['EM_ANDAMENTO', 'CONCLUIDA', 'AGUARDANDO_VALIDACAO'].includes(item.situacao),
    )
    .map((item) => ({
      id: `inspecao-${item.id}`,
      tipo: item.situacao === 'EM_ANDAMENTO' ? 'EM_EXECUCAO' : 'FINALIZADA',
      frota: item.frota,
      tecnico: item.responsavel,
      quando: item.situacao === 'EM_ANDAMENTO' ? item.inicio : (item.conclusao ?? item.inicio),
      frente: item.frente,
      exemplo: !!item.exemplo,
      codigo: item.id === 'campo-local' ? undefined : item.codigo,
      validacaoPendente: item.situacao === 'AGUARDANDO_VALIDACAO',
    }))
  return [...agendadas, ...inspecoes].sort(
    (a, b) =>
      (b.quando?.getTime() ?? -Infinity) - (a.quando?.getTime() ?? -Infinity) ||
      a.id.localeCompare(b.id),
  )
}
