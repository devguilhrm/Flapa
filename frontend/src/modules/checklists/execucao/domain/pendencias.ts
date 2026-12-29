import type { GrupoChecklist, RespostaChecklist } from '../../preenchimento/domain/dados'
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
