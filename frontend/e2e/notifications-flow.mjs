import { expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const manager = '00000000-0000-0000-0000-000000000501'
const technician = '00000000-0000-0000-0000-000000000502'
const front = '00000000-0000-0000-0000-000000000503'

export async function verifyNotifications({ pagina, browser, backend, origem }) {
  async function api(path, actor = manager, body) {
    const response = await fetch(`${backend}/api/v1/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'X-Actor-Id': actor, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    expect(response.ok, `${path}: ${response.status} ${text}`).toBeTruthy()
    return text ? JSON.parse(text) : null
  }
  async function enter(page, actor) {
    await page.goto(`${origem}/notificacoes`)
    await page.getByLabel('Usuário', { exact: true }).selectOption(actor)
    await page.getByLabel('Frente', { exact: true }).selectOption(front)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.goto(`${origem}/notificacoes`)
  }
  const maker = randomUUID(),
    category = randomUUID(),
    model = randomUUID(),
    equipment = randomUUID(),
    version = randomUUID(),
    item = randomUUID(),
    order = randomUUID(),
    revision = randomUUID(),
    nc = randomUUID(),
    component = randomUUID(),
    defect = randomUUID()
  await api('catalog/manufacturers', manager, { id: maker, name: `Fabricante E7 ${maker}` })
  await api('catalog/categories', manager, { id: category, name: `Categoria E7 ${category}` })
  await api('catalog/models', manager, {
    id: model,
    manufacturerId: maker,
    categoryId: category,
    name: 'Modelo avisos E7',
  })
  await api('catalog/equipment', manager, {
    id: equipment,
    modelId: model,
    workFrontId: front,
    fleetNumber: `E7-${equipment}`,
  })
  await api('catalog/components', manager, { id: component, name: `Componente E7 ${component}` })
  await api('catalog/defect-types', manager, { id: defect, name: `Defeito E7 ${defect}` })
  await api('catalog/checklists', technician, {
    modelId: randomUUID(),
    versionId: version,
    categoryId: category,
    name: 'Checklist E7',
    groups: [
      {
        id: randomUUID(),
        title: 'Geral',
        items: [
          {
            id: item,
            code: '01',
            description: 'Freio E7',
            required: true,
            allowsNotApplicable: false,
            observationRequired: true,
            evidenceRequired: false,
          },
        ],
      },
    ],
  })
  await api('service-orders/inspections', technician, {
    id: order,
    revisionId: revision,
    equipmentId: equipment,
    checklistVersionId: version,
  })
  await api(`service-orders/revisions/${revision}/answers`, technician, {
    expectedVersion: 1,
    responses: [{ itemId: item, condition: 'NONCONFORMING', observation: 'Defeito crítico E7' }],
  })
  const sealed = await api(`service-orders/revisions/${revision}/seal`, technician, {
    expectedVersion: 2,
    findings: [
      {
        id: nc,
        itemId: item,
        componentId: component,
        defectTypeId: defect,
        severity: 'CRITICAL',
        description: 'Defeito crítico E7',
      },
    ],
  })
  await api(`service-orders/revisions/${revision}/confirmations`, technician, {
    hash: sealed.hash,
    intention: 'Confirmo E7',
  })
  await api(`service-orders/${order}/start`, technician, { expectedVersion: 1 })
  await api(`service-orders/${order}/complete`, technician, { expectedVersion: 2 })
  await api(`reports/revisions/${revision}`, technician, {})
  const schedule = randomUUID()
  await expect
    .poll(
      async () =>
        (await api(`notifications?workFrontId=${front}&type=ServiceOrderCompleted`)).filter(
          (a) => a.orderId === order,
        ).length,
    )
    .toBe(1)
  await enter(pagina, manager)
  await pagina
    .getByRole('combobox', { name: /^Tipo de aviso/ })
    .selectOption('ServiceOrderCompleted')
  const notice = pagina.locator('li.aviso').filter({
    has: pagina.locator(`a[href="/inspecoes/${order}/checklist?revisaoId=${revision}"]`),
  })
  await expect(notice).toContainText('Inspeção concluída com NC')
  await expect(notice).toContainText('Criticidade crítica')
  await expect(notice).toHaveCSS('border-left-width', '4px')
  await expect(notice.getByRole('link', { name: 'Consultar NC' })).toHaveAttribute(
    'href',
    `/nao-conformidades/${nc}`,
  )
  await notice.getByRole('button', { name: 'Marcar como lida' }).click()
  await expect(notice).toContainText('Lida ·')
  await pagina.reload()
  await expect(notice).toContainText('Lida ·')
  await notice.getByRole('link', { name: 'Consultar NC' }).click()
  await expect(pagina).toHaveURL(`${origem}/nao-conformidades/${nc}`)
  await expect(pagina.getByRole('region', { name: 'Tratamento central' })).toBeVisible()
  await pagina.goto(`${origem}/configuracoes`)
  await expect(pagina.locator('.resumo-usuario')).toContainText('Gestor MVP')
  await pagina.getByRole('checkbox', { name: /Tema escuro/ }).check()
  await expect(pagina.locator('html')).toHaveAttribute('data-tema', 'escuro')
  await pagina.reload()
  await expect(pagina.getByRole('checkbox', { name: /Tema escuro/ })).toBeChecked()
  await pagina.goto(`${origem}/notificacoes`)
  await pagina.screenshot({ path: '../target/e2e/notifications-dark.png', fullPage: true })
  await pagina.goto(`${origem}/configuracoes`)
  await pagina.getByRole('checkbox', { name: /Tema escuro/ }).uncheck()
  await pagina.getByRole('tab', { name: 'Inspeções', exact: true }).click()
  await pagina.getByRole('checkbox', { name: /Salvar rascunho automaticamente/ }).uncheck()
  await pagina.getByRole('button', { name: 'Salvar preferências', exact: true }).click()
  await expect(
    pagina.getByRole('status').filter({ hasText: 'Avisos e resumo salvos no servidor' }),
  ).toBeVisible()
  await pagina.reload()
  await pagina.getByRole('tab', { name: 'Inspeções', exact: true }).click()
  await expect(
    pagina.getByRole('checkbox', { name: /Salvar rascunho automaticamente/ }),
  ).not.toBeChecked()
  await pagina.getByRole('tab', { name: 'Sistema', exact: true }).click()
  await pagina.getByRole('checkbox', { name: /Avisos no sistema/ }).uncheck()
  await pagina.getByRole('checkbox', { name: /Resumo de inspeções/ }).check()
  await pagina.getByRole('button', { name: 'Salvar preferências', exact: true }).click()
  await expect(
    pagina.getByRole('status').filter({ hasText: 'Avisos e resumo salvos no servidor' }),
  ).toBeVisible()
  await expect(pagina.locator('.sino-notificacoes span')).toHaveCount(0)
  await pagina.goto(`${origem}/notificacoes`)
  await expect(pagina.getByRole('region', { name: 'Resumo interno de inspeções' })).toBeVisible()
  expect((await api('notifications/preferences')).systemNotices).toBe(false)
  expect((await api('notifications/preferences', technician)).systemNotices).toBe(true)
  for (const width of [390, 768, 1440]) {
    await pagina.setViewportSize({ width, height: 1000 })
    expect(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    )
    await pagina.screenshot({ path: `../target/e2e/notifications-${width}.png`, fullPage: true })
  }
  const other = await browser.newContext()
  try {
    const page = await other.newPage()
    await enter(page, technician)
    await page
      .getByRole('combobox', { name: /^Tipo de aviso/ })
      .selectOption('ServiceOrderCompleted')
    await expect(page.getByText('Nenhum aviso encontrado para este recorte.')).toBeVisible()
    await page.getByRole('combobox', { name: /^Tipo de aviso/ }).selectOption('REPORT_AVAILABLE')
    await expect(
      page.locator(`a[href="/inspecoes/${order}/checklist?revisaoId=${revision}"]`),
    ).toBeVisible()
    await Promise.all([
      page.waitForResponse(
        (response) =>
          new URL(response.url()).searchParams.get('type') === 'SCHEDULE_RESERVED' && response.ok(),
      ),
      page.getByRole('combobox', { name: /^Tipo de aviso/ }).selectOption('SCHEDULE_RESERVED'),
    ])
    await expect(page.locator(`a[href="/programacoes/${schedule}"]`)).toHaveCount(0)
    await api('schedule', manager, {
      id: schedule,
      equipmentId: equipment,
      responsibleId: technician,
      checklistVersionId: version,
      nonconformityId: nc,
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      endsAt: new Date(Date.now() + 90000000).toISOString(),
    })
    // A caixa já estava aberta: a chegada depende da consulta periódica real, sem recarga manual.
    await expect(page.locator(`a[href="/programacoes/${schedule}"]`)).toBeVisible({
      timeout: 25000,
    })
    await page.locator(`a[href="/programacoes/${schedule}"]`).click()
    await expect(page.getByRole('region', { name: 'Detalhes da programação' })).toContainText(
      'Checklist E7',
    )
    await expect(page.getByRole('link', { name: 'Consultar NC de origem' })).toHaveAttribute(
      'href',
      `/nao-conformidades/${nc}`,
    )
  } finally {
    await other.close()
  }
  await pagina.getByRole('button', { name: 'Sair', exact: true }).click()
  await enter(pagina, technician)
  await pagina.goto(`${origem}/configuracoes`)
  await expect(pagina.locator('.resumo-usuario')).toContainText('Técnico MVP')
  await pagina.getByRole('tab', { name: 'Inspeções', exact: true }).click()
  await expect(
    pagina.getByRole('checkbox', { name: /Salvar rascunho automaticamente/ }),
  ).toBeChecked()
  await pagina.getByRole('checkbox', { name: /Salvar rascunho automaticamente/ }).uncheck()
  await pagina.getByRole('tab', { name: 'Sistema', exact: true }).click()
  await pagina.getByRole('checkbox', { name: /Avisos no sistema/ }).uncheck()
  await pagina.getByRole('checkbox', { name: /Resumo de inspeções/ }).check()
  await pagina.getByRole('button', { name: 'Salvar preferências', exact: true }).click()
  await expect(
    pagina.getByRole('status').filter({ hasText: 'Avisos e resumo salvos no servidor' }),
  ).toBeVisible()
  await pagina.getByRole('button', { name: 'Restaurar padrão', exact: true }).click()
  await expect(pagina.getByRole('checkbox', { name: /Avisos no sistema/ })).toBeChecked()
  await expect(pagina.getByRole('checkbox', { name: /Resumo de inspeções/ })).not.toBeChecked()
  expect((await api('notifications/preferences', technician)).systemNotices).toBe(true)
  expect((await api('notifications/preferences')).systemNotices).toBe(false)
  await pagina.getByRole('tab', { name: 'Inspeções', exact: true }).click()
  await expect(
    pagina.getByRole('checkbox', { name: /Salvar rascunho automaticamente/ }),
  ).toBeChecked()
  await pagina.goto(`${origem}/notificacoes`)
  await expect(pagina.getByRole('region', { name: 'Resumo interno de inspeções' })).toHaveCount(0)
  await pagina
    .getByRole('combobox', { name: /^Tipo de aviso/ })
    .selectOption('ServiceOrderCompleted')
  await expect(pagina.getByText('Nenhum aviso encontrado para este recorte.')).toBeVisible()
  console.log(
    'E7 navegador aprovado: Kafka real, audiência, NC crítica, leitura/recarga, preferências privadas, resumo e responsividade.',
  )
}
