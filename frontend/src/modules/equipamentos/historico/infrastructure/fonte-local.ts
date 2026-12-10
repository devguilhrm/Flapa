import type { Equipamento } from '../../cadastro/domain/dados'
import type { Evento } from '../../../indicadores/historico/domain/dados'
import type { Agendamento } from '../../../inspecoes/agenda/domain/dados'
import type { Inspecao } from '../../../../models/inspecoesModel'
import type { EventoFrota, FonteHistoricoFrota } from '../domain/dados'
import { diaBrasil, somarDias } from '../domain/calendario'

type Fontes = {
  equipamentos: () => Equipamento[]
  historico: () => Evento[]
  agenda: () => Agendamento[]
  inspecoes: () => (Inspecao & { exemplo?: boolean })[]
}

function ehCadastro(valor: unknown): valor is Equipamento {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'id' in valor &&
    typeof valor.id === 'string' &&
    'frota' in valor &&
    typeof valor.frota === 'string' &&
    'fabricante' in valor &&
    typeof valor.fabricante === 'string' &&
    'modelo' in valor &&
    typeof valor.modelo === 'string' &&
    'categoria' in valor &&
    typeof valor.categoria === 'string' &&
    'ativo' in valor &&
    typeof valor.ativo === 'boolean'
  )
}

function lerSnapshot(valor?: string): Equipamento | undefined {
  if (!valor) return
  try {
    const dados: unknown = JSON.parse(valor)
    if (ehCadastro(dados)) return dados
  } catch {
    /* A identificação antiga continua disponível quando não há snapshot válido. */
  }
}

function dataDaInspecao(valor: string | null, agora: Date): string | undefined {
  if (!valor) return
  const relativa = /^(Hoje|Ontem),?\s*(\d{1,2}):(\d{2})$/.exec(valor)
  const brasileira = /^(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}):(\d{2})$/.exec(valor)
  const iso = relativa
    ? `${somarDias(diaBrasil(agora), relativa[1] === 'Ontem' ? -1 : 0)}T${relativa[2].padStart(2, '0')}:${relativa[3]}:00-03:00`
    : brasileira
      ? `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}T${brasileira[4]}:${brasileira[5]}:00-03:00`
      : valor
  const data = new Date(iso)
  if (Number.isFinite(data.getTime())) return data.toISOString()
}

export function criarFonteHistoricoFrota(fontes: Fontes): FonteHistoricoFrota {
  return {
    listar(agora) {
      const avisos: string[] = []
      function ler<T>(fonte: () => T[], nome: string): T[] {
        try {
          return fonte()
        } catch {
          avisos.push(`${nome} indisponível neste dispositivo.`)
          return []
        }
      }
      const equipamentos = ler(fontes.equipamentos, 'Cadastro da frota')
      const eventos: EventoFrota[] = []
      const cadastro = (
        id: string | undefined,
        frota: string,
        categoria: string,
        descricao: string,
        frente: string,
      ): Equipamento =>
        equipamentos.find((item) => item.id === id || item.frota === frota) ?? {
          id: id ?? frota,
          frota,
          categoria,
          fabricante: '',
          modelo: descricao,
          frenteAtual: frente,
          ativo: false,
        }

      for (const [indice, item] of ler(fontes.historico, 'Histórico de equipamentos').entries()) {
        if (item.entidade !== 'equipamento') continue
        const equipamento =
          lerSnapshot(item.cadastroJson) ??
          cadastro(item.equipamentoId, item.frota, item.categoria, item.descricao, item.frente)
        const tipo =
          item.situacao === 'EXCLUIDO'
            ? 'excluido'
            : item.inicial
              ? equipamento.criadoEm
                ? 'adicionado'
                : 'registro-inicial'
              : 'alterado'
        const inicio =
          tipo === 'adicionado' && equipamento.criadoEm ? equipamento.criadoEm : item.quando
        if (!Number.isFinite(Date.parse(inicio))) continue
        eventos.push({
          id: `cadastro:${item.id}:${indice}`,
          tipo,
          inicio,
          equipamento,
          titulo:
            tipo === 'adicionado'
              ? 'Equipamento adicionado'
              : tipo === 'excluido'
                ? 'Equipamento excluído'
                : tipo === 'alterado'
                  ? 'Cadastro modificado'
                  : 'Primeiro registro observado',
          descricao: `${item.descricao} · ${item.situacao === 'EXCLUIDO' ? 'Removido do cadastro local' : item.situacao === 'ATIVO' ? 'Cadastro ativo' : 'Cadastro inativo'}`,
          exemplo: Boolean(item.exemplo),
        })
      }
      for (const item of ler(fontes.agenda, 'Agenda de inspeções')) {
        if (!Number.isFinite(Date.parse(item.programadaPara))) continue
        eventos.push({
          id: `agenda:${item.id}`,
          tipo: 'agendamento',
          inicio: item.programadaPara,
          titulo:
            item.situacao === 'CANCELADA'
              ? 'Agendamento cancelado'
              : item.situacao === 'ATENDIDA'
                ? 'Agendamento atendido'
                : 'Inspeção agendada',
          descricao: `${item.checklist} · ${item.inspetor}`,
          equipamento: cadastro(
            item.equipamentoId,
            item.frota,
            item.categoria,
            item.equipamento,
            item.frente,
          ),
          exemplo: Boolean(item.exemplo),
        })
      }
      for (const item of ler(fontes.inspecoes, 'Inspeções')) {
        const referencia =
          item.revisao_atual?.finalizada_em_dispositivo ??
          item.dataFim ??
          item.revisao_atual?.iniciada_em_dispositivo ??
          item.dataInicio
        const inicio = dataDaInspecao(referencia, agora)
        if (!inicio) continue
        eventos.push({
          id: `inspecao:${item.id}`,
          tipo: 'inspecao',
          inicio,
          titulo:
            item.status === 'CONCLUIDA'
              ? 'Inspeção concluída'
              : item.status === 'CANCELADA'
                ? 'Inspeção cancelada'
                : 'Inspeção em andamento',
          descricao: `${item.codigo} · ${item.inspetor} · ${item.modeloChecklist}`,
          equipamento: cadastro(
            item.equipamento_id,
            item.frota,
            item.categoria,
            item.equipamento,
            '',
          ),
          exemplo: Boolean(item.exemplo),
        })
      }
      return { eventos, avisos, oficinaDisponivel: false }
    },
  }
}
