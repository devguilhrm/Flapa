import type { ArquivoCampoPersistido, ArquivoSelecionadoCampo } from '../domain/anexos'

export function prepararArquivoCampo(arquivo: File): ArquivoSelecionadoCampo {
  return {
    nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size,
    ler: () => new Promise((resolve, reject) => {
      const leitor = new FileReader()
      leitor.onload = () => leitor.result instanceof ArrayBuffer ? resolve(leitor.result) : reject(new Error('Não foi possível ler o arquivo.'))
      leitor.onerror = () => reject(new Error(`Não foi possível ler ${arquivo.name}.`))
      leitor.onabort = () => reject(new Error('A leitura do arquivo foi interrompida.'))
      leitor.readAsArrayBuffer(arquivo)
    }),
  }
}

export function criarPreviaCampo(arquivo: ArquivoCampoPersistido) {
  const url = URL.createObjectURL(new Blob([arquivo.conteudo], { type: arquivo.tipo }))
  return { url, fechar: () => URL.revokeObjectURL(url) }
}
