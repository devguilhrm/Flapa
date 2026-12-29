import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { diaAgenda } from '../modules/inspecoes/agenda/domain/dados'
import { execucaoChecklistService } from './composicao/execucao-checklist'
import App from './App'
import { TemaProvider } from './ThemeProvider'

// O teste mede navegação; a compilação dos chunks lazy não faz parte do prazo da interação.
beforeAll(async () => {
  await Promise.all([
    import('../modules/indicadores/visao-geral/presentation/pages/PaginaHome'),
    import('../modules/indicadores/radar/presentation/pages/RadarMetricasPagina'),
    import('../modules/inspecoes/registros/presentation/pages/InspecoesPagina'),
    import('../modules/equipamentos/cadastro/presentation/pages/EquipamentosPagina'),
    import('../modules/checklists/execucao/presentation/pages/ChecklistInspecaoPagina'),
  ])
}, 30000)

function montar(caminho: string) {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  return render(
    <MemoryRouter
      initialEntries={[caminho]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <TemaProvider>
        <App />
      </TemaProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})
beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
  vi.stubGlobal('scrollTo', vi.fn())
})

describe('Rotas por perfil', () => {
  it('abre cada página no topo ao navegar pelo menu', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    const usuario = userEvent.setup()
    montar('/checklist')
    await screen.findByRole('heading', { name: 'Checklist', level: 1 }, { timeout: 10000 })
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })
    vi.mocked(window.scrollTo).mockClear()
    await usuario.click(screen.getByRole('link', { name: 'Equipamentos' }))
    await screen.findByRole('heading', { name: 'Equipamentos', level: 1 })
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })
  }, 15000)
  it('abre o login na rota inicial sem sessão', async () => {
    sessionStorage.clear()
    montar('/')
    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })

  it('restaura a visão geral do administrador e limita o menu', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    montar('/')
    expect(
      await screen.findByRole('heading', { name: 'Visão geral', level: 1 }, { timeout: 10000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Equipamentos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ordens de serviço' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Radar de métricas' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Inspeção de campo' })).not.toBeInTheDocument()
  }, 15000)

  it('configurações exibem o papel real do técnico sem promover seu perfil', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
    montar('/configuracoes')
    const painel = await screen.findByRole('region', { name: 'Usuário' })
    expect(within(painel).getByText('Técnico FLAPA')).toBeVisible()
    expect(within(painel).getByText('Técnico', { exact: true })).toBeVisible()
    expect(within(painel).queryByText('Administrador')).not.toBeInTheDocument()
  })

  it('oferece a caixa de notificações na navegação operacional', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    montar('/')
    expect(await screen.findByRole('heading', { name: 'Visão geral', level: 1 })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Notificações' })).toHaveAttribute(
      'href',
      '/notificacoes',
    )
  })

  it('separa agenda de ordens e indicadores na navegação administrativa', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    const usuario = userEvent.setup()
    montar('/inspecoes')
    expect(await screen.findByRole('heading', { name: 'Agenda da equipe' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Radar de métricas' }))
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Todos os equipamentos', level: 2 },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Confiabilidade R(t)' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Agenda da equipe' })).not.toBeInTheDocument()
  }, 15000)

  it('redireciona a antiga rota de manutenção para o radar', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    montar('/manutencao')
    expect(
      await screen.findByRole('heading', { name: 'Todos os equipamentos', level: 2 }),
    ).toBeInTheDocument()
  })

  it('mantém a ficha e o calendário da frota integrados ao menu com radar', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    localStorage.setItem(
      'flapa-equipamentos-v1',
      JSON.stringify([
        {
          id: 'equipamento-integracao',
          frota: 'FL-INTEGRACAO',
          fabricante: 'Caterpillar',
          modelo: '320 GC',
          categoria: 'Escavadeira',
          ativo: true,
          entradaFrotaEm: '2025-09-07',
          entradaFrotaDemonstrativa: true,
        },
      ]),
    )
    const usuario = userEvent.setup()
    montar('/equipamentos')
    expect(
      await screen.findByRole('heading', { name: 'Equipamentos', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtros' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Abrir FL-INTEGRACAO' }))
    const ficha = screen.getByRole('complementary', { name: 'Cadastro de FL-INTEGRACAO' })
    expect(within(ficha).getByText('07/09/2025')).toHaveAttribute('datetime', '2025-09-07')
    await usuario.click(screen.getByRole('button', { name: 'Calendário' }))
    expect(screen.getByRole('button', { name: 'Semana' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Radar de métricas' }))
    expect(
      await screen.findByRole('heading', { name: 'Todos os equipamentos', level: 2 }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Equipamentos' }))
    expect(await screen.findByRole('button', { name: 'Abrir FL-INTEGRACAO' })).toBeInTheDocument()
    const [equipamento] = JSON.parse(localStorage.getItem('flapa-equipamentos-v1') ?? '[]')
    expect(equipamento.entradaFrotaEm).toBe('2025-09-07')
  })

  it('redireciona URL administrativa para a área do técnico', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
    montar('/configuracoes')
    expect(await screen.findByRole('link', { name: 'Inspeção de campo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Inspeções' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Configurações' })).toBeInTheDocument()
  })

  it('permite ao técnico abrir a própria revisão por URL sem liberar telas administrativas', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
    vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue({
      inspecao: {
        id: 'propria',
        codigo: 'OS',
        equipamento: 'FL-1',
        categoria: 'Trator',
        inspetor: 'Técnico FLAPA',
      },
      revisao: { id: 'revisao', numero: 1, status: 'RASCUNHO', versaoLock: 1, podeEditar: true },
      checklist: { id: 'modelo', nome: 'Inspeção própria', tipo: '', versao: 1, grupos: [] },
      respostas: {},
      pendencias: {},
    })
    montar('/inspecoes/propria/checklist')
    expect(
      await screen.findByRole('heading', { name: 'Inspeção própria', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Configurações' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Radar de métricas' })).not.toBeInTheDocument()
  })

  it('mostra as tarefas de hoje e ação de campo nas Inspeções do técnico', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
    localStorage.setItem(
      'flapa-agenda-v1',
      JSON.stringify([
        {
          id: 'tarefa-1',
          frota: 'EQ-042',
          categoria: 'Escavadeira',
          equipamento: 'Modelo 320',
          inspetor: 'Técnico FLAPA',
          frente: 'Mina Norte',
          checklist: 'Inspeção operacional',
          duracaoMinutos: 30,
          programadaPara: `${diaAgenda(new Date())}T10:00:00-03:00`,
          situacao: 'PENDENTE',
        },
      ]),
    )
    montar('/inspecoes')
    expect(await screen.findByRole('heading', { name: 'Inspeções', level: 1 })).toBeInTheDocument()
    const agenda = await screen.findByRole('region', { name: 'Para fazer hoje' })
    expect(within(agenda).getByText('EQ-042')).toBeInTheDocument()
    expect(within(agenda).getByRole('link', { name: /Abrir inspeção de campo/ })).toHaveAttribute(
      'href',
      '/inspecao-campo',
    )
    expect(screen.queryByRole('tab', { name: /Não conformidades/ })).not.toBeInTheDocument()
  })

  it('entra com login e oferece saída da sessão', async () => {
    sessionStorage.clear()
    const usuario = userEvent.setup()
    montar('/login')
    await usuario.type(await screen.findByLabelText('E-mail'), 'admin@flapa.local')
    await usuario.type(screen.getByLabelText('Senha'), 'Admin@FLAPA2026!')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('button', { name: 'Sair' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Sair' }))
    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  }, 15000)

  it('recusa credenciais ausentes do seed sem criar sessão', async () => {
    sessionStorage.clear()
    const usuario = userEvent.setup()
    montar('/login')
    await usuario.type(await screen.findByLabelText('E-mail'), 'desconhecido@flapa.local')
    await usuario.type(screen.getByLabelText('Senha'), 'senha-invalida')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.')
    expect(sessionStorage.getItem('flapa:usuario-demonstracao')).toBeNull()
  })
})

it('técnico acessa catálogo corporativo e publicação pelo menu', async () => {
  sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (_url: string) =>
        new Response(JSON.stringify([]), {
          headers: {
            'X-Total-Count': '0',
            'X-Limit': '20',
            'X-Offset': '0',
            'X-Has-Next': 'false',
          },
        }),
    ),
  )
  montar('/checklists/catalogo')
  expect(
    await screen.findByRole('heading', { name: 'Catálogo de checklists', level: 1 }),
  ).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Publicar checklist' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Novo checklist' })).toBeInTheDocument()
})

