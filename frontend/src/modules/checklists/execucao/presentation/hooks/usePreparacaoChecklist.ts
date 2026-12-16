import { useEffect, useRef, useState } from 'react'
import { statusDoErro } from '../../../../../lib/erros'
import { instanteNoFuso } from '../../../../../lib/datetime'
import type { PreparacaoInspecao } from '../../domain/preparacao'
import { preparacaoVazia, validarPreparacao } from '../../domain/preparacao'

function horarioLocal(instante: string) {
  if (!instante) return ''
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(instante))
    .replace(' ', 'T')
}
export function usePreparacaoChecklist(
  inicial: PreparacaoInspecao | undefined,
  gravar: (id: string, conteudo: PreparacaoInspecao) => Promise<boolean>,
  aoEditar: (pendente: boolean) => void,
) {
  const [conteudo, definirConteudo] = useState(inicial ?? preparacaoVazia)
  const [horario, definirHorario] = useState(() => horarioLocal(inicial?.observadaEm ?? ''))
  const [enviando, definirEnviando] = useState(false)
  const [iniciada, definirIniciada] = useState(false)
  const [erro, definirErro] = useState('')
  const [salva, definirSalva] = useState(false)
  const montado = useRef(true)
  const comando = useRef<{ id: string; conteudo: PreparacaoInspecao } | null>(null)
  const emAndamento = useRef(false)
  useEffect(() => {
    definirConteudo(inicial ?? preparacaoVazia)
    definirHorario(horarioLocal(inicial?.observadaEm ?? ''))
    comando.current = null
    definirIniciada(false)
    aoEditar(false)
  }, [inicial, aoEditar])
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])
  function alterar(alteracao: Partial<PreparacaoInspecao>) {
    if (comando.current) return
    definirConteudo((atual) => ({ ...atual, ...alteracao }))
    definirSalva(false)
    aoEditar(true)
  }
  function alterarHorario(valor: string) {
    if (comando.current) return
    definirHorario(valor)
    definirSalva(false)
    aoEditar(true)
  }
  async function salvar() {
    if (emAndamento.current) return
    definirErro('')
    try {
      if (!comando.current) {
        const dados = {
          ...conteudo,
          observadaEm:
            horario === horarioLocal(inicial?.observadaEm ?? '')
              ? (inicial?.observadaEm ?? '')
              : horario
                ? instanteNoFuso(horario)
                : '',
        }
        validarPreparacao(dados)
        comando.current = { id: crypto.randomUUID(), conteudo: dados }
      }
      emAndamento.current = true
      definirEnviando(true)
      definirIniciada(true)
      if (await gravar(comando.current.id, comando.current.conteudo)) {
        if (!montado.current) return
        comando.current = null
        definirIniciada(false)
        definirSalva(true)
        aoEditar(false)
      }
    } catch (falha) {
      if (!montado.current) return
      const status = statusDoErro(falha)
      if (status === 400 || status === 422) {
        // A API recusou a gravação. O próximo envio deve carregar a correção com outro UUID.
        comando.current = null
        definirIniciada(false)
      }
      definirErro(falha instanceof Error ? falha.message : 'Falha ao salvar preparação.')
    } finally {
      emAndamento.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  return { conteudo, horario, alterar, alterarHorario, salvar, enviando, iniciada, erro, salva }
}
