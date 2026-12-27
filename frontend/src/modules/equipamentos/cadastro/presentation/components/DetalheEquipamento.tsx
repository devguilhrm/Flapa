import { DecisaoLiberacao } from '../../../api/presentation/DecisaoLiberacao'
import { useEffect, useRef } from 'react'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import { disponibilidades, situacoesOperacionais, type Equipamento } from '../../domain/dados'

type Props = { equipamento: Equipamento; aoFechar: () => void; aoEditar: () => void }

function CampoDetalhe({ rotulo, valor }: { rotulo: string; valor?: string | null }) {
  return (
    <div>
      <dt>{rotulo}</dt>
      <dd>{valor || 'Não informado'}</dd>
    </div>
  )
}

export function DetalheEquipamento({
  equipamento,
  aoFechar,
  aoEditar,
  central,
}: Props & { central?: boolean }) {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titulo.current?.focus()
  }, [])

  return (
    <aside
      id="equip-ficha"
      className="equip-detalhe"
      aria-label={'Cadastro de ' + equipamento.frota}
    >
      <header className="equip-detalhe-topo">
        <p className="equip-sobretitulo">Ficha do equipamento</p>
        <button
          className="equip-botao-icone"
          type="button"
          onClick={aoFechar}
          aria-label="Fechar detalhes"
        >
          ×
        </button>
      </header>
      <div className="equip-detalhe-identidade">
        <span className="equip-detalhe-icone">
          <IconeEquipamento categoria={equipamento.categoria} />
        </span>
        <h2 ref={titulo} tabIndex={-1}>
          {equipamento.frota}
        </h2>
        <p>
          {equipamento.fabricante} {equipamento.modelo}
        </p>
        <span className="equip-selo" data-ativo={equipamento.ativo}>
          {equipamento.ativo ? 'Ativo' : 'Inativo'}
        </span>
      </div>
      {central && <DecisaoLiberacao equipamentoId={equipamento.id} />}
      <h3>Identificação e localização</h3>
      <dl className="equip-campos-detalhe">
        <CampoDetalhe rotulo="Ano de fabricação" valor={equipamento.anoFabricacao} />
        <CampoDetalhe rotulo="Código interno" valor={equipamento.codigoInterno} />
        <CampoDetalhe rotulo="Identificador QR" valor={equipamento.qr_token} />
        <CampoDetalhe rotulo="Categoria" valor={equipamento.categoria} />
        <CampoDetalhe rotulo="Patrimônio" valor={equipamento.patrimonio} />
        <CampoDetalhe rotulo="Placa" valor={equipamento.placa} />
        <CampoDetalhe rotulo="Número de série" valor={equipamento.numeroSerie} />
        <CampoDetalhe rotulo="Frente atual" valor={equipamento.frenteAtual} />
        {central && (
          <>
            <CampoDetalhe
              rotulo="Disponibilidade"
              valor={equipamento.disponibilidade && disponibilidades[equipamento.disponibilidade]}
            />
            <CampoDetalhe
              rotulo="Operação"
              valor={equipamento.operacao && situacoesOperacionais[equipamento.operacao]}
            />
          </>
        )}
        <div>
          <dt>Entrada na frota / empresa</dt>
          <dd>
            {equipamento.entradaFrotaEm ? (
              <time dateTime={equipamento.entradaFrotaEm}>
                {equipamento.entradaFrotaEm.split('-').reverse().join('/')}
              </time>
            ) : (
              'Não informada'
            )}
            {equipamento.entradaFrotaDemonstrativa && (
              <small className="equip-data-demonstrativa">Data demonstrativa</small>
            )}
          </dd>
        </div>
      </dl>
      <p className="equip-detalhe-aviso">
        <Icone nome="info" tamanho={18} /> A situação cadastral não representa liberação automática
        para operação.
      </p>
      <button className="equip-botao equip-botao-primario" type="button" onClick={aoEditar}>
        Editar cadastro <Icone nome="seta" tamanho={17} />
      </button>
    </aside>
  )
}
