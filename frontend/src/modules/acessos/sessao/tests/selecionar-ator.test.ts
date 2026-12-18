import { describe, expect, it, vi } from 'vitest'
import { criarSessaoOperacional } from '../application/selecionar-ator'
import type { RepositorioSessaoOperacional } from '../domain/operacional'

function repositorio(): RepositorioSessaoOperacional {
  return {
    listar: vi.fn().mockResolvedValue([
      {
        id: 'tecnico',
        name: 'Ana',
        role: 'tecnico',
        workFronts: [{ id: 'norte', code: 'N', name: 'Norte' }],
      },
    ]),
    ler: vi.fn().mockReturnValue(null),
    salvar: vi.fn(),
    limpar: vi.fn(),
    aplicarAtor: vi.fn(),
  }
}
describe('Seleção operacional sem senha', () => {
  it('restaura somente contexto explicitamente preparado quando a rede falha', async () => {
    const fonte = repositorio()
    const preparada = {
      id: 'tecnico',
      frenteId: 'norte',
      nome: 'Ana',
      email: '',
      perfil: 'tecnico' as const,
    }
    fonte.ler = () => ({ usuarioId: 'tecnico', frenteId: 'norte' })
    fonte.restaurarOffline = vi.fn(() => preparada)
    fonte.listar = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('Sem rede'), { code: 'NETWORK_UNAVAILABLE' }))
    await expect(criarSessaoOperacional(fonte).consultar()).resolves.toMatchObject({
      ...preparada,
      offline: true,
    })
    expect(fonte.aplicarAtor).toHaveBeenLastCalledWith('tecnico', 'norte')
  })
  it('não restaura contexto de outra frente nem esconde recusa de autorização', async () => {
    const fonte = repositorio()
    fonte.ler = () => ({ usuarioId: 'tecnico', frenteId: 'norte' })
    fonte.restaurarOffline = () => ({
      id: 'tecnico',
      frenteId: 'sul',
      nome: 'Ana',
      email: '',
      perfil: 'tecnico',
    })
    fonte.listar = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('Sem rede'), { code: 'NETWORK_UNAVAILABLE' }))
    await expect(criarSessaoOperacional(fonte).consultar()).rejects.toThrow('Sem rede')
    fonte.listar = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('Acesso revogado'), { status: 403 }))
    await expect(criarSessaoOperacional(fonte).consultar()).rejects.toThrow('revogado')
  })
  it('sair durante a consulta não reaplica o ator da resposta atrasada', async () => {
    const fonte = repositorio()
    fonte.ler = () => ({ usuarioId: 'tecnico', frenteId: 'norte' })
    const usuarios = await fonte.listar()
    let responder!: (valor: typeof usuarios) => void
    fonte.listar = () =>
      new Promise((resolve) => {
        responder = resolve
      })
    const sessao = criarSessaoOperacional(fonte)
    const restauracao = sessao.consultar()
    sessao.sair()
    responder(usuarios)
    await restauracao
    expect(fonte.aplicarAtor).toHaveBeenLastCalledWith(null)
  })
  it('só persiste usuário e frente validados pelo diretório atual', async () => {
    const fonte = repositorio()
    const sessao = criarSessaoOperacional(fonte)
    await expect(sessao.entrar('tecnico', 'sul')).rejects.toThrow('frente vinculada')
    expect(fonte.salvar).not.toHaveBeenCalled()
    await expect(sessao.entrar('tecnico', 'norte')).resolves.toMatchObject({
      id: 'tecnico',
      frenteId: 'norte',
      nome: 'Ana',
    })
    expect(fonte.salvar).toHaveBeenCalledWith('tecnico', 'norte')
    expect(fonte.aplicarAtor).toHaveBeenLastCalledWith('tecnico', 'norte')
  })
  it('revalida seleção salva e remove usuário que deixou o diretório', async () => {
    const fonte = repositorio()
    fonte.ler = () => ({ usuarioId: 'removido', frenteId: 'norte' })
    await expect(criarSessaoOperacional(fonte).consultar()).resolves.toBeNull()
    expect(fonte.limpar).toHaveBeenCalled()
    expect(fonte.aplicarAtor).toHaveBeenLastCalledWith(null)
  })
  it('falha de rede preserva seleção salva sem simular usuário válido', async () => {
    const fonte = repositorio()
    fonte.ler = () => ({ usuarioId: 'tecnico', frenteId: 'norte' })
    fonte.listar = vi.fn().mockRejectedValue(new Error('API indisponível'))
    await expect(criarSessaoOperacional(fonte).consultar()).rejects.toThrow('API indisponível')
    expect(fonte.limpar).not.toHaveBeenCalled()
    expect(fonte.aplicarAtor).toHaveBeenLastCalledWith(null)
  })
})
