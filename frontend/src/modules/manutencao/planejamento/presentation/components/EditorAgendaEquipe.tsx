import { useEffect, useRef, useState } from 'react'
import {
  agendaEquipe,
  agendarInspecaoEquipe,
  cadastroEquipamentos,
  gerenciarOrdensManutencao,
} from '../../../../../app/composicao'
import { checklistService } from '../../../../../services/checklists/modelos'
import { FormularioAgendamento } from '../../../../inspecoes/agenda/presentation/components/FormularioAgendamento'
import { FormularioEdicaoExemplo } from '../../../../inspecoes/agenda/presentation/components/FormularioEdicaoExemplo'
import type { Agendamento, EquipamentoAgenda } from '../../../../inspecoes/agenda/domain/dados'
import type { Mantenedor, OrdemManutencao } from '../../domain/dados'
import '../../../../inspecoes/agenda/presentation/styles/CardAgenda.css'

export type EdicaoEquipe =
  | { tipo: 'nova'; pessoa: Mantenedor; dia: string; hora: string; duracao: number }
  | { tipo: 'inspecao'; item: Agendamento }
  | { tipo: 'ordem'; item: OrdemManutencao }

function carregarCatalogo() {
  const equipamentos: EquipamentoAgenda[] = []
  for (const item of cadastroEquipamentos.listar()) {
    if (
      'categoria' in item &&
      typeof item.categoria === 'string' &&
      'fabricante' in item &&
      typeof item.fabricante === 'string' &&
      'modelo' in item &&
      typeof item.modelo === 'string'
    ) {
      equipamentos.push({
        ...item,
        categoria: item.categoria,
        fabricante: item.fabricante,
        modelo: item.modelo,
        frenteAtual:
          'frenteAtual' in item && typeof item.frenteAtual === 'string' ? item.frenteAtual : null,
      })
    }
  }
  return { equipamentos, modelos: checklistService.listarModelos() }
}

export function EditorAgendaEquipe({
  edicao,
  aoFechar,
  aoSalvar,
}: {
  edicao: EdicaoEquipe
  aoFechar: () => void
  aoSalvar: (desfazer?: () => void) => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const desfazerSalvamento = useRef<(() => void) | undefined>(undefined)
  const [erro, definirErro] = useState('')
  const [catalogo] = useState(() => {
    if (edicao.tipo === 'ordem' || (edicao.tipo === 'inspecao' && edicao.item.exemplo))
      return undefined
    try {
      return carregarCatalogo()
    } catch {
      return undefined
    }
  })
  useEffect(() => {
    const elemento = dialogo.current
    if (typeof elemento?.showModal === 'function') elemento.showModal()
    else elemento?.setAttribute('open', '')
    return () => {
      elemento?.close?.()
    }
  }, [])
  const ordem = edicao.tipo === 'ordem' ? edicao.item : undefined
  const inspecao = edicao.tipo === 'inspecao' ? edicao.item : undefined

  return (
    <dialog
      ref={dialogo}
      className="equipe-editor"
      aria-label={edicao.tipo === 'nova' ? 'Agendar inspeção' : 'Editar agendamento'}
      onCancel={(evento) => {
        evento.preventDefault()
        aoFechar()
      }}
    >
      {ordem && (
        <form
          className="agenda-formulario"
          onSubmit={(evento) => {
            evento.preventDefault()
            const dados = new FormData(evento.currentTarget)
            try {
              const alteracao = gerenciarOrdensManutencao.agendar(
                {
                  mantenedorId: ordem.mantenedorId,
                  equipamento: String(dados.get('equipamento') ?? ''),
                  atividade: String(dados.get('atividade') ?? ''),
                  inicio: String(dados.get('inicio') ?? ''),
                  fim: String(dados.get('fim') ?? ''),
                },
                ordem.id,
              )
              aoSalvar(alteracao.desfazer)
            } catch (falha) {
              definirErro(
                falha instanceof Error ? falha.message : 'Não foi possível salvar a ordem.',
              )
            }
          }}
        >
          <div className="agenda-form-cabecalho">
            <h3>Editar ordem de serviço</h3>
          </div>
          <div className="agenda-form-grade">
            <label>
              Equipamento
              <input name="equipamento" required maxLength={80} defaultValue={ordem.equipamento} />
            </label>
            <label>
              Atividade
              <input name="atividade" required maxLength={100} defaultValue={ordem.atividade} />
            </label>
            <label>
              Início
              <input name="inicio" type="datetime-local" required defaultValue={ordem.inicio} />
            </label>
            <label>
              Término
              <input name="fim" type="datetime-local" required defaultValue={ordem.fim} />
            </label>
          </div>
          {erro && (
            <p className="agenda-erro t-erro-formulario" role="alert">
              {erro}
            </p>
          )}
          <div className="agenda-form-acoes">
            <button type="button" className="button secondary" onClick={aoFechar}>
              Cancelar
            </button>
            <button className="button primary">Salvar alterações</button>
          </div>
        </form>
      )}
      {inspecao?.exemplo && (
        <FormularioEdicaoExemplo
          item={inspecao}
          aoCancelar={aoFechar}
          aoSalvar={(item) => {
            const alteracao = agendaEquipe.editarExemplo(item)
            aoSalvar(alteracao?.desfazer)
          }}
        />
      )}
      {catalogo && (
        <FormularioAgendamento
          {...catalogo}
          edicao={inspecao}
          dia={edicao.tipo === 'nova' ? edicao.dia : (inspecao?.programadaPara.slice(0, 10) ?? '')}
          inspetorInicial={edicao.tipo === 'nova' ? edicao.pessoa.nome : undefined}
          horarioInicial={edicao.tipo === 'nova' ? edicao.hora : undefined}
          duracaoInicial={edicao.tipo === 'nova' ? edicao.duracao : undefined}
          salvarAgendamento={(...argumentos) => {
            const alteracao = agendarInspecaoEquipe(...argumentos)
            desfazerSalvamento.current = alteracao.desfazer
            return alteracao.registro
          }}
          aoCancelar={aoFechar}
          aoSalvar={() => aoSalvar(desfazerSalvamento.current)}
        />
      )}
      {!ordem && !inspecao?.exemplo && !catalogo && (
        <div className="agenda-formulario">
          <p role="alert">Não foi possível carregar equipamentos e checklists.</p>
          <button className="button secondary" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      )}
    </dialog>
  )
}
