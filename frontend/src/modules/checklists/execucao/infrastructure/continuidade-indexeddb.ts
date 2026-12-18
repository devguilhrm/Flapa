import type { ExecucaoPreparada, RepositorioContinuidade } from '../domain/continuidade'
import { executarExclusivoNoNavegador } from '../../../../lib/exclusao-local'

const nome = 'flapa-execucoes-offline-v1',
  tabela = 'execucoes'
function abrir(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB)
    return Promise.reject(new Error('Armazenamento offline indisponível neste navegador.'))
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(nome, 3)
    let bloqueado = false
    pedido.onupgradeneeded = () => {
      if (!pedido.result.objectStoreNames.contains('dispositivos'))
        pedido.result.createObjectStore('dispositivos')
      const store = pedido.result.objectStoreNames.contains(tabela)
        ? pedido.transaction!.objectStore(tabela)
        : pedido.result.createObjectStore(tabela, { keyPath: 'chave' })
      if (!store.indexNames.contains('revisao'))
        store.createIndex('revisao', 'indiceRevisao', { unique: true })
      if (!store.indexNames.contains('arquivos'))
        store.createIndex('arquivos', 'indicesArquivos', { unique: true, multiEntry: true })
    }
    pedido.onerror = () => reject(new Error('Não foi possível abrir o armazenamento offline.'))
    pedido.onblocked = () => {
      bloqueado = true
      reject(new Error('Feche as outras abas para atualizar o armazenamento offline.'))
    }
    pedido.onsuccess = () => {
      if (bloqueado) {
        pedido.result.close()
        return
      }
      pedido.result.onversionchange = () => pedido.result.close()
      resolve(pedido.result)
    }
  })
}
async function consultar(chave: string, indice?: string): Promise<ExecucaoPreparada | undefined> {
  if (!globalThis.indexedDB) return undefined
  const db = await abrir()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(tabela, 'readonly'),
      store = tx.objectStore(tabela)
    const pedido = indice ? store.index(indice).get(chave) : store.get(chave)
    let resultado: ExecucaoPreparada | undefined
    pedido.onsuccess = () => {
      resultado = pedido.result as ExecucaoPreparada | undefined
    }
    tx.oncomplete = () => {
      db.close()
      resolve(resultado)
    }
    tx.onabort = () => {
      db.close()
      reject(new Error('Não foi possível consultar a execução preparada.'))
    }
  })
}
export const continuidadeIndexedDb: RepositorioContinuidade = {
  async dispositivo(escopo, gerar) {
    const db = await abrir()
    return new Promise((resolve, reject) => {
      const tx = db.transaction('dispositivos', 'readwrite'),
        store = tx.objectStore('dispositivos'),
        pedido = store.get(escopo)
      let id: string
      pedido.onsuccess = () => {
        try {
          id = pedido.result ?? gerar()
          if (!pedido.result) store.put(id, escopo)
        } catch {
          tx.abort()
        }
      }
      tx.oncomplete = () => {
        db.close()
        resolve(id)
      }
      tx.onabort = () => {
        db.close()
        reject(new Error('Não foi possível preservar a identidade do dispositivo.'))
      }
    })
  },
  exclusivo: executarExclusivoNoNavegador,
  porOrdem: (chave) => consultar(chave),
  porRevisao: (indice) => consultar(indice, 'revisao'),
  porEvidencia: (indice) => consultar(indice, 'arquivos'),
  async atualizar(chave, alterar) {
    const db = await abrir()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(tabela, 'readwrite'),
        store = tx.objectStore(tabela),
        pedido = store.get(chave)
      let resultado: ExecucaoPreparada
      let falha: unknown
      pedido.onsuccess = () => {
        try {
          resultado = alterar(pedido.result as ExecucaoPreparada | undefined)
          if (resultado.chave !== chave) throw new Error('Identidade da execução local inválida.')
          store.put({
            ...resultado,
            indicesArquivos: resultado.arquivos.map((a) => resultado.escopo + ':arquivo:' + a.id),
          })
        } catch (erro) {
          falha = erro
          tx.abort()
        }
      }
      tx.oncomplete = () => {
        db.close()
        resolve(resultado)
      }
      tx.onabort = () => {
        db.close()
        reject(
          falha ??
            new Error(
              'Não foi possível salvar no dispositivo. Confira espaço e permissões; a gravação não foi confirmada.',
            ),
        )
      }
    })
  },
}
