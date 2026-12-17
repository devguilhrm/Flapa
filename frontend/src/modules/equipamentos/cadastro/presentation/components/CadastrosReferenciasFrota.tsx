import { useRef, useState, type FormEvent } from 'react'
import { cadastroCentralEquipamentos } from '../../../../../app/composicao/equipamentos'
import { PoliticaMedidoresModelo } from './PoliticaMedidoresModelo'
import type { ReferenciasFrota } from '../../domain/cadastro-central'

export function CadastrosReferenciasFrota({
  referencias,
  aoSalvar,
}: {
  referencias: ReferenciasFrota
  aoSalvar: () => void
}) {
  const [tipo, definirTipo] = useState<'manufacturers' | 'categories' | 'models'>('manufacturers')
  const [nome, definirNome] = useState('')
  const [fabricanteId, definirFabricante] = useState('')
  const [categoriaId, definirCategoria] = useState('')
  const [enviando, definirEnviando] = useState(false)
  const [mensagem, definirMensagem] = useState('')
  const [erro, definirErro] = useState('')
  const id = useRef<string | null>(null)
  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (enviando) return
    definirEnviando(true)
    definirErro('')
    definirMensagem('')
    id.current ??= crypto.randomUUID()
    try {
      await cadastroCentralEquipamentos.cadastrarReferencia(
        tipo,
        id.current,
        nome,
        fabricanteId,
        categoriaId,
      )
      id.current = null
      definirNome('')
      definirMensagem('Referência cadastrada no servidor.')
      aoSalvar()
    } catch (falha) {
      definirErro(
        falha instanceof Error ? falha.message : 'Não foi possível cadastrar a referência.',
      )
    } finally {
      definirEnviando(false)
    }
  }
  return (
    <details className="equip-filtros">
      <summary>Gerenciar fabricantes, categorias e modelos</summary>
      <form
        onSubmit={(evento) => {
          void salvar(evento)
        }}
      >
        <fieldset disabled={enviando}>
          <legend>Referências da frota</legend>
          <label>
            Tipo de referência
            <select
              value={tipo}
              onChange={(evento) => {
                definirTipo(evento.target.value as typeof tipo)
                id.current = null
                definirErro('')
                definirMensagem('')
              }}
            >
              <option value="manufacturers">Fabricante</option>
              <option value="categories">Categoria</option>
              <option value="models">Modelo</option>
            </select>
          </label>
          <label>
            Nome da referência
            <input
              value={nome}
              maxLength={120}
              required
              onChange={(evento) => definirNome(evento.target.value)}
            />
          </label>
          {tipo === 'models' && (
            <>
              <label>
                Fabricante do modelo
                <select
                  required
                  value={fabricanteId}
                  onChange={(evento) => definirFabricante(evento.target.value)}
                >
                  <option value="">Selecione</option>
                  {referencias.fabricantes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Categoria do modelo
                <select
                  required
                  value={categoriaId}
                  onChange={(evento) => definirCategoria(evento.target.value)}
                >
                  <option value="">Selecione</option>
                  {referencias.categorias.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <button type="submit" className="equip-botao equip-botao-secundario">
            {enviando ? 'Salvando…' : 'Cadastrar referência'}
          </button>
        </fieldset>
        {mensagem && <p role="status">{mensagem}</p>}
        {erro && <p role="alert">{erro}</p>}
      </form>
      <PoliticaMedidoresModelo modelos={referencias.modelos} />
    </details>
  )
}
