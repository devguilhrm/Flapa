import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icone } from '../../../../components/Icone'
import { modoDemonstracao } from '../../../../app/composicao/sessao'
import { caixaAvisos } from '../../../../app/composicao/notificacoes'
import { preferenciasCentrais } from '../../../../app/composicao/preferencias'
import { useSessao } from '../../../acessos/api/presentation/useSessao'
import { useGravacoesApi } from '../../../../lib/useGravacoesApi'
export function SinoNotificacoes() {
  const { usuario } = useSessao()
  const [total, definirTotal] = useState<number | null>(null)
  const [erro, definirErro] = useState(false)
  const gravacoes = useGravacoesApi()
  useEffect(() => {
    if (modoDemonstracao() || !usuario) return
    const controller = new AbortController()
    let ocupado = false
    async function atualizar() {
      if (ocupado) return
      ocupado = true
      try {
        const preferencias = await preferenciasCentrais.obter(controller.signal)
        if (controller.signal.aborted) return
        const quantidade = preferencias.systemNotices
          ? await caixaAvisos.naoLidas(controller.signal)
          : null
        if (!controller.signal.aborted) {
          definirTotal(quantidade)
          definirErro(false)
        }
      } catch {
        if (!controller.signal.aborted) {
          definirTotal(null)
          definirErro(true)
        }
      } finally {
        ocupado = false
      }
    }
    definirTotal(null)
    void atualizar()
    const timer = setInterval(() => void atualizar(), 20000)
    return () => {
      clearInterval(timer)
      controller.abort()
    }
  }, [usuario?.id, usuario?.frenteId, gravacoes])
  return (
    <Link
      className="sino-notificacoes"
      to="/notificacoes"
      aria-label="Abrir caixa de notificações"
      title={erro ? 'Contagem indisponível; consulte a caixa.' : 'Notificações'}
    >
      <Icone nome="sino" tamanho={20} />
      {total !== null && <span aria-label={`${total} notificações não lidas`}>{total}</span>}
    </Link>
  )
}
