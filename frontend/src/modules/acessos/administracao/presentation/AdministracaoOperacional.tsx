import './styles/AdministracaoOperacional.css'
import { useEffect, useRef, useState } from 'react'
import { administracaoOperacional } from '../../../../app/composicao/administracao'
import { ErroApi } from '../../../../lib/erro-api'
import type { CadastroAdministrativo } from '../domain/contratos'

export function AdministracaoOperacional({ aoSalvar }: { aoSalvar?: () => void }) {
  const [tipo, definirTipo] = useState<CadastroAdministrativo['tipo']>('frente')
  const [nome, definirNome] = useState('')
  const [codigo, definirCodigo] = useState('')
  const [perfil, definirPerfil] = useState<CadastroAdministrativo['perfil']>('tecnico')
  const [frenteId, definirFrente] = useState('')
  const [usuarioId, definirUsuario] = useState('')
  const [frentes, definirFrentes] = useState<{ id: string; nome: string }[]>([])
  const [erroConsulta, definirErroConsulta] = useState('')
  const [erro, definirErro] = useState('')
  const [mensagem, definirMensagem] = useState('')
  const [ultimoId, definirUltimoId] = useState('')
  const [pedido, definirPedido] = useState<CadastroAdministrativo | null>(null)
  const [enviando, definirEnviando] = useState(false)
  const [corrigivel, definirCorrigivel] = useState(false)
  const [tentativa, definirTentativa] = useState(0)
  const montado = useRef(true)
  const ocupado = useRef(false)
  useEffect(() => {
    montado.current = true
    const controller = new AbortController()
    void administracaoOperacional
      .frentes(controller.signal)
      .then((itens) => {
        if (!controller.signal.aborted) {
          definirFrentes(itens)
          definirErroConsulta('')
        }
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErroConsulta(
            falha instanceof Error ? falha.message : 'Não foi possível consultar as frentes.',
          )
      })
    return () => {
      montado.current = false
      controller.abort()
    }
  }, [tentativa])
  async function enviar() {
    if (ocupado.current) return
    ocupado.current = true
    definirEnviando(true)
    definirErro('')
    definirMensagem('')
    const comando = pedido ?? {
      tipo,
      id: crypto.randomUUID(),
      nome,
      codigo,
      perfil,
      frenteId,
      usuarioId,
    }
    definirPedido(comando)
    try {
      await administracaoOperacional.enviar(comando)
      if (montado.current) {
        definirMensagem('Operação confirmada no servidor.')
        definirUltimoId(comando.tipo === 'vinculo' ? comando.usuarioId : comando.id)
        aoSalvar?.()
        definirPedido(null)
        definirNome('')
        definirCodigo('')
        definirUsuario('')
        definirTentativa((valor) => valor + 1)
      }
    } catch (falha) {
      if (montado.current) {
        definirErro(falha instanceof Error ? falha.message : 'Cadastro não confirmado.')
        definirCorrigivel(!(falha instanceof ErroApi) || [400, 422].includes(falha.status))
      }
    } finally {
      ocupado.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  return (
    <details className="administracao-operacional">
      <summary>Gerenciar usuários e frentes</summary>
      <p>Perfil operacional declaratório. Cadastre pessoas e vincule-as às frentes autorizadas.</p>
      {erroConsulta && (
        <div role="alert">
          <p>{erroConsulta}</p>
          <button type="button" onClick={() => definirTentativa((valor) => valor + 1)}>
            Consultar frentes novamente
          </button>
        </div>
      )}
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          void enviar()
        }}
      >
        <fieldset disabled={enviando || Boolean(pedido)}>
          <legend>Administração da operação</legend>
          <label>
            Operação administrativa
            <select
              value={tipo}
              onChange={(evento) => {
                definirTipo(evento.target.value as typeof tipo)
                definirMensagem('')
                definirErro('')
              }}
            >
              <option value="frente">Cadastrar frente</option>
              <option value="usuario">Cadastrar usuário</option>
              <option value="vinculo">Vincular usuário por UUID</option>
            </select>
          </label>
          {tipo !== 'vinculo' && (
            <label>
              {tipo === 'frente' ? 'Nome da frente' : 'Nome do usuário'}
              <input
                required
                maxLength={120}
                value={nome}
                onChange={(evento) => definirNome(evento.target.value)}
              />
            </label>
          )}
          {tipo === 'frente' ? (
            <label>
              Código da frente
              <input
                required
                maxLength={40}
                value={codigo}
                onChange={(evento) => definirCodigo(evento.target.value)}
              />
            </label>
          ) : (
            <label>
              Frente do usuário
              <select
                required
                value={frenteId}
                onChange={(evento) => definirFrente(evento.target.value)}
              >
                <option value="">Selecione</option>
                {frentes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tipo === 'usuario' && (
            <label>
              Perfil do usuário
              <select
                value={perfil}
                onChange={(evento) => definirPerfil(evento.target.value as typeof perfil)}
              >
                <option value="tecnico">Técnico</option>
                <option value="administrador">Gestor</option>
              </select>
            </label>
          )}
          {tipo === 'vinculo' && (
            <label>
              UUID do usuário
              <input
                required
                value={usuarioId}
                onChange={(evento) => definirUsuario(evento.target.value)}
              />
            </label>
          )}
        </fieldset>
        <button type="submit" className="button primary" disabled={enviando}>
          {enviando ? 'Confirmando…' : pedido ? 'Reenviar mesmo comando' : 'Confirmar cadastro'}
        </button>
        {pedido && corrigivel && (
          <button
            type="button"
            onClick={() => {
              definirPedido(null)
              definirErro('')
            }}
          >
            Corrigir comando rejeitado
          </button>
        )}
        {erro && <p role="alert">{erro}</p>}
        {mensagem && (
          <div role="status">
            <p>{mensagem}</p>
            <p>
              UUID confirmado: <code>{ultimoId}</code>
            </p>
          </div>
        )}
      </form>
    </details>
  )
}
