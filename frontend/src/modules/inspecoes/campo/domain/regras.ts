import type { EstadoInspecaoCampo, GrupoCampo } from './dados'

export function pendenciasCampo(estado: EstadoInspecaoCampo, gruposCampo: GrupoCampo[]): string[] {
  const pendencias: string[] = []
  for (const grupo of gruposCampo)
    for (const item of grupo.itens) {
      const resposta = estado.respostas[item.numero]
      if (!resposta)
        pendencias.push(`${String(item.numero).padStart(2, '0')} ${item.titulo}: sem resposta`)
      if (resposta === 'nao-conforme' && !estado.ocorrencias[item.numero]?.descricao.trim()) {
        pendencias.push(
          `${String(item.numero).padStart(2, '0')} ${item.titulo}: descreva a ocorrência`,
        )
      }
    }
  return pendencias
}
