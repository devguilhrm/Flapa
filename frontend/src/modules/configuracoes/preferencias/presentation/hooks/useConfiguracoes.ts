import { useEffect, useState } from 'react'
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
  useEffect(() => {
    if (demo) return
    const controller = new AbortController()
    definirCarregando(true)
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
      definirErro(
        falha instanceof Error ? falha.message : 'Não foi possível salvar as preferências.',
      )
    } finally {
      definirSalvando(false)
    }
  }
  return {
    preferencias,
    aviso,
    erro,
    carregando,
    salvando,
    consultar: () => definirTentativa((n) => n + 1),
    alterarPreferencia,
    salvarPreferencias: () => void gravar(false),
    restaurarPadrao: () => void gravar(true),
    temaEscuro,
    definirTemaEscuro,
    demo,
  }
}
