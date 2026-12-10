import { useState } from 'react'
import type { Equipamento } from '../../../../modules/equipamentos/cadastro/domain/dados'
import { AbasDeslizantes } from '../../../../components/navigation/AbasDeslizantes'
import { IconeEquipamento } from '../../../../components/Icone'

const normalizar = (valor: string) =>
  valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')

export function EquipamentoSeletor({
  equipamentos,
  equipamentoId,
  aoSelecionar,
  aoContinuar,
}: {
  equipamentos: Equipamento[]
  equipamentoId: string
  aoSelecionar: (id: string) => void
  aoContinuar: () => void
}) {
  const [termo, definirTermo] = useState('')
  const [categoria, definirCategoria] = useState('todas')
  const categorias = [...new Set(equipamentos.map((equipamento) => equipamento.categoria))].sort(
    (a, b) => a.localeCompare(b, 'pt-BR'),
  )
  const filtrosCategoria = [
    { valor: 'todas', rotulo: 'Todas' },
    ...categorias.map((valor) => ({ valor, rotulo: valor })),
  ]
  const resultados = equipamentos.filter((equipamento) => {
    const campos = [
      equipamento.frota,
      equipamento.patrimonio,
      equipamento.placa,
      equipamento.numeroSerie,
      equipamento.modelo,
      equipamento.fabricante,
      equipamento.categoria,
      equipamento.frenteAtual,
    ]
    return (
      (categoria === 'todas' || equipamento.categoria === categoria) &&
      (!termo.trim() ||
        campos.some((campo) => campo && normalizar(campo).includes(normalizar(termo.trim()))))
    )
  })
  const selecionado = equipamentos.find((equipamento) => equipamento.id === equipamentoId)

  return (
    <div className="seletor-equipamento-pagina">
      <header className="seletor-equipamento-heading">
        <p className="eyebrow">NOVA INSPEÇÃO · ETAPA 1 DE 2</p>
        <h1>Escolha o equipamento</h1>
        <p className="subtitle">Pesquise a frota e confira os dados antes de abrir o checklist.</p>
      </header>
      <section className="seletor-equipamento-pesquisa panel" aria-label="Pesquisar equipamento">
        <label htmlFor="pesquisa-equipamento">
          Buscar por frota, modelo, fabricante, placa ou frente
        </label>
        <input
          id="pesquisa-equipamento"
          type="search"
          value={termo}
          onChange={(evento) => definirTermo(evento.target.value)}
          placeholder="Ex.: FL-001 ou Caterpillar"
          autoComplete="off"
        />
        {categorias.length > 1 && (
          <AbasDeslizantes
            className="filtros-equipamento"
            filtro
            valor={categoria}
            aoAlterar={definirCategoria}
            rotulo="Filtrar equipamentos por categoria"
            opcoes={filtrosCategoria}
          />
        )}
        <p className="seletor-equipamento-contagem" aria-live="polite">
          {resultados.length}{' '}
          {resultados.length === 1 ? 'equipamento encontrado' : 'equipamentos encontrados'}
        </p>
        <div
          className="seletor-equipamento-resultados"
          role="group"
          aria-label="Resultados da pesquisa"
        >
          {resultados.map((equipamento) => (
            <button
              key={equipamento.id}
              type="button"
              className={`opcao-equipamento${equipamento.id === equipamentoId ? ' selecionado' : ''}`}
              aria-pressed={equipamento.id === equipamentoId}
              onClick={() => aoSelecionar(equipamento.id)}
            >
              <IconeEquipamento categoria={equipamento.categoria} />
              <span>
                <strong>{equipamento.frota}</strong>
                <small>
                  {equipamento.fabricante} {equipamento.modelo}
                </small>
              </span>
              <span className="opcao-equipamento-categoria">{equipamento.categoria}</span>
            </button>
          ))}
          {!resultados.length && (
            <p className="seletor-equipamento-vazio">
              Nenhum equipamento corresponde à busca. Tente outro termo ou categoria.
            </p>
          )}
        </div>
      </section>
      {selecionado && (
        <section
          className="equipamento-confirmacao panel"
          aria-labelledby="equipamento-confirmacao-titulo"
        >
          <div className="equipamento-confirmacao-topo">
            <span className="equipamento-confirmacao-icone">
              <IconeEquipamento categoria={selecionado.categoria} />
            </span>
            <div>
              <p className="eyebrow">EQUIPAMENTO SELECIONADO</p>
              <h2 id="equipamento-confirmacao-titulo">{selecionado.frota}</h2>
              <p>
                {selecionado.fabricante} {selecionado.modelo}
              </p>
            </div>
          </div>
          <dl className="equipamento-detalhes">
            <div>
              <dt>Categoria</dt>
              <dd>{selecionado.categoria}</dd>
            </div>
            <div>
              <dt>Frente</dt>
              <dd>{selecionado.frenteAtual || 'Não informada'}</dd>
            </div>
            <div>
              <dt>Patrimônio</dt>
              <dd>{selecionado.patrimonio || 'Não informado'}</dd>
            </div>
            <div>
              <dt>Placa</dt>
              <dd>{selecionado.placa || 'Não informada'}</dd>
            </div>
          </dl>
          <button
            className="button primary equipamento-confirmacao-continuar"
            type="button"
            onClick={aoContinuar}
          >
            Confirmar e abrir checklist <span aria-hidden="true">→</span>
          </button>
        </section>
      )}
    </div>
  )
}
