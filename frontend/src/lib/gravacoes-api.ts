let versao = 0
const observadores = new Set<() => void>()

export function registrarGravacaoApi() {
  versao++
  for (const observar of observadores) observar()
}

export function observarGravacoesApi(observar: () => void) {
  observadores.add(observar)
  return () => {
    observadores.delete(observar)
  }
}

export const versaoGravacoesApi = () => versao
