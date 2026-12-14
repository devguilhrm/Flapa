import type { IniciarInspecaoAvulsa } from '../domain/abertura-avulsa'

export function criarInicioAvulso(enviar: IniciarInspecaoAvulsa): IniciarInspecaoAvulsa {
  return async (comando) => {
    if (!comando.id || !comando.revisaoId || !comando.equipamentoId || !comando.checklistVersionId)
      throw new Error('Selecione equipamento e checklist publicados antes de iniciar.')
    return enviar(comando)
  }
}
