import { Icone, type NomeIcone } from '../../../../../components/Icone'
import { useContagemResumo } from '../hooks/useContagemResumo'

type Props = { cadastrados: number; ativos: number }

export function ResumoEquipamentos({ cadastrados, ativos }: Props) {
  const progresso = useContagemResumo()
  const indicadores: {
    titulo: string
    descricao: string
    total: number
    tom: string
    icone: NomeIcone
  }[] = [
    {
      titulo: 'Cadastrados',
      descricao: 'Frota cadastrada',
      total: cadastrados,
      tom: 'azul',
      icone: 'equipamentos',
    },
    {
      titulo: 'Ativos',
      descricao: 'Condição cadastral',
      total: ativos,
      tom: 'petroleo',
      icone: 'checklist',
    },
    {
      titulo: 'Inativos',
      descricao: 'Fora da lista ativa',
      total: cadastrados - ativos,
      tom: 'neutro',
      icone: 'equipamentos',
    },
  ]

  return (
    <section className="equip-resumos" aria-label="Resumo de equipamentos">
      {indicadores.map((indicador) => (
        <article key={indicador.titulo} className="equip-resumo" data-tom={indicador.tom}>
          <div>
            <small>{indicador.titulo}</small>
            <Icone nome={indicador.icone} tamanho={22} />
          </div>
          <strong>
            <span aria-hidden="true">{Math.floor(indicador.total * progresso)}</span>
            <span className="equip-numero-acessivel">{indicador.total}</span>
          </strong>
          <span>{indicador.descricao}</span>
        </article>
      ))}
    </section>
  )
}
