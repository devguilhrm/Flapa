import { useEffect, useRef, useState } from 'react'
import { tratamentoCentral } from '../../../../../app/composicao/ocorrencias'
import type { EvidenciaCorrecao } from '../../domain/dados'
import '../styles/EvidenciasCorrecao.css'

export function EvidenciasCorrecao({
  ncId,
  arquivos,
}: {
  ncId: string
  arquivos: EvidenciaCorrecao[]
}) {
  const [imagem, definirImagem] = useState<{ url: string; nome: string } | null>(null)
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(false)
  const requisicao = useRef<AbortController | null>(null)
  const url = useRef<string | null>(null)
  useEffect(
    () => () => {
      requisicao.current?.abort()
      if (url.current) URL.revokeObjectURL(url.current)
    },
    [ncId],
  )
  async function consultar(arquivo: EvidenciaCorrecao) {
    requisicao.current?.abort()
    const controller = new AbortController()
    requisicao.current = controller
    definirCarregando(true)
    definirErro('')
    try {
      const dados = await tratamentoCentral.evidencia(ncId, arquivo.id, controller.signal)
      if (controller.signal.aborted) return
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = URL.createObjectURL(new Blob([dados.conteudo], { type: dados.tipo }))
      definirImagem({ url: url.current, nome: arquivo.nome })
    } catch (falha) {
      if (!controller.signal.aborted)
        definirErro(falha instanceof Error ? falha.message : 'Não foi possível consultar a foto.')
    } finally {
      if (!controller.signal.aborted) definirCarregando(false)
    }
  }
  if (!arquivos.length) return null
  return (
    <section className="evidencias-correcao" aria-label="Evidências do ciclo">
      {arquivos.map((arquivo) => (
        <button
          key={arquivo.id}
          type="button"
          disabled={carregando}
          onClick={() => void consultar(arquivo)}
        >
          Consultar foto {arquivo.nome}
        </button>
      ))}
      {carregando && <p role="status">Consultando foto…</p>}
      {erro && <p role="alert">{erro}</p>}
      {imagem && (
        <figure>
          <img src={imagem.url} alt={`Evidência da correção: ${imagem.nome}`} />
          <figcaption>
            <a href={imagem.url} download={imagem.nome}>
              Baixar foto {imagem.nome}
            </a>
          </figcaption>
        </figure>
      )}
    </section>
  )
}
