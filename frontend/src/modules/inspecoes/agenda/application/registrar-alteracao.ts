import type { RegistrarAlteracaoAgenda } from '../domain/contratos'
import type { RepositorioAgendaLocal, RepositorioAlteracoesExemplo } from '../domain/dados'

export function criarRegistroAlteracoesAgenda(
  local: RepositorioAgendaLocal,
  exemplos: RepositorioAlteracoesExemplo,
): RegistrarAlteracaoAgenda {
  return (anterior, executar, validarRestauracao) => {
    const alteracaoAnterior = anterior?.exemplo ? exemplos.obter(anterior.id) : anterior
    const registro = executar()
    const referencia = registro ?? anterior
    if (!referencia) throw new Error('Não foi possível identificar a alteração da agenda.')
    const ler = () =>
      referencia.exemplo
        ? exemplos.obter(referencia.id)
        : local.listar(new Date()).find((item) => item.id === referencia.id)
    const esperado = JSON.stringify(ler())
    let desfeita = false

    return {
      registro,
      desfazer() {
        if (desfeita) throw new Error('Esta alteração já foi desfeita.')
        if (JSON.stringify(ler()) !== esperado)
          throw new Error(
            'Este agendamento mudou depois da ação. Atualize a agenda antes de desfazer.',
          )
        if (anterior && anterior.situacao !== 'CANCELADA') validarRestauracao(anterior)
        // Restaura apenas este registro; outras gravações e exemplos sem alteração são preservados.
        if (referencia.exemplo) exemplos.definir(referencia.id, alteracaoAnterior)
        else if (!anterior) local.remover(referencia.id)
        else if (ler()) local.substituir(anterior)
        else local.adicionar(anterior)
        desfeita = true
      },
    }
  }
}
