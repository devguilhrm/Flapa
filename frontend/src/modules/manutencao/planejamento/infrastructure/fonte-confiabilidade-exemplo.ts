import type { FonteConfiabilidade } from '../domain/contratos'
import dados from './dados-demonstracao.json'

export const fonteConfiabilidadeExemplo: FonteConfiabilidade = {
  listar: () =>
    dados.confiabilidade.flatMap((equipamento) =>
      equipamento.meses.map((mes) => ({ equipamento: equipamento.equipamento, ...mes })),
    ),
}
