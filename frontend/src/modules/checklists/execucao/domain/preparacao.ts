/** Decimais como texto preservam a precisão central sem conversão por ponto flutuante. */
export type PreparacaoInspecao = {
  local: string
  operador: string
  observacao: string
  horimetro: string
  quilometragem: string
  observadaEm: string
  motivoCorrecao?: string
}
export type PedidoPreparacao = {
  id: string
  revisaoId: string
  versaoBase: number
  conteudo: PreparacaoInspecao
}
export type RepositorioPreparacao = {
  registrar(pedido: PedidoPreparacao): Promise<{
    versao: number
    continuidade?: import('./dados').DadosExecucaoChecklist['continuidade']
  }>
}
export function validarPreparacao(dados: PreparacaoInspecao) {
  if ((dados.motivoCorrecao?.length ?? 0) > 4000)
    throw new Error('Motivo admite até 4000 caracteres.')
  if (dados.local.length > 200 || dados.operador.length > 200 || dados.observacao.length > 4000)
    throw new Error('Local e operador admitem 200 caracteres; observação admite 4000.')
  if (dados.horimetro && !/^\d{1,16}(\.\d{1,2})?$/.test(dados.horimetro))
    throw new Error('Informe horas não negativas com até duas casas decimais.')
  if (dados.quilometragem && !/^\d{1,18}$/.test(dados.quilometragem))
    throw new Error('Informe quilômetros inteiros não negativos.')
  if ((dados.horimetro || dados.quilometragem) && !Number.isFinite(Date.parse(dados.observadaEm)))
    throw new Error('Informe o instante da leitura.')
}
export const preparacaoVazia: PreparacaoInspecao = {
  local: '',
  operador: '',
  observacao: '',
  horimetro: '',
  quilometragem: '',
  observadaEm: '',
}
