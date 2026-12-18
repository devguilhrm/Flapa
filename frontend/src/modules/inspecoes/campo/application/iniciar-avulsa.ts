import type {
  AberturaAvulsa,
  IniciarInspecaoAvulsa,
  RepositorioAberturaPendente,
} from '../domain/abertura-avulsa'
import { statusDoErro } from '../../../../lib/erros'

export function criarInicioAvulso(
  enviar: IniciarInspecaoAvulsa,
  armazenamento: RepositorioAberturaPendente,
  contexto: () => string,
) {
  function exigirContexto(chave: string) {
    if (chave !== contexto())
      throw new Error('O contexto mudou. A abertura anterior foi preservada.')
  }
  return {
    pendente: () => armazenamento.ler(contexto()),
    async iniciar(comando: AberturaAvulsa) {
      if (
        !comando.id ||
        !comando.revisaoId ||
        !comando.equipamentoId ||
        !comando.checklistVersionId
      )
        throw new Error('Selecione equipamento e checklist publicados antes de iniciar.')
      const chave = contexto()
      return armazenamento.exclusivo(chave, async () => {
        exigirContexto(chave)
        const anterior = armazenamento.ler(chave)
        if (
          anterior &&
          (anterior.comando.id !== comando.id ||
            anterior.comando.revisaoId !== comando.revisaoId ||
            anterior.comando.equipamentoId !== comando.equipamentoId ||
            anterior.comando.checklistVersionId !== comando.checklistVersionId)
        )
          throw new Error(
            'Há uma abertura pendente. Retome o mesmo comando antes de iniciar outra inspeção.',
          )
        if (anterior?.rejeitada)
          throw new Error('Corrija explicitamente a abertura rejeitada antes de enviar outra.')
        armazenamento.guardar(chave, { comando, rejeitada: false })
        let recibo
        try {
          recibo = await enviar(comando)
        } catch (erro) {
          exigirContexto(chave)
          const status = statusDoErro(erro)
          if (status === 400 || status === 422)
            armazenamento.guardar(chave, { comando, rejeitada: true })
          throw erro
        }
        exigirContexto(chave)
        if (recibo.ordemId !== comando.id || recibo.revisaoId !== comando.revisaoId)
          throw new Error(
            'Recibo da abertura divergente. O comando foi preservado para reconciliação.',
          )
        armazenamento.remover(chave)
        return recibo
      })
    },
    async corrigir() {
      const chave = contexto()
      await armazenamento.exclusivo(chave, async () => {
        exigirContexto(chave)
        if (!armazenamento.ler(chave)?.rejeitada)
          throw new Error(
            'Somente uma abertura recusada pode ser substituída. Retome a abertura pendente.',
          )
        armazenamento.remover(chave)
      })
    },
  }
}
