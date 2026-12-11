import type { GrupoChecklist, RespostaChecklist } from './dados'
import { consultarRequisitos } from './requisitos'
export function consultarPendencias(
  grupos: GrupoChecklist[],
  respostas: Record<string, RespostaChecklist>,
  demonstrativo: boolean,
) {
  const requisitos = consultarRequisitos(grupos, respostas, {
    justificarNa: true,
    evidencia: demonstrativo ? 'nome' : 'id',
  })
  const mensagens = {
    resposta: 'Selecione uma resposta.',
    justificativaNa: 'Justifique por que o item não se aplica.',
    observacaoNc: 'Descreva o problema encontrado.',
    evidenciaNc: demonstrativo
      ? 'Selecione uma referência de evidência.'
      : 'Anexe a evidência obrigatória.',
  }
  return Object.fromEntries(
    Object.entries(requisitos).map(([id, codigos]) => [
      id,
      codigos.map((codigo) => mensagens[codigo]),
    ]),
  )
}
