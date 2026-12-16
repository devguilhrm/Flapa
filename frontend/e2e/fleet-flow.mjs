import { randomUUID } from 'node:crypto'
import { expect } from '@playwright/test'

export async function verifyFleet({ browser, backend, origem }) {
  const actor = '00000000-0000-0000-0000-000000000501'
  async function request(path, body) {
    const response = await fetch(`${backend}/api/v1/${path}`, {
      headers: { 'X-Actor-Id': actor, 'Content-Type': 'application/json' },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    })
    expect(response.ok, `${path}: ${response.status}`).toBeTruthy()
    const text = await response.text()
    return text ? JSON.parse(text) : null
  }
  const front = randomUUID()
  await request('catalog/work-fronts', { id: front, code: 'PAG-E2E', name: 'Frente paginação E2E' })
  const models = await request('catalog/equipment/references/models')
  const model = models.find((item) => item.name === 'Modelo E2E')
  expect(model).toBeTruthy()
  for (let index = 0; index < 105; index++) {
    const id = randomUUID()
    await request('catalog/equipment', {
      id,
      modelId: model.id,
      workFrontId: front,
      fleetNumber: `PAG-${String(index).padStart(3, '0')}`,
      identification: { licensePlate: `PAG${index}`, assetNumber: `PAT-${index}` },
    })
    if (index === 104)
      await request(`catalog/equipment/${id}/deactivate`, {
        expectedVersion: 1,
        reason: 'Baixa da última página',
      })
  }
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 1000 },
  })
  try {
    const page = await context.newPage()
    await page.goto(`${origem}/equipamentos`)
    await page.getByLabel('Usuário', { exact: true }).selectOption(actor)
    await page.getByLabel('Frente', { exact: true }).selectOption('00000000-0000-0000-0000-000000000503')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByRole('link', { name: 'Equipamentos', exact: true }).click()
    await page.getByRole('button', { name: 'Abrir FL-E2E', exact: true }).click()
    const original = page.getByRole('complementary', { name: 'Cadastro de FL-E2E' })
    await expect(original.getByText('SERIE-E2E', { exact: true })).toBeVisible()
    await expect(original.getByText('Em manutenção', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await page.getByLabel('Usuário', { exact: true }).selectOption(actor)
    await page.getByLabel('Frente', { exact: true }).selectOption(front)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByRole('link', { name: 'Equipamentos', exact: true }).click()
    await expect(page.getByText('105 resultados', { exact: true })).toBeVisible()
    const summary = page.getByRole('region', { name: 'Resumo de equipamentos' })
    await expect(summary.locator('.equip-numero-acessivel')).toHaveText(['105', '104', '1'])
    const search = page.getByRole('searchbox', { name: 'Buscar equipamento' })
    const queried = page.waitForResponse(
      (response) =>
        response.url().includes('/catalog/equipment?') &&
        new URL(response.url()).searchParams.get('q') === 'PAG-104',
    )
    await search.fill('PAG-104')
    expect((await queried).ok()).toBeTruthy()
    await expect(page.getByText('1 resultado', { exact: true })).toBeVisible()
    await expect(summary.locator('.equip-numero-acessivel')).toHaveText(['1', '0', '1'])
    await page.getByRole('button', { name: 'Abrir PAG-104', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'PAG-104', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Limpar filtros', exact: true }).click()
    await expect(page.getByText('105 resultados', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Filtros', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('combobox', { name: 'Modelo', exact: true }).selectOption(model.id)
    await dialog.getByRole('button', { name: 'Aplicar filtros', exact: true }).click()
    await expect(dialog).not.toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Remover filtro Modelo: Modelo E2E', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('105 resultados', { exact: true })).toBeVisible()
    await page
      .getByRole('button', { name: 'Remover filtro Modelo: Modelo E2E', exact: true })
      .click()
    await expect(page.getByRole('button', { name: 'Limpar filtros', exact: true })).toHaveCount(0)
    let fail = true
    await page.route('**/api/v1/catalog/equipment?**', async (route) => {
      if (fail && new URL(route.request().url()).searchParams.get('q') === 'INEXISTENTE') {
        fail = false
        return route.abort('failed')
      }
      return route.continue()
    })
    await search.fill('INEXISTENTE')
    await expect(page.getByRole('alert')).toContainText('Verifique a conexão')
    await page.getByRole('button', { name: 'Consultar filtros novamente', exact: true }).click()
    await expect(page.getByText('0 resultados', { exact: true })).toBeVisible()
    await expect(summary.locator('.equip-numero-acessivel')).toHaveText(['0', '0', '0'])
    await page.reload()
    await expect(page.getByText('105 resultados', { exact: true })).toBeVisible()
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
    console.log(
      'Frota E2E: 105 registros reais, baixado na última página, busca central, UUID, totais, limpar, erro/retry e recarga.',
    )
  } finally {
    await context.close()
  }
}
