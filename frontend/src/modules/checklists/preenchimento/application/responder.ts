import type { RespostaChecklist } from '../domain/dados'

export type AlteracaoResposta = Partial<
  Pick<RespostaChecklist, 'condicao' | 'observacao' | 'evidenciaNome'>
>

export function criarEditorRespostas(agora: () => Date, gerarId: () => string) {
  return {
    atualizar(
      atuais: Record<string, RespostaChecklist>,
      item: string,
      alteracao: AlteracaoResposta,
    ) {
      const anterior = atuais[item]
      return {
        ...atuais,
        [item]: {
          ...anterior,
          ...alteracao,
          id: anterior?.id ?? gerarId(),
          respondidaEm: agora().toISOString(),
          observacao: alteracao.observacao ?? anterior?.observacao ?? '',
        },
      }
    },
  }
}