it('publica pelo catálogo sem perder o comando após resposta perdida', async () => {
  sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
  const commands: string[] = []
  const transport = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes('references/categories'))
      return new Response(JSON.stringify([{ id: 'categoria', name: 'Escavadeira' }]))
    if (url.endsWith('/catalog/checklists') && init?.method === 'POST') {
      commands.push(String(init.body))
      if (commands.length === 1) throw new TypeError('Resposta perdida')
      return new Response(null, { status: 200 })
    }
    return new Response('[]', {
      headers: {
        'X-Total-Count': '0',
        'X-Limit': '20',
        'X-Offset': '0',
        'X-Has-Next': 'false',
      },
    })
  })
  vi.stubGlobal('fetch', transport)
  montar('/checklists/catalogo')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Novo checklist' }))
  await user.type(screen.getByLabelText('Nome do checklist'), 'Inspeção diária')
  await user.selectOptions(screen.getByLabelText('Categoria do checklist'), 'categoria')
  await user.type(screen.getByLabelText('Título do grupo 1'), 'Segurança')
  await user.type(screen.getByLabelText('Código da pergunta 1 do grupo 1'), '01')
  await user.type(screen.getByLabelText('Descrição da pergunta 1 do grupo 1'), 'Freio')
  await user.click(screen.getByRole('button', { name: 'Publicar versão' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('conexão')
  expect(screen.getByLabelText('Nome do checklist')).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Reenviar publicação' }))
  expect(await screen.findByText('Versão publicada no servidor.')).toBeInTheDocument()
  expect(commands).toHaveLength(2)
  expect(commands[0]).toBe(commands[1])
  expect(JSON.parse(commands[0])).toMatchObject({
    name: 'Inspeção diária',
    categoryId: 'categoria',
    groups: [{ title: 'Segurança', items: [{ code: '01', description: 'Freio' }] }],
  })
})

it('salva definição incompleta e retoma o rascunho central após recarregar a página', async () => {
  sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
  let salvo: unknown = null
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('checklist-drafts') && init?.method === 'POST') {
        const pedido = JSON.parse(String(init.body))
        expect(pedido.expectedVersion).toBe(0)
        salvo = {
          id: url.split('/').at(-1),
          version: 1,
          definition: pedido.definition,
          updatedAt: '2026-12-14T10:00:00Z',
        }
        return new Response(JSON.stringify(salvo))
      }
      if (url.includes('checklist-drafts'))
        return new Response(JSON.stringify(salvo ? [salvo] : []))
      return new Response('[]', {
        headers: { 'X-Total-Count': '0', 'X-Limit': '20', 'X-Offset': '0', 'X-Has-Next': 'false' },
      })
    }),
  )
  const tela = montar('/checklists/catalogo')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Novo checklist' }))
  await user.type(screen.getByLabelText('Nome do checklist'), 'Preparação incompleta')
  await user.click(screen.getByRole('button', { name: 'Salvar rascunho de definição' }))
  expect(await screen.findByText('Rascunho salvo no servidor.')).toBeInTheDocument()
  tela.unmount()
  montar('/checklists/catalogo')
  await user.click(await screen.findByRole('button', { name: 'Retomar Preparação incompleta' }))
  expect(screen.getByLabelText('Nome do checklist')).toHaveValue('Preparação incompleta')
  expect(screen.getByLabelText('Nome do checklist')).toBeEnabled()
})

