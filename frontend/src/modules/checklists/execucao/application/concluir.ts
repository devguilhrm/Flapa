import type { PedidoConclusao } from '../domain/conclusao'
import type { RepositorioConclusaoChecklist } from '../domain/contratos'

export function criarConclusaoChecklist(repositorio: RepositorioConclusaoChecklist) {
  return async (pedido: PedidoConclusao) => {
    if (!pedido.intencao.trim()) throw new Error('Confirme a intenção de concluir a revisão.')
    for (const anomalia of pedido.anomalias) {
      if (
        !anomalia.componenteId ||
        !anomalia.tipoDefeitoId ||
        !anomalia.gravidade ||
        !anomalia.descricao.trim()
      )
        throw new Error(
          'Informe componente, tipo de defeito, criticidade e descrição para cada não conformidade.',
        )
    }
    let ordem = await repositorio.consultarOrdem(pedido.ordemId)
    if (ordem.status === 'OPEN' || ordem.status === 'CANCELLED')
      throw new Error('A inspeção precisa estar em execução para concluir esta revisão.')
    const hash = pedido.selada
      ? await repositorio.consultarHash(pedido.revisaoId)
      : await repositorio.selar(pedido.revisaoId, pedido.versaoBase, pedido.anomalias)
    await repositorio.confirmar(pedido.revisaoId, hash, pedido.intencao.trim())
    ordem = await repositorio.consultarOrdem(pedido.ordemId)
    if (ordem.status !== 'COMPLETED') await repositorio.concluir(pedido.ordemId, ordem.versao)
    const documento = await repositorio.emitirDocumento(pedido.revisaoId)
    if (pedido.programacaoId) await repositorio.atender(pedido.programacaoId, pedido.ordemId)
    return { documento, atendida: Boolean(pedido.programacaoId) }
  }
}
