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
})

describe('Rotas por perfil', () => {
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

  it('separa agenda de ordens e indicadores na navegação administrativa', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local')
    const usuario = userEvent.setup()
    montar('/inspecoes')
    expect(await screen.findByRole('heading', { name: 'Agenda da equipe' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('link', { name: 'Radar de métricas' }))
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Radar de métricas', level: 1 },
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
      await screen.findByRole('heading', { name: 'Radar de métricas', level: 1 }),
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
      await screen.findByRole('heading', { name: 'Radar de métricas', level: 1 }),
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
    expect(screen.queryByRole('link', { name: 'Configurações' })).not.toBeInTheDocument()
  })

  it('permite ao técnico abrir a própria revisão por URL sem liberar telas administrativas', async () => {
    sessionStorage.setItem('flapa:usuario-demonstracao', 'tecnico@flapa.local')
    vi.spyOn(execucaoChecklistService,'carregar').mockResolvedValue({
      inspecao:{id:'propria',codigo:'OS',equipamento:'FL-1',categoria:'Trator',inspetor:'Técnico FLAPA'},
      revisao:{id:'revisao',numero:1,status:'RASCUNHO',versaoLock:1,podeEditar:true},
      checklist:{id:'modelo',nome:'Inspeção própria',tipo:'',versao:1,grupos:[]},respostas:{},pendencias:{},
    })
    montar('/inspecoes/propria/checklist')
    expect(await screen.findByRole('heading',{name:'Inspeção própria',level:1})).toBeInTheDocument()
    expect(screen.queryByRole('link',{name:'Configurações'})).not.toBeInTheDocument()
    expect(screen.queryByRole('link',{name:'Radar de métricas'})).not.toBeInTheDocument()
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
