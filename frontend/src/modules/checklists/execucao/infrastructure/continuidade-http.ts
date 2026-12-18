import { requisitarApi } from '../../../../lib/api'
import { statusDoErro } from '../../../../lib/erros'
import type { TransporteContinuidade } from '../domain/continuidade'
import { converterRespostas } from './api/respostas'
import { evidenciasHttp } from './evidencias-http'
import { preparacaoHttp } from './preparacao-http'

export const continuidadeHttp: TransporteContinuidade<File> = {
  registrar: (pedido) => preparacaoHttp.registrar(pedido),
  registrarDispositivo: (id) =>
    requisitarApi<void>('sync/devices', {
      method: 'POST',
      body: JSON.stringify({ id, description: 'FLAPA web - execução preparada' }),
    }),
  async lerArquivo(id, arquivo) {
    if (!arquivo.size || arquivo.size > 10 * 1024 * 1024 || arquivo.name.length > 255)
      throw new Error('Selecione uma foto de até 10 MB.')
    const conteudo = await arquivo.arrayBuffer(),
      bytes = new Uint8Array(conteudo)
    const png = [137, 80, 78, 71, 13, 10, 26, 10].every((valor, indice) => bytes[indice] === valor)
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    if (!png && !jpeg) throw new Error('Selecione uma imagem PNG ou JPEG válida.')
    return { id, nome: arquivo.name, tipo: png ? 'image/png' : 'image/jpeg', conteudo }
  },
  async baixarArquivo(id, nome) {
    const imagem = await evidenciasHttp.consultar(id)
    return { id, nome, tipo: imagem.tipo, conteudo: imagem.conteudo }
  },
  async aplicar(dispositivo, operacao, dependencia, arquivo) {
    try {
      if (operacao.tipo === 'PREPARACAO') {
        const resultado = await preparacaoHttp.registrar(operacao.pedido)
        return { estado: 'APPLIED', versao: resultado.versao, recibo: JSON.stringify(resultado) }
      }
      if (operacao.tipo === 'FOTO') {
        if (!arquivo)
          throw new Error(
            'Os bytes da foto não foram encontrados. Preserve a fila para recuperação.',
          )
        const form = new FormData()
        form.set('id', operacao.id)
        form.set('expectedVersion', String(operacao.versaoBase))
        form.set('file', new Blob([arquivo.conteudo], { type: arquivo.tipo }), arquivo.nome)
        const resultado = await requisitarApi<{ version: number }>(
          `service-orders/revisions/${operacao.revisaoId}/items/${operacao.itemId}/evidence`,
          { method: 'POST', body: form },
        )
        return { estado: 'APPLIED', versao: resultado.version, recibo: JSON.stringify(resultado) }
      }
      const recibo = await requisitarApi<{ operationId: string; state: string; result: string }>(
        'sync/operations',
        {
          method: 'POST',
          body: JSON.stringify({
            deviceId: dispositivo,
            operationId: operacao.id,
            dependsOn: dependencia,
            type: 'SAVE_ANSWERS',
            payload: {
              id: operacao.revisaoId,
              expectedVersion: operacao.versaoBase,
              responses: converterRespostas(operacao.respostas),
            },
          }),
        },
      )
      if (
        recibo.operationId !== operacao.id ||
        !['APPLIED', 'CONFLICT', 'REJECTED'].includes(recibo.state) ||
        typeof recibo.result !== 'string'
      )
        throw new Error('Recibo de sincronização inválido. A fila foi preservada.')
      const resultado: unknown = JSON.parse(recibo.result)
      const versao =
        typeof resultado === 'object' &&
        resultado !== null &&
        'version' in resultado &&
        typeof resultado.version === 'number'
          ? resultado.version
          : undefined
      return {
        estado: recibo.state as 'APPLIED' | 'CONFLICT' | 'REJECTED',
        versao,
        recibo: recibo.result,
      }
    } catch (erro) {
      const status = statusDoErro(erro)
      if (status === 409 || status === 400 || status === 422)
        return {
          estado: status === 409 ? 'CONFLICT' : 'REJECTED',
          recibo: JSON.stringify({
            status,
            detail: erro instanceof Error ? erro.message : 'Comando recusado.',
          }),
        }
      throw erro
    }
  },
}