it('compara conflito de definição e só reenvia a edição local após escolha explícita', async () => {
  sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
  const draft = {
    id: 'rascunho',
    version: 1,
    definition: {
      modelId: 'modelo',
      versionId: 'versao',
      categoryId: '',
      name: 'Original',
      groups: [],
    },
    updatedAt: '2026-12-14T10:00:00Z',
  }
  const enviados: { expectedVersion: number }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('checklist-drafts/rascunho') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        enviados.push(body)
        if (enviados.length === 1)
          return new Response(
            JSON.stringify({ code: 'VERSION_CONFLICT', detail: 'Outra sessão alterou.' }),
            { status: 409 },
          )
        return new Response(JSON.stringify({ ...draft, version: 3, definition: body.definition }))
      }
      if (url.endsWith('checklist-drafts/rascunho'))
        return new Response(
          JSON.stringify({
            ...draft,
            version: 2,
            definition: { ...draft.definition, name: 'Central' },
          }),
        )
      if (url.includes('checklist-drafts')) return new Response(JSON.stringify([draft]))
      return new Response('[]', {
        headers: { 'X-Total-Count': '0', 'X-Limit': '20', 'X-Offset': '0', 'X-Has-Next': 'false' },
      })
    }),
  )
  montar('/checklists/catalogo')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Retomar Original' }))
  await user.clear(screen.getByLabelText('Nome do checklist'))
  await user.type(screen.getByLabelText('Nome do checklist'), 'Local')
  await user.click(screen.getByRole('button', { name: 'Salvar rascunho de definição' }))
  await screen.findByText('Outra sessão alterou.')
  expect(enviados).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Comparar com rascunho central' }))
  expect((await screen.findByLabelText<HTMLTextAreaElement>('Definição central')).value).toContain(
    'Central',
  )
  expect(screen.getByLabelText<HTMLTextAreaElement>('Definição local preservada').value).toContain(
    'Local',
  )
  await user.click(screen.getByRole('button', { name: 'Conservar edição local' }))
  expect(enviados).toHaveLength(1)
  expect(screen.getByLabelText('Nome do checklist')).toHaveValue('Local')
  await user.click(screen.getByRole('button', { name: 'Salvar rascunho de definição' }))
  await screen.findByText('Rascunho salvo no servidor.')
  expect(enviados.map((item) => item.expectedVersion)).toEqual([1, 2])
})

