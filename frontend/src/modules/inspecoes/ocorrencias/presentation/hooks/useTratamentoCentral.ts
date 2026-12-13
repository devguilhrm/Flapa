import { useEffect, useRef, useState } from 'react'
import { tratamentoCentral } from '../../../../../app/composicao/ocorrencias'
import type { NaoConformidade, ResponsavelTratamento } from '../../domain/dados'

export function useTratamentoCentral(
  inicial: NaoConformidade,
  aoAtualizar: (item: NaoConformidade) => void,
) {
  const [item, definirItem] = useState(inicial)
  const [responsaveis, definirResponsaveis] = useState<ResponsavelTratamento[]>([])
  const [carregando, definirCarregando] = useState(true)
  const [salvando, definirSalvando] = useState(false)
  const [erro, definirErro] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  const geracao = useRef(0)
  const operacao = useRef(false)
  useEffect(() => {
    const controller = new AbortController()
    const atual = ++geracao.current
    definirCarregando(true)
    void Promise.all([
      tratamentoCentral.obter(inicial.id, controller.signal),
      tratamentoCentral.responsaveis(controller.signal),
    ])
      .then(([registro, pessoas]) => {
        if (!controller.signal.aborted) {
          definirItem(registro)
          definirResponsaveis(pessoas)
          definirErro('')
        }
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar o tratamento.',
          )
      })
      .finally(() => {
        if (atual === geracao.current && !controller.signal.aborted) definirCarregando(false)
      })
    return () => {
      geracao.current++
      controller.abort()
    }
  }, [inicial.id, tentativa])

  async function executar(comando: () => Promise<NaoConformidade>) {
    if (operacao.current || carregando) return
    operacao.current = true
    definirSalvando(true)
    definirErro('')
    const contexto = geracao.current
    try {
      const resultado = await comando()
      if (contexto !== geracao.current) return
      definirItem(resultado)
      aoAtualizar(resultado)
    } catch (falha) {
      if (contexto === geracao.current)
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível salvar o tratamento.',
        )
    } finally {
      operacao.current = false
      if (contexto === geracao.current) definirSalvando(false)
    }
  }
  return {
    item,
    responsaveis,
    carregando,
    salvando,
    erro,
    executar,
    recarregar: () => definirTentativa((valor) => valor + 1),
  }
}
