import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { GrupoChecklist } from '../../domain/dados'
import '../styles/checklist-roteiro.css'

type Props = {
  grupos: GrupoChecklist[]
  grupoAtual?: string
  selecionarGrupo: (id: string) => void
}

export function NavegacaoGrupos({ grupos, grupoAtual, selecionarGrupo }: Props) {
  return (
    <nav className="check-navigation" aria-label="Grupos do checklist">
      <AbasDeslizantes
        filtro
        className="check-route-tabs"
        rotulo="Selecionar grupo do checklist"
        valor={grupoAtual ?? ''}
        aoAlterar={selecionarGrupo}
        opcoes={grupos.map((grupo) => ({
          valor: grupo.id,
          rotulo: grupo.titulo,
        }))}
      />
    </nav>
  )
}
