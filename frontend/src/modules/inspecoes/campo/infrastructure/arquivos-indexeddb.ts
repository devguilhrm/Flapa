import { chaveContextual } from '../../../../lib/contexto-local'
import type { ArquivoCampoPersistido, RepositorioArquivosCampo } from '../domain/anexos'

const nome = 'flapa-anexos-campo-demo-v1'
const tabela = 'arquivos'

function abrir(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) return Promise.reject(new Error('O armazenamento de arquivos não está disponível neste navegador.'))
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(nome, 1)
    let bloqueado = false
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(tabela)
    pedido.onerror = () => reject(new Error('Não foi possível abrir o armazenamento dos anexos.'))
    pedido.onblocked = () => {
      bloqueado = true
      reject(new Error('Feche as outras abas para atualizar o armazenamento dos anexos.'))
    }
    pedido.onsuccess = () => {
      const db = pedido.result
      if (bloqueado) { db.close(); return }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

async function transacionar<T>(modo: IDBTransactionMode, inicial: T, executar: (store: IDBObjectStore, receber: (valor: T) => void) => void): Promise<T> {
  const db = await abrir()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(tabela, modo)
    let resultado = inicial
    tx.oncomplete = () => { db.close(); resolve(resultado) }
    tx.onabort = () => { db.close(); reject(new Error('Não foi possível gravar ou consultar os anexos neste dispositivo.')) }
    try { executar(tx.objectStore(tabela), (valor) => { resultado = valor }) }
    catch { tx.abort() }
  })
}

export const arquivosCampoIndexedDb: RepositorioArquivosCampo = {
  guardar(arquivos) {
    const registros = arquivos.map((arquivo) => ({ chave: chaveContextual(`arquivo-campo:${arquivo.id}`), arquivo }))
    return transacionar('readwrite', undefined, (store) => registros.forEach(({ chave, arquivo }) => store.put(arquivo, chave)))
  },
  buscar(id) {
    const chave = chaveContextual(`arquivo-campo:${id}`)
    return transacionar<ArquivoCampoPersistido | undefined>('readonly', undefined, (store, receber) => {
      const pedido = store.get(chave)
      pedido.onsuccess = () => receber(pedido.result as ArquivoCampoPersistido | undefined)
    })
  },
  remover(ids) {
    const chaves = ids.map((id) => chaveContextual(`arquivo-campo:${id}`))
    return transacionar('readwrite', undefined, (store) => chaves.forEach((chave) => store.delete(chave)))
  },
}
