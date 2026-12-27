import { useEffect, useRef, useState } from 'react'
import { useTema } from '../../../../../app/ThemeProvider'
import {
  preferenciasConfiguracao,
  preferenciasCentrais,
} from '../../../../../app/composicao/preferencias'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import {
  avisosPadrao,
  preferenciasPadrao,
  type PreferenciasAplicacao,
  type PreferenciasCentrais,
} from '../../domain/dados'
export type { PreferenciasAplicacao } from '../../domain/dados'
export function useConfiguracoes() {
  const { temaEscuro, definirTemaEscuro } = useTema()
  const demo = modoDemonstracao()
  const [preferencias, definirPreferencias] = useState(preferenciasConfiguracao.carregar)
  const [central, definirCentral] = useState<PreferenciasCentrais | null>(null)
  const [aviso, definirAviso] = useState('')
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(!demo)
  const [salvando, definirSalvando] = useState(false)
  const [tentativa, definirTentativa] = useState(0)
  const consultaAtual = useRef<AbortController | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    consultaAtual.current = controller
    if (demo) return () => controller.abort()
    definirCarregando(true)
    definirCentral(null)
    definirErro('')
    void preferenciasCentrais
      .obter(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          definirCentral(dados)
          definirPreferencias({
            ...preferenciasConfiguracao.carregar(),
            avisosNoSistema: dados.systemNotices,
            resumoDeInspecoes: dados.inspectionSummary,
          })
        }
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar preferências.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => controller.abort()
  }, [demo, tentativa])
  function alterarPreferencia(campo: keyof PreferenciasAplicacao, valor: boolean) {
    definirPreferencias((atuais) => ({ ...atuais, [campo]: valor }))
    definirAviso('')
  }
  async function gravar(restaurar: boolean) {
    if (salvando || carregando || (!demo && !central)) return
    definirSalvando(true)
    definirErro('')
    definirAviso('')
    const valores = restaurar ? preferenciasPadrao : preferencias
    const contexto = consultaAtual.current
    let centralSalva = false
    try {
      if (!demo && central) {
        const salvo = await preferenciasCentrais.salvar(
          central.version,
          restaurar
            ? avisosPadrao
            : {
                systemNotices: valores.avisosNoSistema,
                inspectionSummary: valores.resumoDeInspecoes,
              },
        )
        if (contexto?.signal.aborted) return
        centralSalva = true
        definirCentral(salvo)
      }
      if (restaurar) preferenciasConfiguracao.restaurar()
      else preferenciasConfiguracao.salvar(valores)
      definirPreferencias({ ...valores })
      definirAviso(
        demo
          ? 'Preferências salvas neste navegador.'
          : 'Avisos e resumo salvos no servidor. Rascunho salvo neste contexto do navegador.',
      )
    } catch (falha) {
      if (contexto?.signal.aborted) return
      const mensagem =
        falha instanceof Error ? falha.message : 'Não foi possível salvar as preferências.'
      definirErro(
        centralSalva
          ? `Avisos e resumo salvos no servidor. A preferência de rascunho não foi salva neste navegador: ${mensagem}`
          : mensagem,
      )
    } finally {
      if (!contexto?.signal.aborted) definirSalvando(false)
    }
  }
  return {
    preferencias,
    aviso,
    erro,
    carregando,
    salvando,
    podeSalvar: !carregando && !salvando && (demo || central !== null),
    consultar: () => definirTentativa((n) => n + 1),
    alterarPreferencia,
    salvarPreferencias: () => void gravar(false),
    restaurarPadrao: () => void gravar(true),
    temaEscuro,
    definirTemaEscuro,
    demo,
  }
}
