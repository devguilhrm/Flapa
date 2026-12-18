/** Exclusão entre abas para transições que não podem concorrer com um envio. */
export async function executarExclusivoNoNavegador<T>(
  chave: string,
  executar: () => Promise<T>,
): Promise<T> {
  if (!navigator.locks) throw new Error('Este navegador não oferece coordenação segura entre abas.')
  return navigator.locks.request(chave, { ifAvailable: true }, (lock) => {
    if (!lock)
      throw new Error('Há um envio ou alteração de modo em outra aba. Aguarde antes de continuar.')
    return executar()
  })
}
