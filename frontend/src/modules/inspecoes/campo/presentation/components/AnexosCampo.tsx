import { useEffect, useState } from 'react'
import { visualizarAnexoCampo } from '../../../../../app/composicao/campo'
import type { AnexoCampo } from '../../domain/anexos'
import '../styles/AnexosCampo.css'

function ArquivoSelecionado({ anexo, remover, ocupado }: { anexo: AnexoCampo; remover?: () => void; ocupado: boolean }) {
  const nome = typeof anexo === 'string' ? anexo : anexo.nome
  const [aberto, definirAberto] = useState(false)
  const [url, definirUrl] = useState('')
  const [erro, definirErro] = useState('')
  useEffect(() => {
    if (!aberto) return
    let ativo = true
    let fechar: (() => void) | undefined
    definirUrl('')
    definirErro('')
    void visualizarAnexoCampo(anexo).then((recurso) => {
      if (!ativo) { recurso.fechar(); return }
      fechar = recurso.fechar
      definirUrl(recurso.url)
    }).catch((falha: unknown) => {
      if (ativo) definirErro(falha instanceof Error ? falha.message : 'Não foi possível visualizar o anexo.')
    })
    return () => { ativo = false; fechar?.() }
  }, [aberto, anexo])
  return (
    <li className="campo-anexo">
      <strong>{nome}</strong>
      {typeof anexo !== 'string' && <small>{(anexo.tamanho / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} MiB</small>}
      <div className="campo-anexo-acoes">
        {typeof anexo === 'string' ? <small>Prévia indisponível: arquivo legado salvo somente pelo nome.</small> : (
          <button type="button" className="campo-botao secundario" aria-label={`${aberto ? 'Fechar prévia de' : 'Visualizar'} ${nome}`} aria-expanded={aberto} onClick={() => definirAberto(!aberto)}>{aberto ? 'Fechar prévia' : 'Visualizar'}</button>
        )}
        {remover && <button type="button" className="campo-botao secundario" disabled={ocupado} aria-label={`Remover ${nome}`} onClick={remover}>Remover</button>}
      </div>
      {aberto && !url && !erro && <p role="status">Abrindo {nome}…</p>}
      {aberto && erro && <p role="alert">{erro}</p>}
      {aberto && url && typeof anexo !== 'string' && (
        <>
          {anexo.tipo.startsWith('video/') ? <video aria-label={`Vídeo ${nome}`} src={url} controls preload="metadata" /> : <img src={url} alt={`Evidência ${nome}`} />}
          <a href={url} download={nome}>Baixar {nome}</a>
        </>
      )}
    </li>
  )
}

export function AnexosCampo({ anexos, aoRemover, ocupado = false }: { anexos: AnexoCampo[]; aoRemover?: (indice: number) => void; ocupado?: boolean }) {
  return (
    <ul className="campo-anexos" aria-label="Anexos da ocorrência">
      {anexos.map((anexo, indice) => <ArquivoSelecionado key={typeof anexo === 'string' ? `legado-${indice}-${anexo}` : anexo.id} anexo={anexo} ocupado={ocupado} remover={aoRemover ? () => aoRemover(indice) : undefined} />)}
    </ul>
  )
}
