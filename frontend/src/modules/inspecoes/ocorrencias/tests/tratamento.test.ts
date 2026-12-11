import { describe, expect, it } from 'vitest'
import { tratarOcorrencia, encaminharOcorrencia, ErroRegraTratamento } from '../domain/tratamento'
import { criarOcorrencias } from '../application/gerenciar'
import { naoConformidadesIniciais } from '../infrastructure/exemplos'

const contexto = { agora: new Date('2026-12-10T12:00:00-03:00'), ator: 'Inspetor de teste' }
const atualizacao = {
  responsavel: 'Inspetor de teste',
  prazo: '10/12/2026',
  situacao: 'RESOLVIDA' as const,
  acaoCorretiva: '  Mangueira substituída  ',
  evidenciaPosterior: ' foto-1 ',
  correcaoVerificada: true,
}

describe('Tratamento fora do React', () => {
  it('rejeita conclusão sem a verificação exigida', () => {
    expect(() =>
      tratarOcorrencia(
        naoConformidadesIniciais[0],
        { ...atualizacao, correcaoVerificada: false },
        contexto,
      ),
    ).toThrow(ErroRegraTratamento)
  })
  it('normaliza o comando e preserva o registro anterior', () => {
    const anterior = structuredClone(naoConformidadesIniciais[0])
    const nova = tratarOcorrencia(anterior, atualizacao, contexto)
    expect(nova.acaoCorretiva).toBe('Mangueira substituída')
    expect(nova.evidenciaPosterior).toBe('foto-1')
    expect(nova.historico.at(-1)?.ator).toBe(contexto.ator)
    expect(anterior).toEqual(naoConformidadesIniciais[0])
  })
  it('não duplica o evento de encaminhamento já registrado', () => {
    const primeiro = encaminharOcorrencia(naoConformidadesIniciais[0], contexto)
    expect(encaminharOcorrencia(primeiro, contexto).historico).toHaveLength(
      primeiro.historico.length,
    )
  })
  it('restaura as ocorrências anteriores quando o observador de histórico falha', () => {
    let itens = structuredClone(naoConformidadesIniciais)
    let chamadas = 0
    const caso = criarOcorrencias(
      {
        ler: () => structuredClone(itens),
        salvar: (novos) => {
          itens = structuredClone(novos)
        },
      },
      () => {
        if (++chamadas === 2) throw new Error('Histórico indisponível')
      },
    )
    const novas = structuredClone(itens)
    novas[0].situacao = 'RESOLVIDA'
    expect(() => caso.salvar(novas)).toThrow('Histórico indisponível')
    expect(itens).toEqual(naoConformidadesIniciais)
  })
})
