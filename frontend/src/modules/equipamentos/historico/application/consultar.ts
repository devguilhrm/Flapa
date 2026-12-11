import { consultarEquipamentos } from '../../cadastro/application/consultar'
import type { FiltrosEquipamentos } from '../../cadastro/domain/filtros'
import { validarPeriodoEventos } from '../../cadastro/domain/filtros'
import { diaBrasil, resumirEventos, somarDias } from '../domain/calendario'
import type { EventoFrota, FonteHistoricoFrota, PeriodoCalendario } from '../domain/dados'

export function criarConsultaHistoricoFrota(fonte: FonteHistoricoFrota) {
  return (
    filtros: FiltrosEquipamentos,
    busca: string,
    periodo: PeriodoCalendario,
    agora = new Date(),
  ) => {
    const erro = validarPeriodoEventos(periodo.inicio, periodo.fim)
    if (erro) throw new Error(erro)
    const dados = fonte.listar(agora)
    const eventos = dados.eventos
      .filter((evento) => {
        const inicio = diaBrasil(new Date(evento.inicio))
        const fim = diaBrasil(new Date(evento.fim ?? evento.inicio))
        return (
          inicio <= periodo.fim &&
          fim >= periodo.inicio &&
          consultarEquipamentos([evento.equipamento], busca, filtros).length > 0
        )
      })
      .sort((a, b) => a.inicio.localeCompare(b.inicio))
    const porDia: Record<string, EventoFrota[]> = {}
    for (const evento of eventos) {
      const inicio = diaBrasil(new Date(evento.inicio))
      const fim = diaBrasil(new Date(evento.fim ?? evento.inicio))
      for (
        let dia = inicio > periodo.inicio ? inicio : periodo.inicio;
        dia <= fim && dia <= periodo.fim;
        dia = somarDias(dia, 1)
      ) {
        const eventosDoDia = porDia[dia] ?? []
        eventosDoDia.push(evento)
        porDia[dia] = eventosDoDia
      }
    }
    return {
      ...dados,
      eventos,
      porDia,
      resumo: resumirEventos(eventos, dados.oficinaDisponivel, periodo),
    }
  }
}
