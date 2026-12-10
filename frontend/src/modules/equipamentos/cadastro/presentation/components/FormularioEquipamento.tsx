import { useFechamentoModal } from '../hooks/useFechamentoModal'
import { IconeFecharPopup } from '../../../../../components/feedback/IconePopup'
import { useLayoutEffect, useRef, type FormEvent } from 'react'
import type { Equipamento } from '../../domain/dados'
import { CardResize } from '../../../../../components/layout/CardResize'
import { Icone } from '../../../../../components/Icone'

type Rascunho = Omit<Equipamento, 'id'>
type Props = {
  editando: boolean
  rascunho: Rascunho
  erro: string
  aoAlterar: (campo: keyof Rascunho, valor: string | boolean) => void
  aoSalvar: (evento: FormEvent<HTMLFormElement>) => boolean
  aoFechar: () => void
}

export function FormularioEquipamento({
  editando,
  rascunho,
  erro,
  aoAlterar,
  aoSalvar,
  aoFechar,
}: Props) {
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
          if (aoSalvar(evento)) fechar()
        }}
      >
        <div className="equip-formulario-corpo">
          <fieldset className="equip-grupo">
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
                  <option>Escavadeira</option>
                  <option>Carregadeira</option>
                  <option>Caminhão</option>
                </select>
              </label>
              <label>
                Fabricante *
                <input
                  required
                  maxLength={120}
                  value={rascunho.fabricante}
                  onChange={(evento) => aoAlterar('fabricante', evento.target.value)}
                />
              </label>
              <label>
                Modelo *
                <input
                  required
                  maxLength={120}
                  value={rascunho.modelo}
                  onChange={(evento) => aoAlterar('modelo', evento.target.value)}
                />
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
          <fieldset className="equip-grupo">
            <legend>
              <span>02</span> Localização e situação
            </legend>
            <div className="equip-grade-formulario">
              <label>
                Frente atual
                <input
                  maxLength={160}
                  value={rascunho.frenteAtual ?? ''}
                  onChange={(evento) => aoAlterar('frenteAtual', evento.target.value)}
                />
              </label>
              <label>
                Situação cadastral
                <select
                  value={rascunho.ativo ? 'ativo' : 'inativo'}
                  onChange={(evento) => aoAlterar('ativo', evento.target.value === 'ativo')}
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                </select>
              </label>
            </div>
          </fieldset>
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
            <Icone nome="campo" tamanho={16} /> Armazenamento neste dispositivo
          </span>
          <button type="button" className="equip-botao equip-botao-secundario" onClick={fechar}>
            Cancelar
          </button>
          <button type="submit" className="equip-botao equip-botao-primario">
            Salvar equipamento
          </button>
        </footer>
      </form>
    </dialog>
  )
}
