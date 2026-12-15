let ator: string | null = null
let frente: string | undefined

export function configurarContextoLocal(id: string | null, frenteId?: string) {
  ator = id
  frente = frenteId
}

/** Registros sem autoria conservam a chave antiga e não migram para outro contexto. */
export function chaveContextual(chave: string): string {
  return ator
    ? `flapa:contexto:${encodeURIComponent(ator)}:${encodeURIComponent(frente ?? '')}:${chave}`
    : chave
}
