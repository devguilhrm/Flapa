import type { ExecucaoPreparada, ArquivoPreparado } from '../domain/continuidade'
import type { ConsultaEvidencias } from '../domain/evidencias'

export function criarConsultaPreparada(
  consultarLocal: (id: string) => Promise<ArquivoPreparado | undefined>,
  remota: ConsultaEvidencias,
): ConsultaEvidencias {
  return {
    async consultar(id, signal) {
      if (signal?.aborted) throw new DOMException('Consulta cancelada.', 'AbortError')
      const arquivo = await consultarLocal(id)
      if (signal?.aborted) throw new DOMException('Consulta cancelada.', 'AbortError')
      if (!arquivo) return remota.consultar(id, signal)
      if (arquivo.tipo !== 'image/png' && arquivo.tipo !== 'image/jpeg')
        throw new Error('Formato da evidência local inválido.')
      return { conteudo: arquivo.conteudo, tipo: arquivo.tipo }
    },
  }
}
export function exportarExecucaoPreparada(
  registro: ExecucaoPreparada,
  edicaoDaTela?: ExecucaoPreparada['dados']['respostas'],
): Blob {
  const arquivos = registro.arquivos.map((arquivo) => {
    const bytes = new Uint8Array(arquivo.conteudo)
    let binario = ''
    for (let i = 0; i < bytes.length; i += 8192)
      binario += String.fromCharCode(...bytes.subarray(i, i + 8192))
    return { ...arquivo, conteudo: btoa(binario), codificacao: 'base64' }
  })
  return new Blob(
    [
      JSON.stringify(
        {
          formato: 'flapa-execucao-offline',
          versao: 1,
          ...registro,
          arquivos,
          ...(edicaoDaTela &&
          JSON.stringify(edicaoDaTela) !== JSON.stringify(registro.dados.respostas)
            ? { edicaoNaoPersistida: edicaoDaTela }
            : {}),
        },
        null,
        2,
      ),
    ],
    { type: 'application/json' },
  )
}
