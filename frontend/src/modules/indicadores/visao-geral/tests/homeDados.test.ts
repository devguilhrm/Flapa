import { beforeEach, describe, expect, it } from 'vitest'
import { carregarHome } from '../../../../app/composicao/home'
import { inspecaoCampo } from '../../../../app/composicao/campo'
import { checklistService } from '../../../../app/composicao/modelos-checklist'
import { ocorrenciasService } from '../../../../app/composicao/ocorrencias'
import { estadoInicialCampo } from '../../../inspecoes/campo/infrastructure/exemplos'
import { chaveInspecaoCampo } from '../../../inspecoes/campo/infrastructure/repositorio-local'
import { calcularHome } from '../domain/calcular'
import { diaLocal, interpretarData } from '../domain/datas'

const agora = new Date('2026-11-24T16:00:00-03:00')
beforeEach(() => localStorage.clear())

describe('Consolidação da home', () => {
  it('lê os módulos sem criar uma inspeção de campo ao consultar', () => {
    const dados = carregarHome(agora)
    expect(dados.registros).toHaveLength(5)
    expect(new Set(dados.registros.map((item) => item.id)).size).toBe(5)
    expect(localStorage.getItem(chaveInspecaoCampo)).toBeNull()
    expect(calcularHome(dados, '', 7, agora).conformidade).toBeNull()
  })

  it('aplica frente e período, preservando o estoque de pendências', () => {
    const dados = carregarHome(agora)
    const norte = calcularHome(dados, 'Frente Norte', 7, agora)
    const sul = calcularHome(dados, 'Frente Sul', 7, agora)
    expect(norte.criticas.map((item) => item.codigo)).toEqual(['NC-024'])
    expect(norte.atrasadas.map((item) => item.codigo)).toEqual(['NC-024'])
    expect(sul.criticas).toHaveLength(0)
    expect(norte.concluidas.map((item) => item.codigo)).toEqual(['INS-001'])
    expect(norte.serie.reduce((total, item) => total + item.valor, 0)).toBe(norte.concluidas.length)
    expect(norte.periodo.every((item) => item.frente === 'Frente Norte')).toBe(true)
    expect(calcularHome(dados, 'Frente inexistente', 30, agora).registros).toHaveLength(0)
  })

  it('conta a confirmação de campo uma vez e exclui N/A da conformidade', () => {
    const campo = estadoInicialCampo()
    campo.etapa = 'conclusao'
    campo.confirmadoEm = agora.toISOString()
    localStorage.setItem(chaveInspecaoCampo, JSON.stringify(campo))
    const resumo = calcularHome(carregarHome(agora), 'Mina Norte', 7, agora)
    expect(resumo.registros).toHaveLength(1)
    expect(resumo.envio).toHaveLength(1)
    expect(resumo.concluidas).toHaveLength(1)
    expect(resumo.conforme).toBe(10)
    expect(resumo.nc).toBe(1)
    expect(resumo.conformidade).toBe(91)
    expect(resumo.serie.at(-1)?.valor).toBe(1)
  })

  it('não apresenta preparo de campo como inspeção iniciada', () => {
    const campo = estadoInicialCampo()
    campo.etapa = 'preparo'
    localStorage.setItem(chaveInspecaoCampo, JSON.stringify(campo))
    const resumo = calcularHome(carregarHome(agora), 'Mina Norte', 7, agora)
    expect(resumo.emAndamento).toHaveLength(0)
    expect(resumo.registros).toHaveLength(0)
  })

  it('preserva confirmações e contagens de envio ao iniciar outra inspeção', () => {
    const campo = {
      ...estadoInicialCampo(),
      etapa: 'conclusao' as const,
      confirmadoEm: agora.toISOString(),
    }
    localStorage.setItem(chaveInspecaoCampo, JSON.stringify(campo))
    const nova = inspecaoCampo.nova()
    let resumo = calcularHome(carregarHome(agora), 'Mina Norte', 7, agora)
    expect(resumo.concluidas).toHaveLength(1)
    expect(resumo.envio).toHaveLength(1)
    inspecaoCampo.salvar({ ...nova, etapa: 'conclusao', confirmadoEm: agora.toISOString() })
    resumo = calcularHome(carregarHome(agora), 'Mina Norte', 7, agora)
    expect(resumo.concluidas).toHaveLength(2)
    expect(resumo.envio).toHaveLength(2)
    expect(new Set(resumo.envio.map((item) => item.id)).size).toBe(2)
  })

  it('reutiliza respostas salvas e mantém rascunhos distintos por identidade', () => {
    const modelo = checklistService.listarModelos()[0]
    const item = modelo.grupos[0].itens[0]
    checklistService.salvarRascunho(modelo.id, '1', {
      [item.id]: { condicao: 'CONFORME', observacao: '' },
    })
    const primeiro = carregarHome(agora)
    const segundo = carregarHome(agora)
    expect(primeiro.registros.map((item) => item.id)).toEqual(
      segundo.registros.map((item) => item.id),
    )
    const rascunho = primeiro.registros.find((item) => item.id.startsWith('rascunho-'))
    expect(rascunho?.destino).toBe('/checklist?equipamentoId=1')
    expect(rascunho?.progresso).toBeGreaterThan(0)
    expect(rascunho?.pendencias).toBeGreaterThan(0)
    const administrativo = calcularHome(primeiro, '', 7, agora)
    expect(administrativo.registros.every((item) => item.situacao !== 'RASCUNHO')).toBe(true)
    expect(administrativo.emAndamento.map((item) => item.codigo)).toEqual(['INS-024'])
  })

  it('reflete tratamentos persistidos sem recriar ocorrências iniciais', () => {
    const itens = ocorrenciasService.listar()
    itens[0].situacao = 'RESOLVIDA'
    itens[0].correcaoVerificada = true
    ocorrenciasService.salvar(itens)
    const resumo = calcularHome(carregarHome(agora), '', 7, agora)
    expect(resumo.criticas).toHaveLength(0)
    expect(resumo.prioridades).toHaveLength(2)
  })

  it('interpreta datas explícitas e preserva o dia de São Paulo', () => {
    expect(diaLocal(interpretarData('Hoje, 14:00', agora)!)).toBe('2026-11-24')
    expect(diaLocal(interpretarData('Ontem, 17:00', agora)!)).toBe('2026-11-23')
    expect(interpretarData('24/11/2026, 14:00')?.toISOString()).toBe('2026-11-24T17:00:00.000Z')
    expect(interpretarData('A definir')).toBeUndefined()
    expect(interpretarData('0')).toBeUndefined()
    expect(
      interpretarData('2026-11-24T02:00:00Z') && diaLocal(new Date('2026-11-24T02:00:00Z')),
    ).toBe('2026-11-23')
  })
})
