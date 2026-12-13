import { chromium, expect } from '@playwright/test'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { verifyScheduling } from './scheduling-flow.mjs'

const backend = process.argv[2]
if (!backend) throw new Error('Informe a URL do backend de teste.')
const porta = Number(process.env.E2E_FRONTEND_PORT || 5186)
const origem = `http://127.0.0.1:${porta}`
const saida = new URL('../../target/e2e/', import.meta.url)
await mkdir(saida, { recursive: true })
const vite = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(porta), '--strictPort'],
  {
    env: { ...process.env, API_PROXY_TARGET: backend, VITE_DATA_MODE: 'api' },
    stdio: 'inherit',
    windowsHide: true,
  },
)
let browser
try {
  let pronto = false
  for (let tentativa = 0; tentativa < 100; tentativa++) {
    if (vite.exitCode !== null) throw new Error('O servidor Vite encerrou antes do teste.')
    try {
      const resposta = await fetch(origem)
      if (resposta.ok) {
        pronto = true
        break
      }
    } catch {
      /* Inicialização do Vite. */
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  if (!pronto) throw new Error('Frontend indisponível no prazo de inicialização.')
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
  try {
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
    await verifyScheduling({ pagina, browser, backend, origem })
    expect(erros).toEqual([])
    console.log(
      'E2E aprovado: seleção, referências, cadastro, recarga, baixa e reativação com API/PostgreSQL reais.',
    )
  } catch (erro) {
    await pagina.screenshot({
      path: new URL('failure.png', saida).pathname.replace(/^\/(\w:)/, '$1'),
      fullPage: true,
    })
    throw erro
  }
} finally {
  await browser?.close()
  vite.kill()
}
