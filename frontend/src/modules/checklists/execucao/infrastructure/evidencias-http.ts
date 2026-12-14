import { requisitarArquivoApi } from '../../../../lib/api'
import type { ConsultaEvidencias } from '../domain/evidencias'
export const evidenciasHttp: ConsultaEvidencias = {
  async consultar(id, signal) {
    const arquivo = await requisitarArquivoApi(
      `service-orders/evidence/${encodeURIComponent(id)}`,
      { signal },
    )
    const conteudo = await arquivo.arrayBuffer()
    if (signal?.aborted) throw new DOMException('Consulta cancelada.', 'AbortError')
    const bytes = new Uint8Array(conteudo)
    const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    if (arquivo.type === 'image/png' && png) return { conteudo, tipo: 'image/png' }
    if (arquivo.type === 'image/jpeg' && jpeg) return { conteudo, tipo: 'image/jpeg' }
    throw new Error(
      'O servidor não retornou uma imagem PNG ou JPEG válida. Tente consultar novamente.',
    )
  },
}
