type ErroLocal = Error & { status?: number }
export function falha(status: number, detalhe: string): ErroLocal {
  const erro = new Error(detalhe) as ErroLocal
  erro.status = status
  return erro
}
