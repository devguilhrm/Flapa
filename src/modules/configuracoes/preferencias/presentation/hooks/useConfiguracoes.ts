import { useState } from 'react'
import { useTema } from '../../../../../app/ThemeProvider'
import { preferenciasConfiguracao } from '../../../../../app/composicao/preferencias'
import type { PreferenciasAplicacao } from '../../domain/dados'

export type { PreferenciasAplicacao } from '../../domain/dados'

export function useConfiguracoes() {
  const { temaEscuro, definirTemaEscuro } = useTema()
  const [preferencias, definirPreferencias] = useState(preferenciasConfiguracao.carregar)
  const [aviso, definirAviso] = useState('')

  function alterarPreferencia(campo: keyof PreferenciasAplicacao, valor: boolean) {
    definirPreferencias((atuais) => ({ ...atuais, [campo]: valor }))
    definirAviso('')
  }

  function salvarPreferencias() {
    try {
      preferenciasConfiguracao.salvar(preferencias)
      definirAviso('Preferências salvas neste navegador.')
    } catch {
      definirAviso('Não foi possível salvar as preferências neste navegador.')
    }
  }

  function restaurarPadrao() {
    try {
      definirPreferencias(preferenciasConfiguracao.restaurar())
      definirAviso('Preferências padrão restauradas.')
    } catch {
      definirAviso('Não foi possível restaurar as preferências neste navegador.')
    }
  }

  return {
    preferencias,
    aviso,
    alterarPreferencia,
    salvarPreferencias,
    restaurarPadrao,
    temaEscuro,
    definirTemaEscuro,
  }
}
