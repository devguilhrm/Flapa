/** Preparação explícita do shell público; nenhuma resposta da API é colocada no cache. */
export async function prepararAplicacaoOffline() {
  if (!('serviceWorker' in navigator))
    throw new Error('Este navegador não oferece carregamento offline seguro.')
  const registro = await navigator.serviceWorker.register('/offline-worker.js', {
    updateViaCache: 'none',
  })
  await registro.update()
  const worker = registro.installing ?? registro.waiting
  if (worker)
    await new Promise<void>((resolve, reject) => {
      const verificar = () => {
        if (worker.state === 'activated') {
          worker.removeEventListener('statechange', verificar)
          resolve()
        }
        if (worker.state === 'redundant') {
          worker.removeEventListener('statechange', verificar)
          reject(
            new Error(
              'Não foi possível preparar todos os arquivos da aplicação. Verifique a conexão.',
            ),
          )
        }
      }
      worker.addEventListener('statechange', verificar)
      verificar()
    })
  if (!registro.active)
    throw new Error('A aplicação offline ainda não está pronta. Prepare novamente online.')
}
