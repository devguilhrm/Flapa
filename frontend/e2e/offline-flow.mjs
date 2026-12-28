import { chromium, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const technician = '00000000-0000-0000-0000-000000000502'
const front = '00000000-0000-0000-0000-000000000503'

export async function createOfflineFixture(backend) {
  async function post(path, body) {
    const response = await fetch(`${backend}/api/v1/${path}`, {
      method: 'POST',
      headers: {
        'X-Actor-Id': '00000000-0000-0000-0000-000000000501',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    expect(response.ok, `${path}: ${response.status} ${await response.text()}`).toBeTruthy()
  }
  const manufacturerId = randomUUID(),
    categoryId = randomUUID(),
    modelId = randomUUID(),
    equipmentId = randomUUID(),
    versionId = randomUUID()
  await post('catalog/manufacturers', { id: manufacturerId, name: 'Fabricante offline E5' })
  await post('catalog/categories', { id: categoryId, name: 'Categoria offline E5' })
  await post('catalog/models', {
    id: modelId,
    manufacturerId,
    categoryId,
    name: 'Modelo offline E5',
  })
  await post('catalog/equipment', {
    id: equipmentId,
    modelId,
    workFrontId: front,
    fleetNumber: 'OFFLINE-E5',
    identification: {},
  })
  await post(`catalog/models/${modelId}/meter-policy`, {
    id: randomUUID(),
    expectedVersion: 0,
    hourMeter: 'REQUIRED',
    odometer: 'NOT_APPLICABLE',
    reason: 'Prova offline isolada',
  })
  await post('catalog/checklists', {
    modelId: randomUUID(),
    versionId,
    categoryId,
    name: 'Checklist offline E5',
    groups: [
      {
        id: randomUUID(),
        title: 'Geral',
        items: [
          {
            id: randomUUID(),
            code: '01',
            description: 'Estado geral',
            required: true,
            allowsNotApplicable: true,
            observationRequired: true,
            evidenceRequired: false,
          },
        ],
      },
    ],
  })
  return { equipment: { id: equipmentId, modelId }, checklistVersionId: versionId }
}

export async function verifyOffline({ backend, origem, equipment, checklistVersionId }) {
  const profile = await mkdtemp(join(tmpdir(), 'flapa-e5-profile-'))
  const orderId = randomUUID(),
    revisionId = randomUUID()
  async function api(path, body) {
    const response = await fetch(`${backend}/api/v1/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'X-Actor-Id': technician, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    expect(response.ok, `${path}: ${response.status}`).toBeTruthy()
    return response.status === 204 ? undefined : response.json()
  }
  await api('service-orders/inspections', {
    id: orderId,
    revisionId,
    equipmentId: equipment.id,
    checklistVersionId,
  })
  const launch = () =>
    chromium.launchPersistentContext(profile, {
      channel: process.env.E2E_BROWSER_CHANNEL || 'chrome',
      headless: true,
      reducedMotion: 'reduce',
      viewport: { width: 1024, height: 900 },
    })
  const image = await readFile(new URL('../../target/e2e/evidence.png', import.meta.url))
  const url = `${origem}/inspecoes/${orderId}/checklist`
  let context = await launch()
  let page = await context.newPage()
  const errors = []
  const observe = () => page.on('pageerror', (error) => errors.push(error.message))
  observe()
  const queue = () => page.getByRole('region', { name: 'Continuidade da execução' })
  const saved = () => page.getByText('Dados salvos no dispositivo', { exact: true })
  try {
    await page.goto(url)
    await page.getByLabel('Usuário', { exact: true }).selectOption(technician)
    await page.getByLabel('Frente', { exact: true }).selectOption(front)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(
      page
        .getByRole('banner', { name: 'Barra da aplicação' })
        .getByText('Técnico MVP', { exact: true }),
    ).toBeVisible()
    await page.goto(`${origem}/configuracoes`)
    await page.getByRole('tab', { name: 'Inspeções', exact: true }).click()
    await page.getByRole('checkbox', { name: /Salvar rascunho automaticamente/ }).uncheck()
    await page.getByRole('button', { name: 'Salvar preferências', exact: true }).click()
    await expect(
      page.getByRole('status').filter({ hasText: 'Avisos e resumo salvos no servidor' }),
    ).toBeVisible()
    await page.goto(url)
    await queue().getByRole('button', { name: 'Preparar edição offline', exact: true }).click()
    await expect(saved()).toBeVisible()
    await context.setOffline(true)
    await page.getByLabel('Conforme', { exact: true }).check()
    const observation = page.getByRole('textbox', { name: 'Observação (opcional)', exact: true })
    await observation.fill('Conferido offline e preservado após reinício')
    await expect(saved()).toBeVisible()
    await expect(queue()).toContainText(/[1-9]\d* operaç(?:ão pendente|ões pendentes)/)
    const preparation = page.getByRole('form', { name: 'Preparação da inspeção' })
    await preparation.getByLabel('Local', { exact: true }).fill('Pátio offline E5')
    await preparation.getByLabel('Operador', { exact: true }).fill('Operador offline E5')
    await preparation.getByLabel('Horímetro (h)', { exact: true }).fill('102')
    await preparation
      .getByLabel('Instante da leitura', { exact: true })
      .fill(new Date().toISOString().slice(0, 16))
    await preparation.getByRole('button', { name: 'Salvar preparação', exact: true }).click()
    await expect(
      preparation.getByText('Preparação salva no dispositivo; envio pendente.', { exact: true }),
    ).toBeVisible()
    await page
      .getByLabel('Anexar evidência (opcional)', { exact: true })
      .setInputFiles({ name: 'offline-e5.png', mimeType: 'image/png', buffer: image })
    await expect(
      page.getByText('Arquivo selecionado: offline-e5.png', { exact: true }),
    ).toBeVisible()
    await expect(saved()).toBeVisible()
    const pending = await queue().innerText()
    await expect(
      page.getByRole('button', { name: 'Revisar e concluir inspeção', exact: true }),
    ).toBeDisabled()
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBeTruthy()
      await queue().screenshot({
        path: fileURLToPath(
          new URL(`../../target/e2e/offline-panel-${width}.png`, import.meta.url),
        ),
      })
    }
    expect((await api(`service-orders/revisions/${revisionId}`)).responses).toHaveLength(0)

    // Encerra o processo Chromium; novo contexto não conserva sessionStorage nem memória React.
    await context.close()
    context = await launch()
    await context.setOffline(true)
    page = await context.newPage()
    observe()
    await page.goto(url)
    await expect(
      page.getByText('Contexto offline preparado · acesso central será revalidado', {
        exact: true,
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('textbox', { name: 'Observação (opcional)', exact: true }),
    ).toHaveValue('Conferido offline e preservado após reinício')
    await expect(page.getByLabel('Local', { exact: true })).toHaveValue('Pátio offline E5')
    await expect(page.getByLabel('Horímetro (h)', { exact: true })).toHaveValue('102')
    expect(await queue().innerText()).toBe(pending)
    await page
      .getByRole('button', { name: 'Visualizar evidência offline-e5.png', exact: true })
      .click()
    await expect(
      page.getByRole('img', { name: 'Evidência offline-e5.png', exact: true }),
    ).toBeVisible()
    const download = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Salvar offline-e5.png', exact: true }).click()
    expect(await readFile(await (await download).path())).toEqual(image)
    const exported = page.waitForEvent('download')
    await queue()
      .getByRole('button', { name: 'Exportar conteúdo local e fotos', exact: true })
      .click()
    const snapshot = JSON.parse(await readFile(await (await exported).path(), 'utf8'))
    expect(snapshot.dados.revisao.id).toBe(revisionId)
    expect(snapshot.dados.inspecao.id).toBe(orderId)
    expect(Buffer.from(snapshot.arquivos[0].conteudo, 'base64')).toEqual(image)

    // Falha real na fronteira IndexedDB não pode anunciar persistência da nova edição.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        IDBObjectStore.prototype.put = put
        throw new DOMException('Quota de armazenamento esgotada.', 'QuotaExceededError')
      }
    })
    await page
      .getByRole('textbox', { name: 'Observação (opcional)', exact: true })
      .fill('Edição não persistida por falta de espaço')
    await expect(page.getByRole('status').filter({ hasText: /^Falha ao salvar$/ })).toBeVisible()
    await expect(saved()).not.toBeVisible()
    const failedExport = page.waitForEvent('download')
    await queue()
      .getByRole('button', { name: 'Exportar conteúdo local e fotos', exact: true })
      .click()
    const unsaved = JSON.parse(await readFile(await (await failedExport).path(), 'utf8'))
    expect(Object.values(unsaved.edicaoNaoPersistida)[0].observacao).toBe(
      'Edição não persistida por falta de espaço',
    )
    await page.reload()
    await expect(
      page.getByRole('textbox', { name: 'Observação (opcional)', exact: true }),
    ).toHaveValue('Conferido offline e preservado após reinício')

    // Duas conexões IndexedDB partem da mesma versão: a edição obsoleta não sobrescreve o vencedor.
    const other = await context.newPage()
    await other.goto(url)
    await expect(other.getByText('Dados salvos no dispositivo', { exact: true })).toBeVisible()
    await page
      .getByRole('textbox', { name: 'Observação (opcional)', exact: true })
      .fill('Edição vencedora entre abas')
    await expect(saved()).toBeVisible()
    await other
      .getByRole('textbox', { name: 'Observação (opcional)', exact: true })
      .fill('Edição obsoleta de outra aba')
    await expect(
      other.getByRole('status').filter({ hasText: /^Conflito de versão$/ }),
    ).toBeVisible()
    await other.close()
    await context.setOffline(false)
    const sends = []
    const photoIds = []
    await page.route('**/api/v1/service-orders/revisions/*/items/*/evidence', async (route) => {
      const payload = route.request().postDataBuffer().toString('latin1')
      photoIds.push(payload.match(/name="id"\r\n\r\n([^\r]+)/)?.[1])
      if (photoIds.length === 1) {
        const committed = await route.fetch()
        expect(committed.ok()).toBeTruthy()
        await route.abort('failed')
      } else await route.continue()
    })
    await page.route('**/api/v1/sync/operations', async (route) => {
      sends.push(route.request().postData())
      if (sends.length === 1) {
        const committed = await route.fetch()
        expect(committed.ok()).toBeTruthy()
        await route.abort('failed')
      } else await route.continue()
    })
    await queue().getByRole('button', { name: 'Sincronizar e usar servidor', exact: true }).click()
    await expect(queue().getByRole('alert')).toContainText('Verifique a conexão')
    await page.reload()
    await queue().getByRole('button', { name: 'Sincronizar e usar servidor', exact: true }).click()
    await expect(queue().getByRole('alert')).toContainText('Verifique a conexão')
    await page.reload()
    await queue().getByRole('button', { name: 'Sincronizar e usar servidor', exact: true }).click()
    await expect(page.getByText('Respostas salvas na plataforma', { exact: true })).toBeVisible()
    expect(sends.length).toBeGreaterThanOrEqual(2)
    expect(sends[1]).toBe(sends[0])
    expect(photoIds).toHaveLength(2)
    expect(photoIds[0]).toBeTruthy()
    expect(photoIds[1]).toBe(photoIds[0])
    const revision = await api(`service-orders/revisions/${revisionId}`)
    expect(revision.responses[0].observation).toBe('Edição vencedora entre abas')
    const content = await api(`service-orders/revisions/${revisionId}/content`)
    expect(content.preparation.details.location).toBe('Pátio offline E5')
    expect(content.preparation.details.hourMeter).toBe('102.00')
    expect(content.evidence).toHaveLength(1)
    const stored = await fetch(
      `${backend}/api/v1/service-orders/evidence/${content.evidence[0].id}`,
      { headers: { 'X-Actor-Id': technician } },
    )
    expect(Buffer.from(await stored.arrayBuffer())).toEqual(image)
    const history = await api(`service-orders/${orderId}/history`)
    expect(history.revisions).toHaveLength(1)
    await page.unroute('**/api/v1/sync/operations')
    await page.unroute('**/api/v1/service-orders/revisions/*/items/*/evidence')

    await queue().getByRole('button', { name: 'Preparar edição offline', exact: true }).click()
    await expect(saved()).toBeVisible()
    await page
      .getByRole('textbox', { name: 'Observação (opcional)', exact: true })
      .fill('Conteúdo conflitante exportável')
    await expect(saved()).toBeVisible()
    await api(`service-orders/revisions/${revisionId}/answers`, {
      expectedVersion: revision.version,
      responses: [
        {
          itemId: revision.responses[0].itemId,
          condition: 'CONFORMING',
          observation: 'Edição central concorrente',
        },
      ],
    })
    await queue().getByRole('button', { name: 'Sincronizar e usar servidor', exact: true }).click()
    await expect(queue().getByText(/A fila tem conflito ou rejeição/)).toBeVisible()
    await page.getByRole('button', { name: 'Ativar modo escuro', exact: true }).click()
    await queue().screenshot({
      path: fileURLToPath(
        new URL('../../target/e2e/offline-panel-conflict-dark.png', import.meta.url),
      ),
    })
    await page.getByRole('button', { name: 'Ativar modo claro', exact: true }).click()
    await expect(
      page.getByRole('textbox', { name: 'Observação (opcional)', exact: true }),
    ).toHaveValue('Conteúdo conflitante exportável')
    const conflictExport = page.waitForEvent('download')
    await queue()
      .getByRole('button', { name: 'Exportar conteúdo local e fotos', exact: true })
      .click()
    const conflict = JSON.parse(await readFile(await (await conflictExport).path(), 'utf8'))
    expect(conflict.operacoes.some((op) => op.estado === 'CONFLICT' && op.recibo)).toBeTruthy()
    expect(conflict.operacoes.some((op) => op.estado === 'ACKNOWLEDGED' && op.recibo)).toBeTruthy()
    await queue().getByRole('button', { name: 'Resolver fila local', exact: true }).click()
    await queue()
      .getByRole('checkbox', { name: /Entendo que a fila/ })
      .check()
    await queue()
      .getByRole('button', { name: 'Confirmar descarte e usar servidor', exact: true })
      .click()
    await expect(
      page.getByRole('textbox', { name: 'Observação (opcional)', exact: true }),
    ).toHaveValue('Edição central concorrente')
    await page.reload()
    await expect(page.getByText('Respostas salvas na plataforma', { exact: true })).toBeVisible()
    const names = await page.evaluate(async () => {
      const urls = []
      for (const name of await caches.keys())
        for (const request of await (await caches.open(name)).keys()) urls.push(request.url)
      return urls
    })
    expect(names.some((url) => new URL(url).pathname.startsWith('/api/'))).toBe(false)
    expect(errors).toEqual([])
    await page.screenshot({
      path: fileURLToPath(new URL('../../target/e2e/offline-e5.png', import.meta.url)),
      fullPage: true,
    })
    console.log(
      'E5 offline aprovada: processo reiniciado sem rede, IndexedDB, fotos, exportação, duas abas, ACK perdido, recibos, conflito e descarte explícito com API/PostgreSQL reais.',
    )
  } catch (error) {
    console.error('Erros de JavaScript offline:', errors)
    console.error(
      'Estado offline:',
      await page
        .locator('body')
        .innerText()
        .catch(() => ''),
    )
    await page
      .screenshot({
        path: fileURLToPath(new URL('../../target/e2e/offline-e5-failure.png', import.meta.url)),
        fullPage: true,
      })
      .catch(() => {})
    throw error
  } finally {
    await context.close()
    await rm(profile, { recursive: true, force: true })
  }
}
