export type ArquivoCampo = { id: string; nome: string; tipo: string; tamanho: number }
// Strings são referências legadas, sem bytes recuperáveis.
export type AnexoCampo = string | ArquivoCampo
export type ArquivoCampoPersistido = ArquivoCampo & { conteudo: ArrayBuffer }
export type ArquivoSelecionadoCampo = {
  nome: string
  tipo: string
  tamanho: number
  ler(): Promise<ArrayBuffer>
}
export interface RepositorioArquivosCampo {
  guardar(arquivos: ArquivoCampoPersistido[]): Promise<void>
  buscar(id: string): Promise<ArquivoCampoPersistido | undefined>
  remover(ids: string[]): Promise<void>
}

export const limiteAnexoCampo = 10 * 1024 * 1024
export const tiposAnexoCampo = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
  'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime',
]

export function validarArquivoCampo(arquivo: Omit<ArquivoSelecionadoCampo, 'ler'>) {
  if (!arquivo.tamanho || arquivo.tamanho > limiteAnexoCampo)
    throw new Error(`${arquivo.nome}: selecione um arquivo não vazio de até 10 MiB.`)
  if (!tiposAnexoCampo.includes(arquivo.tipo))
    throw new Error(`${arquivo.nome}: selecione uma foto ou vídeo em formato suportado.`)
  if (!arquivo.nome.trim() || arquivo.nome.length > 255)
    throw new Error('O nome do arquivo deve ter entre 1 e 255 caracteres.')
}
