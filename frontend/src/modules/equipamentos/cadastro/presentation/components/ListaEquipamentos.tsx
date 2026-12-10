import type { Equipamento } from '../../domain/dados'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'

type Props = {
  equipamentos: Equipamento[]
  idSelecionado?: string
  aoSelecionar: (id: string) => void
  semCadastros: boolean
  aoLimparFiltros: () => void
  aoCadastrar: () => void
}

export function ListaEquipamentos({
  equipamentos,
  idSelecionado,
  aoSelecionar,
  semCadastros,
  aoLimparFiltros,
  aoCadastrar,
}: Props) {
  return (
    <section className="equip-lista" aria-label="Frota cadastrada">
      {equipamentos.length > 0 ? (
        <div className="equip-tabela-rolagem">
          <table className="equip-tabela">
            <caption className="visually-hidden">
              Frota cadastrada. Selecione um equipamento para consultar o cadastro.
            </caption>
            <thead>
              <tr>
                <th scope="col">Equipamento</th>
                <th scope="col">Identificação</th>
                <th scope="col">Frente</th>
                <th scope="col">Situação</th>
                <th scope="col">
                  <span className="visually-hidden">Ação</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {equipamentos.map((item) => (
                <tr
                  key={item.id}
                  data-selecionado={idSelecionado === item.id}
                  onClick={(evento) => {
                    if (!(evento.target instanceof Element) || !evento.target.closest('button'))
                      aoSelecionar(item.id)
                  }}
                >
                  <td data-label="Equipamento">
                    <div className="equip-identidade">
                      <span className="equip-categoria-icone">
                        <IconeEquipamento categoria={item.categoria} />
                      </span>
                      <div>
                        <strong>{item.frota}</strong>
                        <span>
                          {item.fabricante} {item.modelo}
                        </span>
                        <small>{item.categoria}</small>
                      </div>
                    </div>
                  </td>
                  <td data-label="Identificação">
                    <span className="equip-identificacao-valor">
                      {item.placa || item.patrimonio || 'Não informado'}
                    </span>
                  </td>
                  <td data-label="Frente">{item.frenteAtual || 'Não atribuída'}</td>
                  <td data-label="Situação">
                    <span className="equip-selo" data-ativo={item.ativo}>
                      {item.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="equip-abrir"
                      type="button"
                      data-equipamento={item.id}
                      onClick={() => aoSelecionar(item.id)}
                      aria-label={'Abrir ' + item.frota}
                      aria-expanded={idSelecionado === item.id}
                      aria-controls={idSelecionado === item.id ? 'equip-ficha' : undefined}
                    >
                      <span>Consultar</span>
                      <Icone nome="seta" tamanho={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="equip-vazio">
          <span className="equip-vazio-icone">
            <Icone nome={semCadastros ? 'equipamentos' : 'busca'} tamanho={28} />
          </span>
          <h3>{semCadastros ? 'Sua frota começa aqui' : 'Não encontramos esta frota'}</h3>
          <p>
            {semCadastros
              ? 'Cadastre o primeiro equipamento para consultar sua identificação e situação.'
              : 'Nenhum equipamento encontrado com esses filtros.'}
          </p>
          <button
            className="equip-botao equip-botao-secundario"
            type="button"
            onClick={semCadastros ? aoCadastrar : aoLimparFiltros}
          >
            {semCadastros ? 'Cadastrar primeiro equipamento' : 'Limpar filtros'}
          </button>
        </div>
      )}
    </section>
  )
}
