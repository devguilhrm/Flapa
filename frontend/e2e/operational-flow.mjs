import { chromium, expect } from '@playwright/test'
import { build, preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import { verifyScheduling } from './scheduling-flow.mjs'
import { verifyFleet } from './fleet-flow.mjs'
import { verifyOffline, createOfflineFixture } from './offline-flow.mjs'
import { verifyNotifications } from './notifications-flow.mjs'

const backend = process.argv[2]
if (!backend) throw new Error('Informe a URL do backend de teste.')
const porta = Number(process.env.E2E_FRONTEND_PORT ?? 0)
if(!Number.isInteger(porta)||porta<0||porta>65535) throw new Error('Porta inválida para o frontend de teste.')
const saida = new URL('../../target/e2e/', import.meta.url)
await mkdir(saida, { recursive: true })
// Build real: inclui chunks lazy, fontes e shell exigidos para reiniciar sem rede.
process.env.API_PROXY_TARGET = backend
process.env.VITE_DATA_MODE = 'api'
await build()
const vite = await preview({preview:{host:'127.0.0.1',port:porta,strictPort:true}})
const servidor = vite.httpServer
let browser
try {
  const endereco=servidor.address()
  if(!endereco || typeof endereco==='string') throw new Error('O frontend de teste não abriu uma porta TCP.')
  const origem=`http://127.0.0.1:${endereco.port}`
  console.log('Frontend isolado do teste:',origem)
  browser = await chromium.launch({
    channel: process.env.E2E_BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  const contexto = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 1000 },
  })
  const pagina = await contexto.newPage()
  const erros = []
  pagina.on('pageerror', (erro) => erros.push(erro.message))
  async function verificarOperacao() {
    await pagina.goto(`${origem}/equipamentos`)
    await pagina
      .getByLabel('Usuário', { exact: true })
      .selectOption('00000000-0000-0000-0000-000000000501')
    await pagina
      .getByLabel('Frente', { exact: true })
      .selectOption('00000000-0000-0000-0000-000000000503')
    await pagina.getByRole('button', { name: 'Continuar', exact: true }).click()
    await pagina.getByRole('link', { name: 'Equipamentos', exact: true }).click()
    await expect(pagina.getByText('Cadastros do servidor', { exact: true })).toBeVisible()
    await pagina.getByText('Gerenciar usuários e frentes', { exact: true }).click()
    await pagina.getByRole('combobox', { name: 'Operação administrativa', exact: true }).selectOption('frente')
    await pagina.getByLabel('Nome da frente', { exact: true }).fill('Frente administrada E2E')
    await pagina.getByLabel('Código da frente', { exact: true }).fill('ADM-E2E')
    await pagina.getByRole('button', { name: 'Confirmar cadastro', exact: true }).click()
    await expect(pagina.getByText('Operação confirmada no servidor.', { exact: true })).toBeVisible()
    await pagina.getByRole('combobox', { name: 'Operação administrativa', exact: true }).selectOption('usuario')
    await pagina.getByLabel('Nome do usuário', { exact: true }).fill('Técnico administrado E2E')
    await pagina.getByRole('combobox', { name: 'Frente do usuário', exact: true }).selectOption({ label: 'Frente administrada E2E' })
    let cadastroPerdido
    let perderCadastro=true
    await pagina.route('**/api/v1/catalog/users', async route => {
      if(route.request().method()!=='POST' || !perderCadastro) return route.continue()
      perderCadastro=false
      cadastroPerdido=route.request().postDataJSON()
      const recebido=await route.fetch()
      expect(recebido.ok()).toBeTruthy()
      await route.abort('failed')
    })
    await pagina.getByRole('button', { name: 'Confirmar cadastro', exact: true }).click()
    await expect(pagina.getByRole('alert')).toContainText('Verifique a conexão')
    await pagina.getByRole('button', { name: 'Reenviar mesmo comando', exact: true }).click()
    await expect(pagina.getByText('Operação confirmada no servidor.', { exact: true })).toBeVisible()
    await pagina.unroute('**/api/v1/catalog/users')
    const directory=await (await fetch(`${backend}/api/v1/mvp/directory`)).json()
    const registrado=directory.users.filter(user => user.id===cadastroPerdido.id)
    expect(registrado).toHaveLength(1)
    expect(registrado[0].role).toBe('tecnico')
    expect(registrado[0].workFronts.map(front => front.id)).toContain(cadastroPerdido.workFrontId)
    await expect(pagina.getByText(cadastroPerdido.id, { exact: true })).toBeVisible()
    await pagina.getByRole('combobox', { name: 'Operação administrativa', exact: true }).selectOption('vinculo')
    await pagina.getByLabel('UUID do usuário', { exact: true }).fill(cadastroPerdido.id)
    await pagina.getByRole('combobox', { name: 'Frente do usuário', exact: true }).selectOption({ label: 'Frente MVP' })
    await pagina.getByRole('button', { name: 'Confirmar cadastro', exact: true }).click()
    await expect(pagina.getByText('Operação confirmada no servidor.', { exact: true })).toBeVisible()
    const atualizado=await (await fetch(`${backend}/api/v1/mvp/directory`)).json()
    expect(atualizado.users.find(user => user.id===cadastroPerdido.id).workFronts.map(front => front.id)).toContain('00000000-0000-0000-0000-000000000503')
    await pagina.getByText('Gerenciar usuários e frentes', { exact: true }).click()
    async function referencia(tipo, nome) {
      await pagina.getByText('Gerenciar fabricantes, categorias e modelos', { exact: true }).click()
      await pagina.getByLabel('Tipo de referência').selectOption(tipo)
      await pagina.getByLabel('Nome da referência').fill(nome)
      if (tipo === 'models') {
        await pagina.getByLabel('Fabricante do modelo').selectOption({ label: 'Fabricante E2E' })
        await pagina.getByLabel('Categoria do modelo').selectOption({ label: 'Categoria E2E' })
      }
      await pagina.getByRole('button', { name: 'Cadastrar referência', exact: true }).click()
      await expect(pagina.getByText('Cadastros do servidor', { exact: true })).toBeVisible()
      // Aguarda atualização das referências e fechamento do details após recarregar o contexto.
      await expect(pagina.getByLabel('Nome da referência')).not.toBeVisible()
    }
    await referencia('manufacturers', 'Fabricante E2E')
    await referencia('categories', 'Categoria E2E')
    await referencia('models', 'Modelo E2E')
    await pagina.getByRole('button', { name: 'Novo equipamento', exact: true }).click()
    await pagina.getByLabel('Frota *', { exact: true }).fill('FL-E2E')
    await pagina
      .getByRole('combobox', { name: 'Categoria *', exact: true })
      .selectOption({ label: 'Categoria E2E' })
    await pagina
      .getByRole('combobox', { name: 'Fabricante *', exact: true })
      .selectOption({ label: 'Fabricante E2E' })
    await pagina
      .getByRole('combobox', { name: 'Modelo *', exact: true })
      .selectOption({ label: 'Modelo E2E' })
    await pagina
      .getByRole('combobox', { name: 'Frente atual', exact: true })
      .selectOption({ label: 'Frente MVP' })
    await pagina.getByLabel('Placa', { exact: true }).fill('E2E1A23')
    await pagina.getByLabel('Patrimônio', { exact: true }).fill('P-E2E')
    await pagina.getByLabel('Número de série', { exact: true }).fill('SERIE-E2E')
    await pagina.getByLabel('Ano de fabricação', { exact: true }).fill('2020')
    await pagina.getByLabel('Identificador QR', { exact: true }).fill('QR-MAQUINA-001')
    await pagina.getByLabel('Código interno', { exact: true }).fill('Frente A / máquina 001')
    await pagina.getByRole('button', { name: 'Salvar equipamento', exact: true }).click()
    await expect(pagina.getByRole('dialog')).not.toBeVisible()
    await expect(pagina.getByRole('heading', { name: 'FL-E2E', exact: true })).toBeVisible()
    await pagina.reload()
    await expect(pagina.getByText('Cadastros do servidor', { exact: true })).toBeVisible()
    await pagina
      .getByRole('button', { name: /FL-E2E/ })
      .first()
      .click()
    await expect(pagina.getByRole('heading', { name: 'FL-E2E', exact: true })).toBeVisible()
    await expect(pagina.getByText('SERIE-E2E', { exact: true })).toBeVisible()
    await expect(pagina.getByText('2020', { exact: true })).toBeVisible()
    await expect(pagina.getByText('Frente A / máquina 001', { exact: true })).toBeVisible()
    const estados = pagina.getByRole('region', { name: 'Disponibilidade e operação' })
    const ficha = pagina.getByRole('complementary', { name: 'Cadastro de FL-E2E' })
    const historico = pagina.getByRole('region', { name: 'Histórico central de FL-E2E' })
    await estados.getByLabel('Eixo').selectOption('availability')
    await estados.getByLabel('Novo estado').selectOption('MAINTENANCE')
    await estados.getByLabel('Motivo da alteração').fill('Revisão no navegador')
    await estados.getByRole('button', { name: 'Registrar estado' }).click()
    await expect(ficha.getByText('Em manutenção', { exact: true })).toBeVisible()
    await expect(historico.getByText('Revisão no navegador', { exact: true })).toBeVisible()
    await estados.getByLabel('Eixo').selectOption('operation')
    await estados.getByLabel('Novo estado').selectOption('STOPPED')
    await estados.getByLabel('Motivo da alteração').fill('Parada no navegador')
    await estados.getByRole('button', { name: 'Registrar estado' }).click()
    await expect(ficha.getByText('Parado', { exact: true })).toBeVisible()
    await expect(historico.getByText('Parada no navegador', { exact: true })).toBeVisible()
    await pagina
      .getByLabel('Motivo da baixa', { exact: true })
      .fill('Baixa verificada no navegador')
    await pagina.getByRole('button', { name: 'Baixar equipamento', exact: true }).click()
    await expect(pagina.getByLabel('Motivo da reativação', { exact: true })).toBeVisible()
    await pagina
      .getByLabel('Motivo da reativação', { exact: true })
      .fill('Retorno verificado no navegador')
    await pagina.getByRole('button', { name: 'Reativar equipamento', exact: true }).click()
    await expect(pagina.getByLabel('Motivo da baixa', { exact: true })).toBeVisible()
    await pagina.screenshot({
      path: new URL('fleet-operational.png', saida).pathname.replace(/^\/(\w:)/, '$1'),
      fullPage: true,
    })
    async function selecionarFrente(frenteId) {
      await pagina.getByRole('button', { name: 'Sair', exact: true }).click()
      await pagina.getByLabel('Usuário', { exact: true })
        .selectOption('00000000-0000-0000-0000-000000000501')
      await pagina.getByLabel('Frente', { exact: true }).selectOption(frenteId)
      await pagina.getByRole('button', { name: 'Continuar', exact: true }).click()
      await expect(pagina.getByRole('banner', { name: 'Barra da aplicação' })
        .getByText('Gestor MVP', { exact: true })).toBeVisible()
      await pagina.getByRole('link', { name: 'Equipamentos', exact: true }).click()
      await pagina.getByRole('button', { name: /FL-E2E/ }).first().click()
    }
    await pagina.getByLabel('Frente de destino').selectOption({ label: 'Frente E2E destino' })
    await expect(pagina.getByRole('button', { name: 'Transferir equipamento' })).toBeDisabled()
    await pagina.getByLabel('Motivo da transferência').fill('Realocação pelo navegador')
    await pagina.getByRole('button', { name: 'Transferir equipamento' }).click()
    await expect(pagina.getByRole('heading', { name: 'FL-E2E', exact: true })).toHaveCount(0)
    await selecionarFrente('00000000-0000-0000-0000-000000000504')
    await pagina.getByLabel('Frente de destino').selectOption({ label: 'Frente MVP' })
    await pagina.getByLabel('Motivo da transferência').fill('Retorno para operação original')
    await pagina.getByRole('button', { name: 'Transferir equipamento' }).click()
    await expect(pagina.getByRole('heading', { name: 'FL-E2E', exact: true })).toHaveCount(0)
    await selecionarFrente('00000000-0000-0000-0000-000000000503')
    await expect(pagina.getByText('Frente A / máquina 001', { exact: true })).toBeVisible()
    await expect(historico.getByText('Realocação pelo navegador', { exact: true })).toBeVisible()
    await expect(historico.getByText('Retorno para operação original', { exact: true })).toBeVisible()
    await expect(historico.getByText(/até Atual/)).toBeVisible()
    await pagina.reload()
    await pagina.getByRole('button', { name: /FL-E2E/ }).first().click()
    await expect(historico.getByText('Realocação pelo navegador', { exact: true })).toBeVisible()
    await expect(ficha.getByText('Em manutenção', { exact: true })).toBeVisible()
    await expect(ficha.getByText('Parado', { exact: true })).toBeVisible()
    const offline = await verifyScheduling({ pagina, browser, backend, origem })
    await verifyFleet({ browser, backend, origem })
    await browser.close()
    browser=undefined
    await verifyOffline({backend,origem,...offline})
    expect(erros).toEqual([])
    console.log(
      'E2E aprovado: seleção, referências, cadastro, recarga, baixa e reativação com API/PostgreSQL reais.',
    )
  }

  try {
    if (process.env.FLAPA_E2E_SCOPE === 'notificacoes') {
      await verifyNotifications({ pagina, browser, backend, origem })
      expect(erros).toEqual([])
    } else if (process.env.FLAPA_E2E_SCOPE === 'offline') {
      await browser.close();browser=undefined
      await verifyOffline({backend,origem,...await createOfflineFixture(backend)})
    } else if (process.env.FLAPA_E2E_SCOPE === 'contexto') {
      await pagina.goto(origem)
      const usuario = pagina.getByLabel('Usuário', { exact: true })
      const frente = pagina.getByLabel('Frente', { exact: true })
      const continuar = pagina.getByRole('button', { name: 'Continuar', exact: true })
      const shell = pagina.getByRole('banner', { name: 'Barra da aplicação' })
      await usuario.selectOption({ label: 'Gestor MVP · administrador' })
      await frente.selectOption({ label: 'MVP · Frente MVP' })
      await continuar.click()
      await expect(shell.getByText('Frente MVP', { exact: true })).toBeVisible()
      await pagina.setViewportSize({ width: 390, height: 844 })
      await expect(shell.getByText('Gestor MVP', { exact: true })).toBeVisible()
      await expect(shell.getByText('Frente MVP', { exact: true })).toBeVisible()
      expect(await pagina.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await pagina.setViewportSize({ width: 1440, height: 1000 })
      await expect(pagina.getByText('Olá, Gestor MVP!', { exact: true })).toBeVisible()
      await pagina.reload()
      await expect(shell.getByText('Gestor MVP', { exact: true })).toBeVisible()
      await shell.getByRole('button', { name: 'Sair', exact: true }).click()
      await usuario.selectOption({ label: 'Técnico MVP · tecnico' })
      await frente.selectOption({ label: 'MVP · Frente MVP' })
      await continuar.click()
      await expect(shell.getByText('Técnico MVP', { exact: true })).toBeVisible()
      await expect(shell.getByText('Gestor MVP', { exact: true })).toHaveCount(0)
      await expect(pagina).toHaveURL(new URL('/inspecao-campo', origem).href)
      expect(erros).toEqual([])
      console.log('E2E de contexto aprovado: seleção, recarga, saída e troca de ator.')
    } else {
      await verificarOperacao()
    }
  } catch (erro) {
    console.error('Falha original do navegador:',erro)
    await pagina.screenshot({
      path: new URL('failure.png', saida).pathname.replace(/^\/(\w:)/, '$1'),
      fullPage: true,
    }).catch(falha=>console.error('Captura indisponível:',falha.message))
    throw erro
  }
} finally {
  await browser?.close()
  servidor.closeAllConnections()
  await new Promise((resolve, reject) => servidor.close(error => error ? reject(error) : resolve()))
}