it('permite corrigir publicação rejeitada sem perder a definição e usa novo comando', async () => {
  sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
  const definition = {
    modelId: 'modelo',
    versionId: 'versao',
    categoryId: 'categoria',
    name: 'Rotina',
    groups: [
      {
        id: 'grupo',
        title: 'Geral',
        items: [
          {
            id: 'item',
            code: '01',
            description: 'Freio',
            required: true,
            allowsNotApplicable: false,
            observationRequired: true,
            evidenceRequired: false,
          },
        ],
      },
    ],
  }
  const pedidos: { versionId: string }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('references/categories'))
        return new Response(JSON.stringify([{ id: 'categoria', name: 'Escavadeira' }]))
      if (url.includes('checklist-drafts'))
        return new Response(
          JSON.stringify([
            { id: 'draft', version: 1, definition, updatedAt: '2026-12-14T10:00:00Z' },
          ]),
        )
      if (url.endsWith('/catalog/checklists') && init?.method === 'POST') {
        pedidos.push(JSON.parse(String(init.body)))
        return pedidos.length === 1
          ? new Response(
              JSON.stringify({ code: 'INVALID_REQUEST', detail: 'Definição rejeitada.' }),
              { status: 422 },
            )
          : new Response(null, { status: 200 })
      }
      return new Response('[]', {
        headers: { 'X-Total-Count': '0', 'X-Limit': '20', 'X-Offset': '0', 'X-Has-Next': 'false' },
      })
    }),
  )
  montar('/checklists/catalogo')
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Retomar Rotina' }))
  await user.click(screen.getByRole('button', { name: 'Publicar versão' }))
  await screen.findByText('Definição rejeitada.')
  await user.click(screen.getByRole('button', { name: 'Corrigir publicação rejeitada' }))
  expect(screen.getByLabelText('Nome do checklist')).toBeEnabled()
  expect(screen.getByLabelText('Nome do checklist')).toHaveValue('Rotina')
  expect(pedidos).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Publicar versão' }))
  await screen.findByText('Versão publicada no servidor.')
  expect(pedidos[0].versionId).not.toBe(pedidos[1].versionId)
})
