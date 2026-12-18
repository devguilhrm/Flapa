import type { GrupoChecklist, RespostaChecklist } from '../../preenchimento/domain/dados'
import type { DadosExecucaoChecklist } from './dados'
import { consultarRequisitos } from '../../preenchimento/domain/requisitos'
// A edição legada não apresentava justificativa de N/A; a consulta preserva esse requisito.
// Alterar essa diferença exige uma decisão de negócio, além da refatoração.
export function calcularPendencias(
  grupos: GrupoChecklist[],
  respostas: Record<string, RespostaChecklist>,
  contexto: 'consulta' | 'edicao' = 'consulta',
) {
  const requisitos = consultarRequisitos(grupos, respostas, {
    justificarNa: contexto === 'consulta',
    evidencia: 'id',
  })
  const mensagens = {
    resposta: 'Resposta obrigatória não informada.',
    justificativaNa: 'Justifique por que o item não se aplica.',
    observacaoNc: 'Observação obrigatória para não conformidade.',
    evidenciaNc: 'Evidência obrigatória para não conformidade.',
  }
  return Object.fromEntries(
    Object.entries(requisitos).map(([id, codigos]) => [
      id,
      codigos.map((codigo) => mensagens[codigo]),
    ]),
  )
}

const mensagensCentrais: Record<string, string> = {
  RESPONSE_REQUIRED: 'Resposta obrigatória não informada.',
  OBSERVATION_REQUIRED: 'Observação obrigatória para não conformidade.',
  EVIDENCE_REQUIRED: 'Evidência obrigatória para não conformidade.',
  NOT_APPLICABLE_FORBIDDEN: 'Este item não permite a resposta não aplicável.',
  NOT_APPLICABLE_JUSTIFICATION_REQUIRED: 'Justifique com observação ou foto.',
  FINDING_REQUIRED: 'Classifique a anomalia antes de concluir.',
}
/** O servidor continua sendo a origem das pendências dos itens ainda não editados. */
export function pendenciasDaExecucao(
  dados: DadosExecucaoChecklist | null,
  respostas: Record<string, RespostaChecklist>,
  demonstrativo: boolean,
) {
  const locais = calcularPendencias(
    dados?.checklist.grupos ?? [],
    respostas,
    demonstrativo ? 'edicao' : 'consulta',
  )
  if (demonstrativo || dados?.continuidade?.local) return locais
  for (const [item, codigos] of Object.entries(dados?.pendencias ?? {})) {
    if (JSON.stringify(respostas[item]) !== JSON.stringify(dados?.respostas[item])) continue
    locais[item] = [
      ...new Set([
        ...(locais[item] ?? []),
        ...codigos.map(
          (codigo) =>
            mensagensCentrais[codigo] ?? 'Pendência informada pelo servidor. Revise este item.',
        ),
      ]),
    ]
  }
  return locais
}
