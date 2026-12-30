import { pendenciasCampo } from '../../../inspecoes/api/domain'
import type { FonteHome } from '../domain/contratos'
import type { DadosHome, RegistroHome } from '../domain/dados'
import { interpretarData } from '../domain/datas'
import { resumoRespostas } from '../domain/respostas'

export function consolidarHome(fonte: FonteHome, agora = new Date()): DadosHome {
  const { grupos: gruposCampo, equipamentos: equipamentosCampo } = fonte.definicaoCampo()
  const equipamentos = fonte.equipamentos()
  const registros: RegistroHome[] = []
  const modelos = fonte.modelos()
  const idsExemplo = fonte.idsExemplo()

  for (const inspecao of fonte.demonstrativas()) {
    const equipamento = equipamentos.find((item) => item.id === inspecao.equipamento_id)
    const modelo = modelos.find((item) => item.categoria === equipamento?.categoria)
    const salvo = fonte.rascunhoInspecao(inspecao.id)
    const resumo = salvo && modelo ? resumoRespostas(modelo, salvo) : undefined
    registros.push({
      ...inspecao,
      frota: equipamento?.frota ?? 'Cadastro indisponível',
      categoria: equipamento?.categoria ?? '',
      frente: equipamento?.frenteAtual ?? 'Sem frente',
      modelo: inspecao.titulo,
      inicio: interpretarData(inspecao.iniciadaEm, agora),
      progresso: resumo?.progresso ?? inspecao.progresso,
      pendencias: resumo?.pendencias,
      destino: `/inspecoes/${inspecao.id}/checklist`,
      respostasConcluidas: { conforme: 0, nc: 0 },
      exemplo: true,
    })
  }
  for (const inspecao of fonte.inspecoes()) {
    const equipamento = equipamentos.find((item) => item.id === inspecao.equipamento_id)
    registros.push({
      id: inspecao.id,
      codigo: inspecao.codigo,
      equipamento_id: inspecao.equipamento_id,
      frota: inspecao.frota,
      categoria: inspecao.categoria,
      frente: equipamento?.frenteAtual ?? 'Sem frente',
      modelo: inspecao.modeloChecklist,
      responsavel: inspecao.inspetor,
      situacao:
        inspecao.status === 'CONCLUIDA' && inspecao.resultado === 'PENDENTE'
          ? 'AGUARDANDO_VALIDACAO'
          : inspecao.status,
      resultado: inspecao.resultado,
      inicio: interpretarData(inspecao.dataInicio),
      conclusao:
        inspecao.status === 'CONCLUIDA' && inspecao.dataFim
          ? interpretarData(inspecao.dataFim)
          : undefined,
      progresso: inspecao.status === 'CONCLUIDA' ? 100 : 0,
      destino: `/inspecoes?busca=${encodeURIComponent(inspecao.codigo)}`,
      respostasConcluidas: { conforme: 0, nc: 0 },
      exemplo: idsExemplo.has(inspecao.id),
    })
  }
  for (const equipamento of equipamentos) {
    const modelo = modelos.find((item) => item.categoria === equipamento.categoria)
    if (!modelo) continue
    const respostas = fonte.rascunhoChecklist(modelo.id, equipamento.id)
    if (!respostas) continue
    registros.push({
      id: `rascunho-${modelo.id}-${equipamento.id}`,
      codigo: 'Rascunho local',
      equipamento_id: equipamento.id,
      frota: equipamento.frota,
      categoria: equipamento.categoria,
      frente: equipamento.frenteAtual ?? 'Sem frente',
      modelo: modelo.nome,
      responsavel: 'Neste dispositivo',
      situacao: 'RASCUNHO',
      ...resumoRespostas(modelo, respostas),
      destino: `/checklist?equipamentoId=${equipamento.id}`,
      respostasConcluidas: { conforme: 0, nc: 0 },
    })
  }
  for (const estado of fonte.campos()) {
    if (estado.etapa !== 'selecao') {
      const equipamento =
        equipamentosCampo.find((item) => item.id === estado.equipamentoId) ?? equipamentosCampo[0]
      const respostas = gruposCampo
        .flatMap((grupo) => grupo.itens)
        .map((item) => estado.respostas[item.numero])
      const concluida = estado.etapa === 'conclusao' && !!estado.confirmadoEm
      registros.push({
        id: estado.id ?? 'campo-local',
        codigo: estado.codigo ?? 'Inspeção de campo',
        origem: 'CAMPO_DEMO',
        equipamento_id: equipamento.id,
        frota: equipamento.id,
        categoria: equipamento.categoria,
        frente: estado.frente,
        modelo: 'Checklist pré-uso',
        responsavel: 'Marcos Oliveira',
        situacao: concluida
          ? 'CONCLUIDA'
          : estado.etapa === 'preparo'
            ? 'RASCUNHO'
            : 'EM_ANDAMENTO',
        conclusao: concluida ? interpretarData(estado.confirmadoEm!) : undefined,
        inicio: estado.iniciadaEm ? interpretarData(estado.iniciadaEm) : undefined,
        progresso: Math.round((respostas.filter(Boolean).length / respostas.length) * 100),
        pendencias: pendenciasCampo(estado, gruposCampo).length,
        destino: `/inspecao-campo?inspecaoId=${encodeURIComponent(estado.id ?? 'campo-local')}`,
        respostasConcluidas: concluida
          ? {
              conforme: respostas.filter((item) => item === 'conforme').length,
              nc: respostas.filter((item) => item === 'nao-conforme').length,
            }
          : { conforme: 0, nc: 0 },
      })
    }
  }
  const ocorrencias = fonte.ocorrencias().map((item) => ({
    ...item,
    categoria: equipamentos.find((equipamento) => equipamento.id === item.equipamentoId)?.categoria,
    frente:
      equipamentos.find((equipamento) => equipamento.id === item.equipamentoId)?.frenteAtual ??
      'Sem frente',
    prazoData: interpretarData(item.prazo, agora),
  }))
  return {
    registros: [...new Map(registros.map((item) => [item.id, item])).values()],
    equipamentos,
    ocorrencias,
  }
}
