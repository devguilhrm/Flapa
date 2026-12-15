import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { IconeFecharPopup } from '../../../../../components/feedback/IconePopup'
import { Icone } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import type { Equipamento } from '../../domain/dados'
import type { ReferenciasFrota } from '../../domain/cadastro-central'
import { useFechamentoModal } from '../hooks/useFechamentoModal'

type Rascunho = Omit<Equipamento, 'id'>
type Props = {
  editando: boolean
  rascunho: Rascunho
  erro: string
  aoAlterar: (campo: keyof Rascunho, valor: string | boolean) => void
  aoSalvar: (evento: FormEvent<HTMLFormElement>) => boolean | Promise<boolean>
  aoFechar: () => void
  conflito?: Equipamento | null
  aoReaplicar?: () => void
  aoUsarCentral?: () => void
  referencias?: ReferenciasFrota
}

export function FormularioEquipamento({
  editando,
  rascunho,
  erro,
  aoAlterar,
  aoSalvar,
  aoFechar,
  referencias,
  conflito,
  aoReaplicar,
  aoUsarCentral,
}: Props) {
  const [enviando, definirEnviando] = useState(false)
  const fabricante = referencias?.fabricantes.find((item) => item.nome === rascunho.fabricante)
  const categoria = referencias?.categorias.find((item) => item.nome === rascunho.categoria)
  const modelos =
    referencias?.modelos.filter(
      (item) => item.fabricanteId === fabricante?.id && item.categoriaId === categoria?.id,
    ) ?? []
  const { fechar, classeModal, fechando } = useFechamentoModal(aoFechar)
  const dialogo = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const elemento = dialogo.current
    const origem = document.activeElement
    elemento?.showModal()
    elemento?.querySelector('input')?.focus()
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      elemento?.close()
      document.body.style.overflow = overflowAnterior
      if (origem instanceof HTMLElement && origem.isConnected) origem.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogo}
      className={`equip-modal ${classeModal}`}
      aria-labelledby="titulo-formulario-equipamento"
      aria-describedby="equip-formulario-descricao"
      onCancel={(evento) => {
        evento.preventDefault()
        fechar()
      }}
    >
      <header className="equip-modal-cabecalho">
        <div>
          <p className="equip-sobretitulo">
            {editando ? `Cadastro · ${rascunho.frota}` : 'Cadastro da frota'}
          </p>
          <h2 id="titulo-formulario-equipamento">
            {editando ? 'Editar equipamento' : 'Novo equipamento'}
          </h2>
          <p id="equip-formulario-descricao">
            {editando
              ? 'Atualize os dados deste equipamento.'
              : 'Preencha a identificação para adicionar um equipamento.'}{' '}
            Campos com * são obrigatórios.
          </p>
        </div>
        <button
          className="equip-botao-icone"
          type="button"
          onClick={fechar}
          aria-label="Fechar formulário"
        >
          <IconeFecharPopup />
        </button>
      </header>
      <form
        inert={fechando}
        onSubmit={(evento) => {
          if (fechando) {
            evento.preventDefault()
            return
          }
          const resultado = aoSalvar(evento)
          if (resultado instanceof Promise) {
            definirEnviando(true)
            void resultado
              .then((salvo) => {
                if (salvo) fechar()
              })
              .finally(() => definirEnviando(false))
          } else if (resultado) fechar()
        }}
      >
        <div className="equip-formulario-corpo">
          <fieldset className="equip-grupo" disabled={enviando}>
            <legend>
              <span>01</span> Identificação
            </legend>
            <div className="equip-grade-formulario">
              <label>
                Frota *
                <input
                  required
                  maxLength={50}
                  value={rascunho.frota}
                  onChange={(evento) => aoAlterar('frota', evento.target.value)}
                />
              </label>
              <label>
                Categoria *
                <select
                  required
                  value={rascunho.categoria}
                  onChange={(evento) => aoAlterar('categoria', evento.target.value)}
                >
                  <option value="">Selecione</option>
                  {referencias ? (
                    referencias.categorias.map((item) => <option key={item.id}>{item.nome}</option>)
                  ) : (
                    <>
                      <option>Escavadeira</option>
                      <option>Carregadeira</option>
                      <option>Caminhão</option>
                    </>
                  )}
                </select>
              </label>
              <label>
                Fabricante *
                {referencias ? (
                  <select
                    required
                    value={rascunho.fabricante}
                    onChange={(evento) => aoAlterar('fabricante', evento.target.value)}
                  >
                    <option value="">Selecione</option>
                    {referencias.fabricantes.map((item) => (
                      <option key={item.id}>{item.nome}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    maxLength={120}
                    value={rascunho.fabricante}
                    onChange={(evento) => aoAlterar('fabricante', evento.target.value)}
                  />
                )}
              </label>
              <label>
                Modelo *
                {referencias ? (
                  <select
                    required
                    value={rascunho.modelo_id ?? ''}
                    onChange={(evento) => {
                      aoAlterar('modelo_id', evento.target.value)
                      aoAlterar(
                        'modelo',
                        modelos.find((item) => item.id === evento.target.value)?.nome ?? '',
                      )
                    }}
                  >
                    <option value="">Selecione</option>
                    {modelos.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.nome}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    maxLength={120}
                    value={rascunho.modelo}
                    onChange={(evento) => aoAlterar('modelo', evento.target.value)}
                  />
                )}
              </label>
              <label>
                Patrimônio
                <input
                  maxLength={60}
                  value={rascunho.patrimonio ?? ''}
                  onChange={(evento) => aoAlterar('patrimonio', evento.target.value)}
                />
              </label>
              <label>
                Placa
                <input
                  maxLength={10}
                  value={rascunho.placa ?? ''}
                  onChange={(evento) => aoAlterar('placa', evento.target.value.toUpperCase())}
                />
              </label>
              <label>
                Ano de fabricação
                <input
                  type="number"
                  min="1"
                  max="9999"
                  step="1"
                  value={rascunho.anoFabricacao ?? ''}
                  onChange={(evento) => aoAlterar('anoFabricacao', evento.target.value)}
                />
              </label>
              <label>
                Código interno
                <input
                  maxLength={160}
                  value={rascunho.codigoInterno ?? ''}
                  onChange={(evento) => aoAlterar('codigoInterno', evento.target.value)}
                />
              </label>
              <label>
                Identificador QR
                <input
                  maxLength={255}
                  value={rascunho.qr_token ?? ''}
                  onChange={(evento) => aoAlterar('qr_token', evento.target.value)}
                />
              </label>
              <label className="equip-campo-inteiro">
                Número de série
                <input
                  maxLength={100}
                  value={rascunho.numeroSerie ?? ''}
                  onChange={(evento) => aoAlterar('numeroSerie', evento.target.value)}
                />
              </label>
            </div>
          </fieldset>
          <fieldset className="equip-grupo" disabled={enviando}>
            <legend>
              <span>02</span> Localização e situação
            </legend>
            <div className="equip-grade-formulario">
              <label>
                Frente atual
                {referencias ? (
                  <select
                    required
                    disabled={editando}
                    value={rascunho.frente_atual_id ?? ''}
                    onChange={(evento) => {
                      aoAlterar('frente_atual_id', evento.target.value)
                      aoAlterar(
                        'frenteAtual',
                        referencias.frentes.find((item) => item.id === evento.target.value)?.nome ??
                          '',
                      )
                    }}
                  >
                    <option value="">Selecione</option>
                    {referencias.frentes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nome}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    maxLength={160}
                    value={rascunho.frenteAtual ?? ''}
                    onChange={(evento) => aoAlterar('frenteAtual', evento.target.value)}
                  />
                )}
              </label>
              <label>
                Situação cadastral
                <select
                  disabled={Boolean(referencias)}
                  value={rascunho.ativo ? 'ativo' : 'inativo'}
                  onChange={(evento) => aoAlterar('ativo', evento.target.value === 'ativo')}
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                </select>
              </label>
            </div>
          </fieldset>
          {conflito && (
            <section aria-label="Comparar cadastro em conflito" role="region">
              <h3>O cadastro foi alterado em outra sessão</h3>
              <p>Seus campos continuam no formulário. Compare antes de escolher como continuar.</p>
              <dl>
                <dt>Versão no servidor</dt>
                <dd>{conflito.versao}</dd>
                <dt>Frota no servidor</dt>
                <dd>{conflito.frota}</dd>
                <dt>Modelo no servidor</dt>
                <dd>{conflito.modelo}</dd>
                <dt>Patrimônio no servidor</dt>
                <dd>{conflito.patrimonio || 'Não informado'}</dd>
                <dt>Placa no servidor</dt>
                <dd>{conflito.placa || 'Não informada'}</dd>
                <dt>Série no servidor</dt>
                <dd>{conflito.numeroSerie || 'Não informada'}</dd>
                <dt>Ano no servidor</dt>
                <dd>{conflito.anoFabricacao || 'Não informado'}</dd>
                <dt>Código interno no servidor</dt>
                <dd>{conflito.codigoInterno || 'Não informado'}</dd>
                <dt>Frente no servidor</dt>
                <dd>{conflito.frenteAtual}</dd>
              </dl>
              <button type="button" onClick={aoReaplicar}>
                Manter meus campos e usar esta versão-base
              </button>
              <button type="button" onClick={aoUsarCentral}>
                Usar cadastro do servidor
              </button>
            </section>
          )}
          <CardResize>
            {erro && (
              <p className="equip-erro-formulario" role="alert">
                <Icone nome="aviso" tamanho={18} />
                {erro}
              </p>
            )}
          </CardResize>
        </div>
        <footer className="equip-formulario-acoes">
          <span>
            <Icone nome="campo" tamanho={16} />{' '}
            {referencias ? 'Armazenamento no servidor' : 'Armazenamento neste dispositivo'}
          </span>
          <button
            type="button"
            disabled={enviando}
            className="equip-botao equip-botao-secundario"
            onClick={fechar}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={enviando || Boolean(conflito)}
            className="equip-botao equip-botao-primario"
          >
            {enviando ? 'Salvando…' : 'Salvar equipamento'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
