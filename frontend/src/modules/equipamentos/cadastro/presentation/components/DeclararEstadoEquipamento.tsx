import { useState, type FormEvent } from 'react'
import type { DeclaracaoOperacional } from '../../domain/cadastro-central'
import {
  disponibilidades,
  situacoesOperacionais,
  type Disponibilidade,
  type Operacao,
} from '../../domain/dados'

export function DeclararEstadoEquipamento({
  versao,
  salvando,
  aoDeclarar,
}: {
  versao: number
  salvando: boolean
  aoDeclarar: (comando: DeclaracaoOperacional) => Promise<boolean>
}) {
  const [eixo, definirEixo] = useState('')
  const [valor, definirValor] = useState('')
  const [motivo, definirMotivo] = useState('')
  const [base, definirBase] = useState(versao)
  const opcoes = eixo === 'availability' ? disponibilidades : situacoesOperacionais

  function descartar() {
    definirEixo('')
    definirValor('')
    definirMotivo('')
  }

  async function registrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!eixo || !valor || !motivo.trim() || salvando || base !== versao) return
    const dados = { expectedVersion: base, reason: motivo.trim() }
    const comando =
      eixo === 'availability'
        ? { ...dados, availability: valor as Disponibilidade }
        : { ...dados, operation: valor as Operacao }
    if (await aoDeclarar(comando)) descartar()
  }

  return (
    <section aria-label="Disponibilidade e operação" className="equip-detalhe">
      <h3>Disponibilidade e operação</h3>
      <form onSubmit={registrar}>
        <label>
          Eixo
          <select
            required
            value={eixo}
            disabled={salvando}
            onChange={(evento) => {
              if (!eixo) definirBase(versao)
              definirEixo(evento.target.value)
              definirValor('')
            }}
          >
            <option value="" disabled>
              Selecione
            </option>
            <option value="availability">Disponibilidade</option>
            <option value="operation">Operação</option>
          </select>
        </label>
        <label>
          Novo estado
          <select
            required
            value={valor}
            disabled={salvando || !eixo}
            onChange={(evento) => definirValor(evento.target.value)}
          >
            <option value="">Selecione</option>
            {Object.entries(opcoes).map(([chave, rotulo]) => (
              <option key={chave} value={chave}>
                {rotulo}
              </option>
            ))}
          </select>
        </label>
        <label>
          Motivo da alteração
          <input
            required
            maxLength={4000}
            value={motivo}
            disabled={salvando || !eixo}
            onChange={(evento) => definirMotivo(evento.target.value)}
          />
        </label>
        <button
          className="equip-botao equip-botao-secundario"
          type="submit"
          disabled={salvando || !valor || !motivo.trim() || base !== versao}
        >
          Registrar estado
        </button>
        {eixo && (
          <button
            className="equip-botao equip-botao-secundario"
            type="button"
            disabled={salvando}
            onClick={descartar}
          >
            Descartar edição
          </button>
        )}
        {eixo && base !== versao && (
          <p role="alert">O cadastro mudou. Consulte o estado atual antes de editar novamente.</p>
        )}
      </form>
    </section>
  )
}
