import type { FonteAgendaPanorama, InspecaoPanorama } from '../domain/dados'
import { montarPanorama } from '../domain/regras'
export type { AvisoPanorama } from '../domain/dados'

export function criarConsultaPanorama(fonteAgenda: FonteAgendaPanorama) {
  return (registros: InspecaoPanorama[], frente: string) => {
    try {
      return { avisos: montarPanorama(registros, fonteAgenda.listar(), frente), erro: '' }
    } catch {
      return {
        avisos: montarPanorama(registros, [], frente),
        erro: 'Não foi possível consultar os agendamentos deste dispositivo.',
      }
    }
  }
}
