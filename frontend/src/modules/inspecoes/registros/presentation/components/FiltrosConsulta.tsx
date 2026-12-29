import type { FiltrosConsulta as Criterios } from '../../domain/filtros'
import { rotulosCriticidade } from '../../domain/consulta'
import { FiltroPeriodoOcorrencias } from './FiltroPeriodoOcorrencias'

export function FiltrosConsulta({
  filtros,
  equipamentos,
  aoAlterar,
  rotuloPeriodo,
  incluirCriticidade = true,
}: {
  filtros: Criterios
  equipamentos: { id: string; frota: string; equipamento: string }[]
  aoAlterar: (filtros: Criterios) => void
  incluirCriticidade?: boolean
  rotuloPeriodo?: string
}) {
  return (
    <div className="filtros-ocorrencias-grade">
      <label className="campo-filtro-ocorrencia">
        <span>Equipamento / Frota</span>
        <select
          value={filtros.equipamento}
          onChange={(evento) => aoAlterar({ ...filtros, equipamento: evento.target.value })}
          aria-label="Filtrar por equipamento ou frota"
        >
          <option value="TODOS">Todos os equipamentos</option>
          {equipamentos.map((item) => (
            <option key={item.id} value={item.id}>
              {item.frota} · {item.equipamento}
            </option>
          ))}
        </select>
      </label>
      {incluirCriticidade && (
        <label className="campo-filtro-ocorrencia">
          <span>Criticidade</span>
          <select
            value={filtros.criticidade}
            onChange={(evento) =>
              aoAlterar({
                ...filtros,
                criticidade: evento.target.value as Criterios['criticidade'],
              })
            }
            aria-label="Filtrar por criticidade"
          >
            <option value="TODAS">Todas as criticidades</option>
            {Object.entries(rotulosCriticidade).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="campo-filtro-ocorrencia">
        <span>Período</span>
        <FiltroPeriodoOcorrencias
          inicio={filtros.inicio}
          fim={filtros.fim}
          rotulo={rotuloPeriodo}
          aoAlterarPeriodo={(inicio, fim) => aoAlterar({ ...filtros, inicio, fim })}
        />
      </div>
    </div>
  )
}
