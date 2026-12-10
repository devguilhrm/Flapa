import { useState } from 'react'
import type { OcorrenciaConclusoes, RegistroConclusoes } from '../../domain/dados'
import { equipamentosComMaisNc } from '../../domain/regras'
import { intervaloProfundo, type AtalhoProfundo } from '../../domain/periodoProfundo'
import { IconeEquipamento } from '../../../../../components/Icone'

const atalhos: { tipo: AtalhoProfundo; nome: string }[] = [
  { tipo: 'hoje', nome: 'Hoje' },
  { tipo: 'ontem', nome: 'Ontem' },
  { tipo: 'semana', nome: 'Semana' },
  { tipo: 'mes', nome: 'Este mês' },
  { tipo: 'bimestre', nome: 'Bimestre' },
  { tipo: 'trimestre', nome: 'Trimestre' },
  { tipo: 'semestre', nome: 'Semestre' },
  { tipo: 'personalizado', nome: 'Personalizado' },
]

export function AnaliseProfunda({
  aberta,
  registros,
  ocorrencias,
  frente,
  categoria,
  aoFiltrar,
  mostrarCorrecao,
  aoMostrarCorrecao,
}: {
  aberta: boolean
  registros: RegistroConclusoes[]
  ocorrencias: OcorrenciaConclusoes[]
  frente: string
  categoria: string
  aoFiltrar: (filtro: { inicio: string; fim: string; categoria: string }) => void
  mostrarCorrecao: boolean
  aoMostrarCorrecao: () => void
}) {
  const [tipo, definirTipo] = useState<AtalhoProfundo>('mes')
  const [rascunho, definirRascunho] = useState(() => intervaloProfundo('mes', new Date()))
  const [personalizado, definirPersonalizado] = useState(rascunho)
  const intervalo = intervaloProfundo(tipo, new Date(), personalizado)
  const lista = equipamentosComMaisNc(
    registros,
    ocorrencias,
    frente,
    intervalo.inicio,
    intervalo.fim,
  ).filter((item) => !categoria || item.categoria === categoria)
  const categorias = [
    ...new Set(
      registros
        .filter((item) => item.categoria && (!frente || item.frente === frente))
        .map((item) => item.categoria!),
    ),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const atualizar = (novoIntervalo = intervalo, novaCategoria = categoria) =>
    aoFiltrar({ ...novoIntervalo, categoria: novaCategoria })
  const maximo = lista[0]?.nc ?? 1
  const valido = Boolean(rascunho.inicio && rascunho.fim && rascunho.inicio <= rascunho.fim)
  return (
    <aside
      className="conclusoes-profunda"
      data-open={aberta}
      aria-hidden={!aberta}
      inert={!aberta}
      aria-label="Análise profunda de não conformidades"
    >
      <div className="conclusoes-profunda-cabecalho">
        <strong>Aparelhos com mais NC</strong>
        <span>Inspeções concluídas por frota</span>
      </div>
      <div
        className="conclusoes-profunda-filtros"
        role="group"
        aria-label="Período da análise profunda"
      >
        {atalhos.map((item) => (
          <button
            type="button"
            key={item.tipo}
            aria-pressed={tipo === item.tipo}
            onClick={() => {
              definirTipo(item.tipo)
              atualizar(intervaloProfundo(item.tipo, new Date(), personalizado))
            }}
          >
            {item.nome}
          </button>
        ))}
      </div>
      <label className="conclusoes-profunda-tipo">
        Tipo de equipamento
        <select value={categoria} onChange={(evento) => atualizar(intervalo, evento.target.value)}>
          <option value="">Todos os tipos</option>
          {categorias.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      {tipo === 'personalizado' && (
        <div className="conclusoes-profunda-datas">
          <label>
            Início
            <input
              type="date"
              value={rascunho.inicio}
              onChange={(evento) =>
                definirRascunho((atual) => ({ ...atual, inicio: evento.target.value }))
              }
            />
          </label>
          <label>
            Fim
            <input
              type="date"
              value={rascunho.fim}
              onChange={(evento) =>
                definirRascunho((atual) => ({ ...atual, fim: evento.target.value }))
              }
            />
          </label>
          <button
            type="button"
            disabled={!valido}
            onClick={() => {
              definirPersonalizado(rascunho)
              atualizar(rascunho)
            }}
          >
            Aplicar
          </button>
          {!valido && <small role="alert">O início deve ser anterior ou igual ao fim.</small>}
        </div>
      )}
      <span className="conclusoes-profunda-intervalo">
        {new Intl.DateTimeFormat('pt-BR').format(new Date(`${intervalo.inicio}T12:00:00`))} a{' '}
        {new Intl.DateTimeFormat('pt-BR').format(new Date(`${intervalo.fim}T12:00:00`))}
      </span>
      {lista.length ? (
        <ol className="conclusoes-profunda-lista">
          {lista.map((item, indice) => (
            <li key={item.frota}>
              <span className="conclusoes-profunda-icone">
                <IconeEquipamento categoria={item.categoria} />
              </span>
              <div>
                <strong>
                  {item.frota} <em>#{indice + 1}</em>
                </strong>
                <small>
                  {item.categoria ?? 'Equipamento'} · {item.inspecoes}{' '}
                  {item.inspecoes === 1 ? 'inspeção' : 'inspeções'}
                </small>
                <span className="conclusoes-profunda-trilho">
                  <i style={{ width: `${(item.nc / maximo) * 100}%` }} />
                </span>
              </div>
              <b>{item.nc} NC</b>
            </li>
          ))}
        </ol>
      ) : (
        <p className="conclusoes-profunda-vazio">
          Nenhuma não conformidade encontrada neste período.
        </p>
      )}
      <button
        type="button"
        className="conclusoes-correcao-gatilho"
        aria-expanded={mostrarCorrecao}
        aria-controls="conclusoes-grafico-correcao"
        onClick={aoMostrarCorrecao}
      >
        {mostrarCorrecao ? 'Ocultar gráfico de correção' : 'Ver gráfico de correção'}
      </button>
    </aside>
  )
}
