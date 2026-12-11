import type { CondicaoResposta, GrupoChecklist, RespostaChecklist } from './dados'
export function estadoGrupo(grupo: GrupoChecklist, respostas: Record<string, RespostaChecklist>) {
  const condicoes = grupo.itens
    .map((item) => respostas[item.id]?.condicao)
    .filter((condicao): condicao is CondicaoResposta => Boolean(condicao))
  if (!condicoes.length) return 'pendente'
  if (condicoes.includes('NAO_CONFORME')) return 'nao-conforme'
  if (
    condicoes.length === grupo.itens.length &&
    condicoes.every((condicao) => condicao === 'CONFORME')
  )
    return 'conforme'
  if (
    condicoes.length === grupo.itens.length &&
    condicoes.every((condicao) => condicao === 'NAO_APLICAVEL')
  )
    return 'nao-aplicavel'
  return 'parcial'
}
