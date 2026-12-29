import { verifyTreatment } from './treatment-flow.mjs'
import { expect } from '@playwright/test'
import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const manager = '00000000-0000-0000-0000-000000000501'
const technician = '00000000-0000-0000-0000-000000000502'
const front = '00000000-0000-0000-0000-000000000503'

// Dados exclusivos do banco temporário. O início e a retomada usam a tela de campo.
// Respostas, conclusão e documento usam a interface com o backend real.
export async function verifyScheduling({ pagina, browser, backend, origem }) {
  async function api(path, actor = manager, body) {
    const response = await fetch(`${backend}/api/v1/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'X-Actor-Id': actor, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    expect(response.ok, `${path}: ${response.status}`).toBeTruthy()
    const text = await response.text()
    return text.trim() ? JSON.parse(text) : undefined
  }
  const machines = await api(`catalog/equipment?workFrontId=${front}`)
  const equipment = machines.find((machine) => machine.fleetNumber === 'FL-E2E')
  expect(equipment).toBeTruthy()
  await pagina.goto(`${origem}/checklists/catalogo`)
  await pagina.getByRole('button', { name: 'Novo checklist', exact: true }).click()
  await pagina.getByLabel('Nome do checklist', { exact: true }).fill('Checklist E2E agenda')
  await pagina.getByRole('button', { name: 'Salvar rascunho de definição', exact: true }).click()
  await expect(pagina.getByText('Rascunho salvo no servidor.', { exact: true })).toBeVisible()
  await pagina.reload()
  await pagina.getByRole('button', { name: 'Retomar Checklist E2E agenda', exact: true }).click()
  await expect(pagina.getByLabel('Nome do checklist', { exact: true })).toHaveValue(
    'Checklist E2E agenda',
  )
  await pagina
    .getByRole('combobox', { name: 'Categoria do checklist', exact: true })
    .selectOption(equipment.categoryId)
  await pagina.getByLabel('Título do grupo 1', { exact: true }).fill('Geral')
  await pagina.getByLabel('Código da pergunta 1 do grupo 1', { exact: true }).fill('01')
  await pagina
    .getByLabel('Descrição da pergunta 1 do grupo 1', { exact: true })
    .fill('Estado geral')
  await pagina
    .getByLabel('Instrução da pergunta 1 do grupo 1', { exact: true })
    .fill('Desligue o motor antes de verificar.')
  for (const width of [390, 768, 1440]) {
    await pagina.setViewportSize({ width, height: 1000 })
    expect(
      await pagina.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy()
    await pagina.screenshot({
      path: fileURLToPath(
        new URL(`../../target/e2e/catalog-publication-${width}.png`, import.meta.url),
      ),
      fullPage: true,
    })
  }
  const [publication] = await Promise.all([
    pagina.waitForRequest(
      (request) => request.url().endsWith('/catalog/checklists') && request.method() === 'POST',
    ),
    pagina.getByRole('button', { name: 'Publicar versão', exact: true }).click(),
  ])
  await expect(pagina.getByText('Versão publicada no servidor.', { exact: true })).toBeVisible()
  const published = publication.postDataJSON()
  const version = published.versionId,
    item = published.groups[0].items[0].id,
    checklistModel = published.modelId
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Recife' }).format(new Date())
  await pagina.goto(origem)
  const agenda = pagina.getByRole('region', { name: 'Agenda de inspeções' })
  await agenda.getByRole('button', { name: 'Agendar inspeção', exact: true }).click()
  const form = agenda.getByRole('form', { name: 'Nova inspeção agendada' })
  await form.getByRole('combobox', { name: /^Equipamento/ }).selectOption(equipment.id)
  await form.getByRole('combobox', { name: /^Checklist/ }).selectOption(version)
  await form.getByRole('combobox', { name: /^Inspetor/ }).selectOption(technician)
  await form.getByLabel('Operador', { exact: true }).fill('Operador E2E')
  await form.getByLabel('Data', { exact: true }).fill(today)
  await form.getByLabel('Horário', { exact: true }).fill('10:00')
  const creation = pagina.waitForResponse(
    (response) =>
      response.url().endsWith('/api/v1/schedule') && response.request().method() === 'POST',
  )
  await form.getByRole('button', { name: 'Salvar agendamento', exact: true }).click()
  const reserved = await (await creation).json()
  expect(reserved.status).toBe('RESERVED')
  await expect(form).not.toBeVisible()
  const next = await api('schedule', manager, {
    id: randomUUID(),
    equipmentId: equipment.id,
    responsibleId: technician,
    checklistVersionId: version,
    startsAt: `${today}T11:00:00-03:00`,
    endsAt: `${today}T11:30:00-03:00`,
  })

  const technicianContext = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1024, height: 900 },
  })
  try {
    const technicianPage = await technicianContext.newPage()
    const errors = []
    technicianPage.on('pageerror', (error) => errors.push(error.message))
    await technicianPage.goto(`${origem}/inspecoes`)
    await technicianPage.getByLabel('Usuário', { exact: true }).selectOption(technician)
    await technicianPage.getByLabel('Frente', { exact: true }).selectOption(front)
    await technicianPage.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(
      technicianPage
        .getByRole('banner', { name: 'Barra da aplicação' })
        .getByText('Técnico MVP', { exact: true }),
    ).toBeVisible()
    await technicianPage.goto(`${origem}/inspecoes`)
    await technicianPage.goto(`${origem}/inspecao-campo`)
    await technicianPage
      .getByLabel('Código QR ou UUID do equipamento', { exact: true })
      .fill('QR-INEXISTENTE')
    await technicianPage.getByRole('button', { name: 'Localizar equipamento', exact: true }).click()
    await expect(technicianPage.getByRole('alert')).toContainText('Código desconhecido')
    await technicianPage
      .getByLabel('Código QR ou UUID do equipamento', { exact: true })
      .fill('QR-MAQUINA-001')
    await technicianPage.getByRole('button', { name: 'Localizar equipamento', exact: true }).click()
    await expect(
      technicianPage.getByRole('combobox', { name: 'Equipamento', exact: true }),
    ).toHaveValue(equipment.id)
    await technicianPage
      .getByLabel('Código QR ou UUID do equipamento', { exact: true })
      .fill('QR-INEXISTENTE')
    await technicianPage.getByRole('button', { name: 'Localizar equipamento', exact: true }).click()
    await expect(
      technicianPage.getByRole('combobox', { name: 'Equipamento', exact: true }),
    ).toHaveValue('')
    await expect(
      technicianPage.getByRole('button', { name: 'Iniciar inspeção', exact: true }),
    ).toBeDisabled()
    await technicianPage
      .getByRole('combobox', { name: 'Equipamento', exact: true })
      .selectOption(equipment.id)
    const checklistAvulso = technicianPage.getByRole('combobox', { name: 'Checklist', exact: true })
    await checklistAvulso.selectOption(version)
    await expect(checklistAvulso).toHaveValue(version)
    await expect(technicianPage.getByRole('alert')).toHaveCount(0)
    const openings = []
    await technicianPage.route('**/api/v1/service-orders/inspections', async (route) => {
      openings.push(route.request().postDataJSON())
      if (openings.length === 1) {
        const committed = await route.fetch()
        expect(committed.ok()).toBeTruthy()
        await route.abort('failed')
      } else await route.continue()
    })
    await technicianPage.getByRole('button', { name: 'Iniciar inspeção', exact: true }).click()
    await expect(technicianPage.getByRole('alert')).toContainText('Verifique a conexão')
    await technicianPage.reload()
    const retryOpening = technicianPage.getByRole('button', {
      name: 'Reenviar abertura',
      exact: true,
    })
    await expect(retryOpening).toBeEnabled()
    await retryOpening.click()
    await expect(technicianPage).toHaveURL(
      new URL(`/inspecoes/${openings[0].id}/checklist`, origem).href,
    )
    expect(openings).toHaveLength(2)
    expect(openings[1]).toEqual(openings[0])
    expect(
      (await api(`service-orders/${openings[0].id}/history`, technician)).revisions,
    ).toHaveLength(1)
    await technicianPage.unroute('**/api/v1/service-orders/inspections')
    await technicianPage.goto(`${origem}/inspecoes`)
    await expect(technicianPage.getByRole('article')).toHaveCount(2)
    const first = technicianPage.getByRole('article').filter({ hasText: '10:00' })
    await expect(first.getByRole('link', { name: /Abrir inspeção de campo/ })).toHaveAttribute(
      'href',
      new RegExp(reserved.id),
    )
    await first.getByRole('button', { name: 'Solicitar cancelamento', exact: true }).click()
    await first.getByLabel('Motivo do cancelamento', { exact: true }).fill('Sem transporte E2E')
    await first.getByRole('button', { name: 'Enviar solicitação', exact: true }).click()
    await expect(
      first.getByText(
        'Cancelamento solicitado. A programação continua reservada até a decisão do gestor.',
      ),
    ).toBeVisible()
    expect((await api(`schedule/${reserved.id}`)).status).toBe('RESERVED')

    await pagina.reload()
    await agenda.getByRole('button', { name: /Detalhar agendamento de FL-E2E às 10:00/ }).click()
    await agenda
      .getByLabel('Motivo da decisão', { exact: true })
      .fill('Cancelamento autorizado E2E')
    await agenda.getByRole('button', { name: 'Aprovar cancelamento', exact: true }).click()
    await expect(agenda.getByText('Pedido aprovado. Cancelamento autorizado E2E')).toBeVisible()
    const survivingAgenda = technicianPage.waitForResponse(
      (response) => response.url().includes('/api/v1/schedule?') && response.status() === 200,
    )
    await technicianPage.reload()
    await survivingAgenda
    await expect(
      technicianPage.getByRole('link', { name: /Abrir inspeção de campo/ }),
    ).toHaveAttribute('href', new RegExp(next.id))
    await expect(technicianPage.getByRole('article')).toHaveCount(1)
    expect((await api(`schedule/${reserved.id}`)).status).toBe('CANCELLED')
    expect((await api(`schedule/${next.id}`)).status).toBe('RESERVED')

    const secondRow = agenda.getByRole('listitem').filter({ hasText: '11:00' })
    await secondRow.getByRole('button', { name: 'Editar inspeção de FL-E2E', exact: true }).click()
    const edit = agenda.getByRole('form', { name: 'Editar inspeção agendada' })
    await expect(edit.getByRole('combobox', { name: /^Checklist/ })).toHaveValue(version)
    await edit.getByLabel('Horário', { exact: true }).fill('12:00')
    await edit
      .getByLabel('Motivo da reprogramação', { exact: true })
      .fill('Nova disponibilidade E2E')
    await edit.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
    await expect(edit).not.toBeVisible()
    await technicianPage.reload()
    await expect(
      technicianPage.getByRole('article').getByText('12:00', { exact: true }),
    ).toBeVisible()

    await technicianPage.goto(`${origem}/inspecoes`)
    await technicianPage.getByRole('link', { name: /Abrir inspeção de campo/ }).click()
    await expect(technicianPage.getByRole('heading', { name: 'FL-E2E', exact: true })).toBeVisible()
    const startResponse = technicianPage.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/v1/schedule/${next.id}/start`) &&
        response.request().method() === 'POST',
    )
    await technicianPage.getByRole('button', { name: 'Iniciar inspeção', exact: true }).click()
    const execution = await (await startResponse).json()
    const order = execution.orderId,
      revision = execution.revisionId
    await expect(
      technicianPage.getByRole('heading', { name: 'Checklist E2E agenda', exact: true }),
    ).toBeVisible()
    await technicianPage.reload()
    await expect(
      technicianPage.getByRole('heading', { name: 'Checklist E2E agenda', exact: true }),
    ).toBeVisible()
    expect((await api(`schedule/${next.id}/execution`, technician)).orderId).toBe(order)
    const answerAck = technicianPage.waitForResponse(
      (response) =>
        response.url().endsWith(`/revisions/${revision}/answers`) &&
        response.request().method() === 'POST',
    )
    await technicianPage.getByLabel('Conforme', { exact: true }).check()
    await technicianPage
      .getByRole('textbox', { name: 'Observação (opcional)', exact: true })
      .fill('Conferido no E2E')
    expect((await (await answerAck).json()).version).toBe(2)
    const picture = await readFile(new URL('../../target/e2e/evidence.png', import.meta.url))
    async function uploadPicture(id, baseVersion) {
      const payload = new FormData()
      payload.append('id', id)
      payload.append('expectedVersion', String(baseVersion))
      payload.append('file', new Blob([picture], { type: 'image/png' }), 'estado-e2e.png')
      const uploaded = await fetch(
        `${backend}/api/v1/service-orders/revisions/${revision}/items/${item}/evidence`,
        {
          method: 'POST',
          headers: { 'X-Actor-Id': technician },
          body: payload,
        },
      )
      expect(uploaded.ok).toBeTruthy()
      return uploaded.json()
    }
    const retired = randomUUID()
    await uploadPicture(retired, 2)
    await pagina.goto(`${origem}/inspecoes/${order}/checklist`)
    await expect(
      pagina.getByText('Desligue o motor antes de verificar.', { exact: true }),
    ).toBeVisible()
    await pagina
      .getByRole('button', { name: 'Remover evidência estado-e2e.png', exact: true })
      .click()
    await pagina
      .getByLabel('Motivo da remoção de estado-e2e.png', { exact: true })
      .fill('Foto incorreta E2E')
    const selectedColors = await pagina
      .locator('.opcao-resposta.selecionada')
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element)
        return { color: style.color, background: style.backgroundColor }
      })
    expect(selectedColors.color).not.toBe(selectedColors.background)
    for (const width of [390, 768, 1440]) {
      await pagina.setViewportSize({ width, height: 1000 })
      await pagina.evaluate(() => window.scrollTo(0, 0))
      await expect
        .poll(() =>
          pagina.evaluate(() =>
            [...document.querySelectorAll('.t-resize')].every((container) => {
              const content = container.querySelector(':scope > .t-resize-content')
              return (
                !content ||
                Math.abs(
                  content.getBoundingClientRect().height - container.getBoundingClientRect().height,
                ) < 2
              )
            }),
          ),
        )
        .toBeTruthy()
      expect(
        await pagina.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBeTruthy()
      await pagina.screenshot({
        path: fileURLToPath(
          new URL(`../../target/e2e/evidence-removal-${width}.png`, import.meta.url),
        ),
        fullPage: true,
      })
    }
    await pagina.getByRole('button', { name: 'Ativar modo escuro', exact: true }).click()
    await pagina.screenshot({
      path: fileURLToPath(new URL('../../target/e2e/evidence-removal-dark.png', import.meta.url)),
      fullPage: true,
    })
    await pagina.getByRole('button', { name: 'Ativar modo claro', exact: true }).click()
    const removals = []
    await pagina.route('**/api/v1/service-orders/revisions/*/evidence/*/remove', async (route) => {
      removals.push(route.request().postData())
      if (removals.length === 1) {
        const committed = await route.fetch()
        expect(committed.ok()).toBeTruthy()
        await route.abort('failed')
      } else await route.continue()
    })
    await pagina
      .getByRole('button', { name: 'Confirmar remoção de estado-e2e.png', exact: true })
      .click()
    await expect(pagina.getByRole('alert')).toBeVisible()
    expect((await api(`service-orders/revisions/${revision}`, technician)).version).toBe(4)
    await expect(
      pagina.getByText('Arquivo selecionado: estado-e2e.png', { exact: true }),
    ).toBeVisible()
    await pagina
      .getByRole('button', { name: 'Confirmar remoção de estado-e2e.png', exact: true })
      .click()
    await expect(
      pagina.getByText('Arquivo selecionado: estado-e2e.png', { exact: true }),
    ).not.toBeVisible()
    expect(removals).toHaveLength(2)
    expect(removals[1]).toBe(removals[0])
    await expect(pagina.getByLabel('Anexar evidência (opcional)', { exact: true })).toBeFocused()
    const retiredContent = await api(`service-orders/revisions/${revision}/content`, technician)
    expect(retiredContent.removedEvidence).toHaveLength(1)
    expect(retiredContent.removedEvidence[0].actorId).toBe(manager)
    await pagina.reload()
    await expect(
      pagina.getByText('Arquivo selecionado: estado-e2e.png', { exact: true }),
    ).not.toBeVisible()
    const retiredRevision = await api(`service-orders/revisions/${revision}`, technician)
    expect(retiredRevision.version).toBe(4)
    const retiredFile = await fetch(`${backend}/api/v1/service-orders/evidence/${retired}`, {
      headers: { 'X-Actor-Id': technician },
    })
    expect(retiredFile.status).toBe(404)
    const replacementAck = pagina.waitForResponse(
      (response) =>
        response.url().endsWith(`/items/${item}/evidence`) &&
        response.request().method() === 'POST',
    )
    await pagina.getByLabel('Anexar evidência (opcional)', { exact: true }).setInputFiles({
      name: 'substituta-e2e.png',
      mimeType: 'image/png',
      buffer: picture,
    })
    const replacement = await (await replacementAck).json()
    await expect(
      pagina.getByText('Arquivo selecionado: substituta-e2e.png', { exact: true }),
    ).toBeVisible()
    await technicianPage.reload()
    const preparation = technicianPage.getByRole('form', { name: 'Preparação da inspeção' })
    await preparation.getByLabel('Local', { exact: true }).fill('Pátio Norte E2E')
    await preparation.getByLabel('Operador', { exact: true }).fill('Operador central E2E')
    await preparation
      .getByLabel('Observação geral', { exact: true })
      .fill('Preparação conferida no campo')
    await preparation.getByLabel('Horímetro (h)', { exact: true }).fill('100.25')
    await preparation.getByLabel('Hodômetro (km)', { exact: true }).fill('9007199254740993')
    await preparation.getByLabel('Instante da leitura', { exact: true }).fill(`${today}T10:00`)
    const preparationRequests = []
    await technicianPage.route(
      '**/api/v1/service-orders/revisions/*/preparation',
      async (route) => {
        preparationRequests.push(route.request().postData())
        if (preparationRequests.length === 1) {
          const committed = await route.fetch()
          expect(committed.ok()).toBeTruthy()
          await route.abort('failed')
        } else await route.continue()
      },
    )
    await preparation.getByRole('button', { name: 'Salvar preparação', exact: true }).click()
    await expect(preparation.getByRole('alert')).toBeVisible()
    await expect(
      technicianPage.getByRole('button', { name: 'Revisar e concluir inspeção', exact: true }),
    ).toBeDisabled()
    await preparation.getByRole('button', { name: 'Reenviar preparação', exact: true }).click()
    await expect(
      preparation.getByText('Preparação salva na plataforma.', { exact: true }),
    ).toBeVisible()
    expect(preparationRequests).toHaveLength(2)
    expect(preparationRequests[1]).toBe(preparationRequests[0])
    await technicianPage.reload()
    await expect(preparation.getByLabel('Local', { exact: true })).toHaveValue('Pátio Norte E2E')
    await expect(preparation.getByLabel('Horímetro (h)', { exact: true })).toHaveValue('100.25')
    await expect(preparation.getByLabel('Hodômetro (km)', { exact: true })).toHaveValue(
      '9007199254740993',
    )
    await pagina.reload()
    await expect(pagina.getByLabel('Operador', { exact: true })).toHaveValue('Operador central E2E')
    const preparedContent = await api(`service-orders/revisions/${revision}/content`, technician)
    expect(preparedContent.preparation.details.odometer).toBe('9007199254740993')
    expect(preparedContent.preparation.baseVersion).toBe(replacement.version)
    await technicianPage.unroute('**/api/v1/service-orders/revisions/*/preparation')
    const readingInput = preparation.getByLabel('Horímetro (h)', { exact: true })
    await readingInput.fill('99')
    const rejectedReading = technicianPage.waitForResponse(
      (response) =>
        response.url().endsWith(`/revisions/${revision}/preparation`) && response.status() === 422,
    )
    await preparation.getByRole('button', { name: 'Salvar preparação', exact: true }).click()
    expect((await (await rejectedReading).json()).code).toBe('MEASUREMENT_REGRESSION')
    await expect(readingInput).toBeEnabled()
    await expect(preparation.getByLabel('Local', { exact: true })).toHaveValue('Pátio Norte E2E')
    await readingInput.fill('100.25')
    await preparation.getByRole('button', { name: 'Salvar preparação', exact: true }).click()
    await expect(
      preparation.getByText('Preparação salva na plataforma.', { exact: true }),
    ).toBeVisible()
    const preparedRevision = await api(`service-orders/revisions/${revision}`, technician)
    await technicianPage.screenshot({
      path: fileURLToPath(new URL('../../target/e2e/preparation.png', import.meta.url)),
      fullPage: true,
    })
    await technicianPage
      .getByRole('button', { name: 'Revisar e concluir inspeção', exact: true })
      .click()
    await technicianPage
      .getByLabel('Confirmo o conteúdo desta revisão e sua conclusão.', { exact: true })
      .check()
    let lostReport
    await technicianPage.route(`**/api/v1/reports/revisions/${revision}`, async (route) => {
      if (!lostReport) {
        const emitted = await route.fetch()
        expect(emitted.ok()).toBeTruthy()
        lostReport = await emitted.json()
        await route.abort('failed')
      } else await route.continue()
    })
    const current = await api(`schedule/${next.id}`)
    await technicianPage.getByRole('button', { name: 'Confirmar conclusão', exact: true }).click()
    await expect(technicianPage.getByRole('alert')).toBeVisible()
    expect((await api(`service-orders/${order}`, technician)).status).toBe('COMPLETED')
    const reportResponse = technicianPage.waitForResponse(
      (response) =>
        response.url().endsWith(`/reports/revisions/${revision}`) &&
        response.request().method() === 'POST',
    )
    await technicianPage.getByRole('button', { name: 'Retomar conclusão', exact: true }).click()
    const report = await (await reportResponse).json()
    expect(report.id).toBe(lostReport.id)
    await expect(
      technicianPage.getByText('Inspeção concluída, PDF emitido e programação atendida.', {
        exact: true,
      }),
    ).toBeVisible()
    const downloadEvent = technicianPage.waitForEvent('download')
    await technicianPage.getByRole('button', { name: 'Baixar PDF', exact: true }).click()
    const downloadedFile = await (await downloadEvent).path()
    expect(
      createHash('sha256')
        .update(await readFile(downloadedFile))
        .digest('hex'),
    ).toBe(report.hash)
    const sealed = await api(`service-orders/revisions/${revision}`, technician)
    expect(sealed.status).toBe('SEALED')
    expect(sealed.version).toBe(preparedRevision.version + 1)
    await pagina.reload()
    await expect(pagina.getByText(/Esta revisão está somente para consulta/)).toBeVisible()
    await expect(pagina.getByRole('button', { name: /Remover evidência/ })).toHaveCount(0)
    await pagina
      .getByRole('button', { name: 'Visualizar evidência substituta-e2e.png', exact: true })
      .click()
    const centralImage = pagina.getByRole('img', {
      name: 'Evidência substituta-e2e.png',
      exact: true,
    })
    await expect(centralImage).toBeVisible()
    await expect
      .poll(() => centralImage.evaluate((image) => image.complete && image.naturalWidth === 2))
      .toBeTruthy()
    const imageDownload = pagina.waitForEvent('download')
    await pagina.getByRole('link', { name: 'Salvar substituta-e2e.png', exact: true }).click()
    const imagePath = await (await imageDownload).path()
    expect(
      createHash('sha256')
        .update(await readFile(imagePath))
        .digest('hex'),
    ).toBe(createHash('sha256').update(picture).digest('hex'))
    await pagina.reload()
    await pagina
      .getByRole('button', { name: 'Visualizar evidência substituta-e2e.png', exact: true })
      .click()
    await expect(
      pagina.getByRole('img', { name: 'Evidência substituta-e2e.png', exact: true }),
    ).toBeVisible()
    await pagina.goto(origem)
    const fulfilled = await api(`schedule/${next.id}`)
    expect(fulfilled.context.reportId).toBe(report.id)
    const replay = await api(`schedule/${next.id}/fulfill`, technician, {
      expectedVersion: current.version,
      orderId: order,
    })
    expect(replay.version).toBe(fulfilled.version)
    const indicators = await api(
      `indicators?workFrontId=${front}&from=${today}T00:00:00-03:00&to=${new Date(Date.parse(`${today}T00:00:00-03:00`) + 86400000).toISOString()}`,
    )
    expect(indicators.completedOrders).toBe(1)
    expect(indicators.schedule.fulfilled).toBe(1)
    const techLocalMode = technicianPage.getByRole('button', {
      name: 'Alternar modo de armazenamento. Atual: local',
      exact: true,
    })
    if (await techLocalMode.first().isVisible()) await techLocalMode.first().click()
    await technicianPage.goto(`${origem}/inspecoes/${order}/checklist`)
    await technicianPage.getByRole('button', { name: 'Retificar revisão', exact: true }).click()
    const rectificationForm = technicianPage.getByRole('form', { name: 'Retificação da revisão' })
    await rectificationForm
      .getByLabel('Motivo da retificação', { exact: true })
      .fill('Complemento documental E2E')
    const rectificationRequests = []
    let createdRectification
    await technicianPage.route(
      `**/api/v1/service-orders/revisions/${revision}/rectifications`,
      async (route) => {
        rectificationRequests.push(route.request().postData())
        if (!createdRectification) {
          const committed = await route.fetch()
          expect(committed.ok()).toBeTruthy()
          createdRectification = await committed.json()
          await route.abort('failed')
        } else await route.continue()
      },
    )
    await rectificationForm.getByRole('button', { name: 'Criar retificação', exact: true }).click()
    await expect(rectificationForm.getByRole('alert')).toBeVisible()
    await rectificationForm
      .getByRole('button', { name: 'Reenviar retificação', exact: true })
      .click()
    await expect(technicianPage.getByText(/REVISÃO 2/)).toBeVisible()
    expect(rectificationRequests).toHaveLength(2)
    expect(rectificationRequests[1]).toBe(rectificationRequests[0])
    const rectified = createdRectification.id
    await expect(technicianPage.getByLabel('Local', { exact: true })).toHaveValue('Pátio Norte E2E')
    const rectifiedPreparation = technicianPage.getByRole('form', {
      name: 'Preparação da inspeção',
    })
    await rectifiedPreparation.getByLabel('Horímetro (h)', { exact: true }).fill('100.26')
    await rectifiedPreparation
      .getByLabel('Motivo da correção de leitura selada', { exact: true })
      .fill('Conferência de medição')
    const deniedCorrection = technicianPage.waitForResponse(
      (response) =>
        response.url().endsWith(`/revisions/${rectified}/preparation`) && response.status() === 403,
    )
    await rectifiedPreparation
      .getByRole('button', { name: 'Salvar preparação', exact: true })
      .click()
    expect((await (await deniedCorrection).json()).code).toBe('MANAGER_REQUIRED')
    await pagina.goto(`${origem}/inspecoes/${order}/checklist`)
    const managerPreparation = pagina.getByRole('form', { name: 'Preparação da inspeção' })
    await managerPreparation
      .getByLabel('Instante da leitura', { exact: true })
      .fill(`${today}T10:01`)
    await managerPreparation
      .getByLabel('Motivo da correção de leitura selada', { exact: true })
      .fill('Instante conferido pelo gestor E2E')
    await managerPreparation.getByRole('button', { name: 'Salvar preparação', exact: true }).click()
    await expect(
      managerPreparation.getByText('Preparação salva na plataforma.', { exact: true }),
    ).toBeVisible()
    await pagina.reload()
    await expect(managerPreparation).toBeVisible()
    await expect(
      managerPreparation.getByRole('textbox', {
        name: 'Motivo da correção de leitura selada',
        exact: true,
      }),
    ).toHaveValue('Instante conferido pelo gestor E2E')
    expect(
      (await api(`service-orders/revisions/${revision}/content`, technician)).preparation.details
        .observedAt,
    ).toBe(`${today}T13:00:00Z`)
    await pagina.goto(origem)
    await technicianPage.reload()
    const editableObservation = technicianPage.getByRole('textbox', {
      name: 'Observação (opcional)',
      exact: true,
    })
    await expect(editableObservation).toBeVisible()
    await expect(editableObservation).toBeEnabled()
    await Promise.all([
      technicianPage.waitForResponse((response) =>
        response.url().endsWith(`/revisions/${rectified}/answers`),
      ),
      editableObservation.fill('Informação complementar preservada'),
    ])
    await technicianPage
      .getByRole('button', { name: 'Revisar e concluir inspeção', exact: true })
      .click()
    await technicianPage
      .getByLabel('Confirmo o conteúdo desta revisão e sua conclusão.', { exact: true })
      .check()
    const nextEmission = technicianPage.waitForResponse((response) =>
      response.url().endsWith(`/reports/revisions/${rectified}`),
    )
    await technicianPage.getByRole('button', { name: 'Confirmar conclusão', exact: true }).click()
    const nextReport = await (await nextEmission).json()
    await expect(
      technicianPage.getByText('Inspeção concluída e PDF emitido.', { exact: true }),
    ).toBeVisible()
    await technicianPage.reload()
    await technicianPage.getByRole('link', { name: 'Consultar revisão 1', exact: true }).click()
    await expect(technicianPage.getByText(/REVISÃO 1/)).toBeVisible()
    await expect(
      technicianPage.getByRole('textbox', { name: 'Observação (opcional)', exact: true }),
    ).toHaveValue('Conferido no E2E')
    await expect(
      technicianPage.getByRole('textbox', { name: 'Observação (opcional)', exact: true }),
    ).toBeDisabled()
    await expect(
      technicianPage.getByRole('button', { name: 'Retificar revisão', exact: true }),
    ).toHaveCount(0)
    await technicianPage
      .getByRole('button', { name: 'Consultar ou emitir PDF da revisão 1', exact: true })
      .click()
    const preservedDownload = technicianPage.waitForEvent('download')
    await technicianPage.getByRole('link', { name: 'Salvar PDF da revisão 1', exact: true }).click()
    const preservedPath = await (await preservedDownload).path()
    expect(
      createHash('sha256')
        .update(await readFile(preservedPath))
        .digest('hex'),
    ).toBe(report.hash)
    await technicianPage.getByRole('link', { name: 'Voltar à revisão atual', exact: true }).click()
    await expect(technicianPage.getByText(/REVISÃO 2/)).toBeVisible()
    expect(nextReport.id).not.toBe(report.id)
    expect(nextReport.hash).not.toBe(report.hash)
    const correctedPdf = await fetch(`${backend}/api/v1/reports/${nextReport.id}/file`, {
      headers: { 'X-Actor-Id': technician },
    })
    expect(correctedPdf.ok).toBeTruthy()
    expect(
      createHash('sha256')
        .update(Buffer.from(await correctedPdf.arrayBuffer()))
        .digest('hex'),
    ).toBe(nextReport.hash)
    expect((await api(`schedule/${next.id}`)).context.reportId).toBe(report.id)
    await pagina.reload()
    await agenda
      .getByRole('button', { name: /Detalhar agendamento de FL-E2E às 12:00.*Realizada/ })
      .click()
    await agenda.getByRole('button', { name: 'Consultar PDF do atendimento', exact: true }).click()
    const download = pagina.waitForEvent('download')
    await agenda.getByRole('link', { name: 'Salvar PDF', exact: true }).click()
    const file = await download
    const bytes = await readFile(await file.path())
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(report.hash)
    await technicianPage.goto(`${origem}/inspecoes`)
    await expect(technicianPage.getByRole('article')).toHaveCount(0)

    const component = randomUUID(),
      defect = randomUUID()
    await api('catalog/components', manager, { id: component, name: 'Motor E2E conclusão' })
    await api('catalog/defect-types', manager, { id: defect, name: 'Vazamento E2E conclusão' })
    const ncSchedule = await api('schedule', manager, {
      id: randomUUID(),
      equipmentId: equipment.id,
      responsibleId: technician,
      checklistVersionId: version,
      startsAt: `${today}T15:00:00-03:00`,
      endsAt: `${today}T15:30:00-03:00`,
    })
    await technicianPage.goto(`${origem}/inspecao-campo?programacaoId=${ncSchedule.id}`)
    const ncStart = technicianPage.waitForResponse((response) =>
      response.url().endsWith(`/schedule/${ncSchedule.id}/start`),
    )
    await technicianPage.getByRole('button', { name: 'Iniciar inspeção', exact: true }).click()
    const ncExecution = await (await ncStart).json()
    const ncSaved = technicianPage.waitForResponse((response) =>
      response.url().endsWith(`/revisions/${ncExecution.revisionId}/answers`),
    )
    await technicianPage.getByLabel('Não conforme', { exact: true }).check()
    await ncSaved
    await expect(
      technicianPage.getByRole('button', { name: 'Revisar e concluir inspeção', exact: true }),
    ).toBeDisabled()
    await technicianPage
      .getByRole('textbox', { name: 'Observação obrigatória', exact: true })
      .fill('Foram encontradas marcas de vazamento.')
    await technicianPage
      .getByRole('button', { name: 'Revisar e concluir inspeção', exact: true })
      .click()
    await technicianPage.locator('.checklist-conclusao').screenshot({
      path: fileURLToPath(new URL('../../target/e2e/conclusao-nc-inicial.png', import.meta.url)),
    })
    await technicianPage.getByRole('combobox', { name: /^Componente/ }).selectOption(component)
    await technicianPage.getByRole('combobox', { name: /^Tipo de defeito/ }).selectOption(defect)
    await technicianPage
      .getByRole('textbox', { name: 'Descrição da não conformidade', exact: true })
      .fill('Vazamento no circuito E2E')
    await expect(technicianPage.getByRole('combobox', { name: /^Criticidade/ })).toHaveValue('')
    await technicianPage.getByRole('combobox', { name: /^Criticidade/ }).selectOption('CRITICAL')
    for (const width of [390, 768, 1440]) {
      await technicianPage.setViewportSize({ width, height: 1000 })
      await technicianPage.locator('.checklist-conclusao').scrollIntoViewIfNeeded()
      expect(
        await technicianPage.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBeTruthy()
      await technicianPage.locator('.checklist-conclusao').screenshot({
        path: fileURLToPath(new URL(`../../target/e2e/conclusao-nc-${width}.png`, import.meta.url)),
      })
    }
    await technicianPage.getByRole('button', { name: 'Ativar modo escuro', exact: true }).click()
    await technicianPage.locator('.checklist-conclusao').screenshot({
      path: fileURLToPath(new URL('../../target/e2e/conclusao-nc-dark.png', import.meta.url)),
    })
    await technicianPage.getByRole('button', { name: 'Ativar modo claro', exact: true }).click()
    await technicianPage
      .getByLabel('Confirmo o conteúdo desta revisão e sua conclusão.', { exact: true })
      .check()
    await technicianPage.getByRole('button', { name: 'Confirmar conclusão', exact: true }).click()
    await expect(
      technicianPage.getByText('Inspeção concluída, PDF emitido e programação atendida.', {
        exact: true,
      }),
    ).toBeVisible()
    const findings = (await api(`nonconformities?workFrontId=${front}`)).filter(
      (finding) => finding.orderId === ncExecution.orderId,
    )
    expect(findings).toHaveLength(1)
    expect(findings[0].criticidade).toBe('CRITICAL')
    expect(findings[0].componente_id).toBe(component)
    expect(findings[0].tipo_defeito_id).toBe(defect)
    expect(findings[0].situacao).toBe('OPEN')
    await technicianPage.reload()
    await expect(technicianPage.getByText(/somente para consulta/)).toBeVisible()
    expect(
      (await api(`nonconformities?workFrontId=${front}`)).filter(
        (finding) => finding.orderId === ncExecution.orderId,
      ),
    ).toHaveLength(1)
    // Outra inspeção conforme não encerra a NC sem vínculo e verificação explícitos.
    const reinspectionOrder = await api('service-orders', technician, {
      id: randomUUID(),
      equipmentId: equipment.id,
    })
    const reinspectionRevision = await api(
      `service-orders/${reinspectionOrder.id}/revisions`,
      technician,
      { id: randomUUID(), checklistVersionId: version },
    )
    const reinspectionAnswers = await api(
      `service-orders/revisions/${reinspectionRevision.id}/answers`,
      technician,
      {
        expectedVersion: 1,
        responses: [
          { itemId: item, condition: 'CONFORMING', observation: 'Reinspeção E6 conforme' },
        ],
      },
    )
    const reinspectionSealed = await api(
      `service-orders/revisions/${reinspectionRevision.id}/seal`,
      technician,
      { expectedVersion: reinspectionAnswers.version, findings: [] },
    )
    await api(`service-orders/revisions/${reinspectionRevision.id}/confirmations`, technician, {
      hash: reinspectionSealed.hash,
      intention: 'Confirmo a reinspeção',
    })
    const reinspectionStarted = await api(
      `service-orders/${reinspectionOrder.id}/start`,
      technician,
      { expectedVersion: 1 },
    )
    await api(`service-orders/${reinspectionOrder.id}/complete`, technician, {
      expectedVersion: reinspectionStarted.version,
    })
    expect((await api(`nonconformities/${findings[0].id}`)).situacao).toBe('OPEN')
    // Nova publicação arquiva a versão original, sem mudar as perguntas da execução/retificação.
    await technicianPage.goto(`${origem}/checklists/catalogo`)
    await technicianPage
      .getByRole('button', { name: 'Consultar Checklist E2E agenda, versão 1', exact: true })
      .click()
    await technicianPage
      .getByRole('button', { name: 'Preparar próxima versão', exact: true })
      .click()
    await technicianPage.getByLabel('Título do grupo 1', { exact: true }).fill('Grupo novo')
    await technicianPage.getByLabel('Código da pergunta 1 do grupo 1', { exact: true }).fill('02')
    await technicianPage
      .getByLabel('Descrição da pergunta 1 do grupo 1', { exact: true })
      .fill('Pergunta da nova publicação')
    const nextInstruction = technicianPage.getByRole('textbox', {
      name: 'Instrução da pergunta 1 do grupo 1',
      exact: true,
    })
    await expect(nextInstruction).toHaveValue('Desligue o motor antes de verificar.')
    await nextInstruction.fill('Verifique se o acessório está instalado.')
    await technicianPage
      .getByLabel('Permitir não aplicável — pergunta 1, grupo 1', { exact: true })
      .check()
    const [nextPublication] = await Promise.all([
      technicianPage.waitForRequest(
        (request) => request.url().endsWith('/catalog/checklists') && request.method() === 'POST',
      ),
      technicianPage.getByRole('button', { name: 'Publicar versão', exact: true }).click(),
    ])
    const latestPublishedVersion = nextPublication.postDataJSON().versionId
    await expect(
      technicianPage.getByText('Versão publicada no servidor.', { exact: true }),
    ).toBeVisible()
    await technicianPage.goto(`${origem}/inspecoes/${ncExecution.orderId}/checklist`)
    await expect(
      technicianPage.getByRole('heading', { name: '01 Estado geral', exact: true }),
    ).toBeVisible()
    await expect(
      technicianPage.getByText('Desligue o motor antes de verificar.', { exact: true }),
    ).toBeVisible()
    await technicianPage.getByRole('button', { name: 'Retificar revisão', exact: true }).click()
    const ncRectification = technicianPage.getByRole('form', { name: 'Retificação da revisão' })
    await ncRectification
      .getByLabel('Motivo da retificação', { exact: true })
      .fill('Complementar sem duplicar NC')
    await ncRectification.getByRole('button', { name: 'Criar retificação', exact: true }).click()
    await expect(technicianPage.getByText(/REVISÃO 2/)).toBeVisible()
    await technicianPage
      .getByRole('button', { name: 'Revisar e concluir inspeção', exact: true })
      .click()
    await expect(technicianPage.getByText(/NC já registrada/)).toBeVisible()
    await expect(technicianPage.getByRole('combobox', { name: /^Criticidade/ })).toHaveCount(0)
    await technicianPage
      .getByLabel('Confirmo o conteúdo desta revisão e sua conclusão.', { exact: true })
      .check()
    await technicianPage.getByRole('button', { name: 'Confirmar conclusão', exact: true }).click()
    await expect(
      technicianPage.getByText('Inspeção concluída e PDF emitido.', { exact: true }),
    ).toBeVisible()
    const afterRectification = (await api(`nonconformities?workFrontId=${front}`)).filter(
      (finding) => finding.orderId === ncExecution.orderId,
    )
    expect(afterRectification).toHaveLength(1)
    expect(afterRectification[0].id).toBe(findings[0].id)
    expect(afterRectification[0].situacao).toBe('OPEN')
    await technicianPage.screenshot({
      path: fileURLToPath(new URL('../../target/e2e/rectified-existing-nc.png', import.meta.url)),
      fullPage: true,
    })
    const latestSchedule = await api('schedule', manager, {
      id: randomUUID(),
      equipmentId: equipment.id,
      responsibleId: technician,
      checklistVersionId: latestPublishedVersion,
      startsAt: `${today}T16:00:00-03:00`,
      endsAt: `${today}T16:30:00-03:00`,
    })
    await technicianPage.goto(`${origem}/inspecao-campo?programacaoId=${latestSchedule.id}`)
    await technicianPage.getByRole('button', { name: 'Iniciar inspeção', exact: true }).click()
    await expect(
      technicianPage.getByRole('heading', { name: '01 Pergunta da nova publicação', exact: true }),
    ).toBeVisible()
    await expect(
      technicianPage.getByText('Verifique se o acessório está instalado.', { exact: true }),
    ).toBeVisible()
    await expect(
      technicianPage.getByRole('heading', { name: '01 Estado geral', exact: true }),
    ).toHaveCount(0)
    const pendingNa = technicianPage.getByRole('button', {
      name: 'Revisar e concluir inspeção',
      exact: true,
    })
    await technicianPage.getByLabel('Não aplicável', { exact: true }).check()
    await expect(
      technicianPage
        .getByRole('paragraph')
        .filter({ hasText: /^Justifique com observação ou foto\.$/ }),
    ).toBeVisible()
    const justificativaNa = technicianPage
      .locator('.pendencia-checklist')
      .filter({ hasText: /^Justifique com observação ou foto\.$/ })
    await expect(justificativaNa).toHaveCount(1)
    await expect(pendingNa).toBeDisabled()
    await technicianPage.getByLabel('Anexar evidência (opcional)', { exact: true }).setInputFiles({
      name: 'justificativa-na.png',
      mimeType: 'image/png',
      buffer: picture,
    })
    await expect(
      technicianPage.getByText('Arquivo selecionado: justificativa-na.png', { exact: true }),
    ).toBeVisible()
    await expect(justificativaNa).toHaveCount(0)
    await expect(pendingNa).toBeEnabled()
    await technicianPage.reload()
    await expect(technicianPage.getByLabel('Não aplicável', { exact: true })).toBeChecked()
    await expect(pendingNa).toBeEnabled()
    const otherCategory = randomUUID()
    await api('catalog/categories', manager, {
      id: otherCategory,
      name: 'Categoria incompatível E2E',
    })
    const incompatible = {
      ...published,
      modelId: randomUUID(),
      versionId: randomUUID(),
      categoryId: otherCategory,
      name: 'Checklist incompatível E2E',
      groups: published.groups.map((group) => ({
        ...group,
        id: randomUUID(),
        items: group.items.map((question) => ({ ...question, id: randomUUID() })),
      })),
    }
    await api('catalog/checklists', technician, incompatible)
    const orderForCompatibility = await api('service-orders', technician, {
      id: randomUUID(),
      equipmentId: equipment.id,
    })
    const refusal = await fetch(
      `${backend}/api/v1/service-orders/${orderForCompatibility.id}/revisions`,
      {
        method: 'POST',
        headers: { 'X-Actor-Id': technician, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: randomUUID(), checklistVersionId: incompatible.versionId }),
      },
    )
    expect(refusal.status).toBe(422)
    expect((await refusal.json()).code).toBe('CHECKLIST_INELIGIBLE')
    await technicianPage.goto(`${origem}/inspecao-campo`)
    await technicianPage
      .getByRole('combobox', { name: 'Fabricante', exact: true })
      .selectOption(equipment.manufacturerId)
    await technicianPage
      .getByRole('combobox', { name: 'Categoria', exact: true })
      .selectOption(equipment.categoryId)
    await technicianPage
      .getByRole('combobox', { name: 'Modelo', exact: true })
      .selectOption(equipment.modelId)
    await technicianPage
      .getByRole('combobox', { name: 'Equipamento', exact: true })
      .selectOption(equipment.id)
    await technicianPage
      .getByRole('combobox', { name: 'Checklist', exact: true })
      .selectOption(latestPublishedVersion)
    await expect(
      technicianPage.getByRole('option', { name: /Checklist incompatível E2E/ }),
    ).toHaveCount(0)
    const managerOrder = await api('service-orders', manager, {
      id: randomUUID(),
      equipmentId: equipment.id,
    })
    const deniedOrder = technicianPage.waitForResponse((response) =>
      response.url().endsWith(`/service-orders/${managerOrder.id}`),
    )
    await technicianPage.goto(`${origem}/inspecoes/${managerOrder.id}/checklist`)
    expect((await deniedOrder).status()).toBe(403)
    await expect(technicianPage.getByRole('alert')).toBeVisible()
    await expect(
      technicianPage.getByRole('heading', { name: 'Checklist E2E agenda', exact: true }),
    ).toHaveCount(0)
    const occurrenceQuery = pagina.waitForRequest(
      (request) =>
        request.url().includes('/service-orders/occurrences?') &&
        new URL(request.url()).searchParams.has('from'),
    )
    await pagina.goto(
      `${origem}/inspecoes?aba=ultimas-ocorrencias&buscaOcorrencia=Vazamento&criticidadeOcorrencia=CRITICA&inicioOcorrencia=${today}&fimOcorrencia=${today}`,
    )
    const occurrenceParameters = new URL((await occurrenceQuery).url()).searchParams
    expect(occurrenceParameters.get('severity')).toBe('CRITICAL')
    expect(occurrenceParameters.get('from')).toBe(`${today}T03:00:00.000Z`)
    await expect(
      pagina.getByRole('searchbox', { name: 'Buscar ocorrências', exact: true }),
    ).toHaveValue('Vazamento')
    await pagina.reload()
    await expect(
      pagina.getByRole('searchbox', { name: 'Buscar ocorrências', exact: true }),
    ).toHaveValue('Vazamento')

    const occurrence = pagina
      .getByRole('region', { name: 'Últimas ocorrências por equipamento' })
      .getByRole('row')
      .filter({
        has: pagina.getByRole('button', { name: `Tratar ${findings[0].id}`, exact: true }),
      })
      .first()
    await occurrence.getByRole('button', { name: 'Agendar inspeção para FL-E2E' }).click()
    const occurrenceForm = pagina.getByRole('form', { name: 'Nova inspeção agendada' })
    await expect(occurrenceForm.getByRole('combobox', { name: /^Equipamento/ })).toHaveValue(
      equipment.id,
    )
    await expect(occurrenceForm.getByRole('combobox', { name: /^Equipamento/ })).toBeDisabled()
    await occurrenceForm
      .getByRole('combobox', { name: /^Checklist/ })
      .selectOption(latestPublishedVersion)
    await occurrenceForm.getByRole('combobox', { name: /^Inspetor/ }).selectOption(technician)
    await occurrenceForm.getByLabel('Horário', { exact: true }).fill('17:15')
    const occurrenceResponse = pagina.waitForResponse(
      (response) =>
        response.url().endsWith('/api/v1/schedule') && response.request().method() === 'POST',
    )
    await occurrenceForm.getByRole('button', { name: 'Salvar agendamento', exact: true }).click()
    const response = await occurrenceResponse
    expect(response.ok()).toBeTruthy()
    const linked = await response.json()
    expect(linked.context.nonconformityId).toBe(findings[0].id)
    const originalNc = await api(`nonconformities/${linked.context.nonconformityId}`)
    expect(originalNc.equipmentId).toBe(equipment.id)
    await expect(occurrenceForm).not.toBeVisible()
    await pagina.reload()
    const board = pagina.getByRole('region', { name: 'Agenda da equipe' })
    const boardSlot = board
      .getByRole('article')
      .filter({ has: pagina.getByRole('button', { name: /Detalhes de FL-E2E, 17:15/ }) })
    await expect(boardSlot.getByText(/Ocorrência/)).toBeVisible()
    const occurrenceSlot = pagina.getByRole('button', {
      name: /Detalhar agendamento de FL-E2E às 17:15/,
    })
    await occurrenceSlot.click()
    await expect(pagina.getByText('Origem: Ocorrência', { exact: true })).toBeVisible()
    const selectedSlot = pagina
      .getByRole('region', { name: 'Agenda de inspeções' })
      .getByRole('listitem')
      .filter({ hasText: '17:15' })
    await technicianPage.goto(`${origem}/inspecoes`)
    await technicianPage.getByLabel('Período da agenda pessoal').selectOption('data')
    await technicianPage.getByLabel('Data da agenda pessoal').fill(today)
    const assigned = technicianPage.getByRole('article').filter({ hasText: '17:15' })
    await expect(assigned.getByText('Ocorrência', { exact: true })).toBeVisible()
    await expect(assigned.getByRole('link', { name: /Abrir inspeção de campo/ })).toHaveAttribute(
      'href',
      new RegExp(linked.id),
    )
    const linkedExecution = await api(`schedule/${linked.id}/start`, technician, {
      expectedVersion: linked.version,
      checklistVersionId: latestPublishedVersion,
    })
    await selectedSlot
      .getByRole('button', { name: 'Cancelar inspeção de FL-E2E', exact: true })
      .click()
    await pagina
      .getByLabel('Motivo do cancelamento da programação')
      .fill('Fim da programação de ocorrência')
    await pagina.getByRole('button', { name: 'Confirmar cancelamento', exact: true }).click()
    await expect(pagina.getByRole('alert')).toContainText('Cancele a ordem de serviço iniciada')
    await pagina.goto(`${origem}/inspecoes`)
    const orderCard = pagina.getByRole('article').filter({ hasText: linkedExecution.orderId })
    await orderCard.getByRole('button', { name: 'Cancelar ordem de serviço', exact: true }).click()
    await orderCard
      .getByLabel('Motivo do cancelamento da ordem')
      .fill('Execução da ocorrência interrompida')
    await orderCard.getByRole('button', { name: 'Confirmar cancelamento da ordem' }).click()
    await expect(
      pagina.getByText('Ordem de serviço cancelada no servidor.', { exact: true }),
    ).toBeVisible()
    expect((await api(`service-orders/${linkedExecution.orderId}`)).status).toBe('CANCELLED')
    expect((await api(`schedule/${linked.id}`)).status).toBe('RESERVED')
    await selectedSlot
      .getByRole('button', { name: 'Cancelar inspeção de FL-E2E', exact: true })
      .click()
    await pagina
      .getByLabel('Motivo do cancelamento da programação')
      .fill('Fim da programação de ocorrência')
    await pagina.getByRole('button', { name: 'Confirmar cancelamento', exact: true }).click()
    await expect(selectedSlot.getByText('Cancelada', { exact: true })).toBeVisible()
    const cancelled = await api(`schedule/${linked.id}`)
    expect(cancelled.context.nonconformityId).toBe(linked.context.nonconformityId)
    expect(
      (await api(`schedule/${linked.id}/history`)).some((event) => event.action === 'CANCELLED'),
    ).toBeTruthy()
    expect((await api(`schedule/${linked.id}/execution`)).orderId).toBe(linkedExecution.orderId)
    await technicianPage.reload()
    await expect(assigned).toHaveCount(0)
    await technicianPage.getByLabel('Situação da programação').selectOption('CANCELADA')
    await expect(assigned.getByText('Cancelada', { exact: true })).toBeVisible()
    await expect(assigned.getByRole('link')).toHaveCount(0)
    const orderIds = Array.from({ length: 101 }, () => randomUUID())
    for (let index = 0; index < orderIds.length; index += 8) {
      await Promise.all(
        orderIds
          .slice(index, index + 8)
          .map((id) => api('service-orders', technician, { id, equipmentId: equipment.id })),
      )
    }
    const firstPage = await api(`service-orders?workFrontId=${front}&limit=100`)
    expect(firstPage).toHaveLength(100)
    const missingFromFirstPage = orderIds.find((id) => !firstPage.some((order) => order.id === id))
    expect(missingFromFirstPage).toBeTruthy()
    await pagina.goto(
      `${origem}/inspecoes?${new URLSearchParams({ busca: missingFromFirstPage, inicio: today, fim: today, ordem: 'latest' })}`,
    )
    const list = pagina.getByRole('region', { name: 'Lista de inspeções', exact: true })
    await expect(list.getByRole('group', { name: 'Resultados de inspeções', exact: true }).getByRole('article')).toHaveCount(1)
    await expect(list.getByRole('link', { name: 'Abrir inspeção', exact: true })).toHaveAttribute(
      'href',
      `/inspecoes/${missingFromFirstPage}/checklist`,
    )
    await pagina.reload()
    await expect(list.getByRole('group', { name: 'Resultados de inspeções', exact: true }).getByRole('article')).toHaveCount(1)
    await expect(list.getByRole('searchbox', { name: 'Buscar inspeção' })).toHaveValue(
      missingFromFirstPage,
    )
    await pagina.goto(`${origem}/equipamentos`)
    await pagina.getByRole('button', { name: 'Abrir FL-E2E', exact: true }).click()
    const lastReadings = pagina.getByRole('region', {
      name: 'Últimas leituras de FL-E2E',
      exact: true,
    })
    await expect(lastReadings.getByText('100.25 h', { exact: true })).toBeVisible()
    await expect(lastReadings.getByText('9007199254740993 km', { exact: true })).toBeVisible()
    await expect(
      lastReadings.getByRole('link', { name: 'Consultar inspeção da leitura' }).first(),
    ).toHaveAttribute('href', `/inspecoes/${order}/checklist?revisaoId=${rectified}`)
    await pagina.reload()
    await pagina.getByRole('button', { name: 'Abrir FL-E2E', exact: true }).click()
    await expect(lastReadings.getByText('100.25 h', { exact: true })).toBeVisible()
    await pagina.getByText('Gerenciar fabricantes, categorias e modelos', { exact: true }).click()
    const meterPolicy = pagina.getByRole('form', { name: 'Configuração de medidores por modelo' })
    await meterPolicy.getByLabel('Modelo para configurar medidores').selectOption(equipment.modelId)
    await meterPolicy.getByLabel('Horímetro do modelo').selectOption('REQUIRED')
    await meterPolicy.getByLabel('Hodômetro do modelo').selectOption('NOT_APPLICABLE')
    await meterPolicy.getByLabel('Motivo da configuração').fill('Manual do equipamento')
    await meterPolicy.getByRole('button', { name: 'Salvar configuração de medidores' }).click()
    await expect(meterPolicy.getByText('Configuração de medidores confirmada.')).toBeVisible()
    const newOrder = randomUUID(),
      newRevision = randomUUID()
    await api('service-orders/inspections', technician, {
      id: newOrder,
      revisionId: newRevision,
      equipmentId: equipment.id,
      checklistVersionId: latestPublishedVersion,
    })
    await technicianPage.goto(`${origem}/inspecoes/${newOrder}/checklist`)
    const configuredPreparation = technicianPage.getByRole('form', {
      name: 'Preparação da inspeção',
    })
    await expect(configuredPreparation.getByLabel('Hodômetro (km)', { exact: true })).toBeDisabled()
    await expect(
      configuredPreparation.getByLabel('Horímetro (h)', { exact: true }),
    ).toHaveAccessibleDescription('obrigatório para selar')
    const configuredContent = await api(
      `service-orders/revisions/${newRevision}/content`,
      technician,
    )
    expect(configuredContent.meterConfiguration).toMatchObject({
      version: 1,
      hourMeter: 'REQUIRED',
      odometer: 'NOT_APPLICABLE',
    })
    expect(errors).toEqual([])
    console.log(
      'E2E agenda aprovado: sessões distintas, início/retomada, resposta, selagem, confirmação, conclusão, PDF e atendimento pela interface, incluindo resposta de emissão perdida e retry com documento único.',
    )
    await api(`service-orders/revisions/${newRevision}/preparation`, technician, {
      id: randomUUID(),
      expectedVersion: 1,
      location: 'Preparação central concorrente',
      operator: '',
      notes: '',
      hourMeter: '101',
      odometer: null,
      observedAt: new Date().toISOString(),
    })
    await technicianPage.getByLabel('Conforme', { exact: true }).check()
    const localObservation = technicianPage.getByRole('textbox', {
      name: 'Observação (opcional)',
      exact: true,
    })
    const answerConflict = technicianPage.waitForResponse(
      (response) =>
        response.url().endsWith(`/revisions/${newRevision}/answers`) && response.status() === 409,
    )
    await localObservation.fill('Conteúdo local preservado após conflito')
    await answerConflict
    await expect(
      technicianPage.getByRole('status').filter({ hasText: /^Conflito de versão$/ }),
    ).toBeVisible()
    await technicianContext.setOffline(true)
    const discard = technicianPage.getByRole('button', {
      name: 'Descartar alterações locais e recarregar',
      exact: true,
    })
    await discard.click()
    await expect(discard).toBeEnabled()
    await expect(localObservation).toHaveValue('Conteúdo local preservado após conflito')
    await expect(
      technicianPage.getByText('Revisão central · Conflito de versão', { exact: true }),
    ).toBeVisible()
    await expect(
      technicianPage.getByText('Respostas salvas na plataforma', { exact: true }),
    ).not.toBeVisible()
    await expect(
      technicianPage.getByRole('status').filter({ hasText: /^Conflito de versão$/ }),
    ).toBeVisible()
    await technicianContext.setOffline(false)
    await discard.click()
    await expect(technicianPage.getByLabel('Conforme', { exact: true })).not.toBeChecked()
    await expect(configuredPreparation.getByLabel('Local', { exact: true })).toHaveValue(
      'Preparação central concorrente',
    )
    await verifyTreatment({
      pagina,
      technicianPage,
      origem,
      id: findings[0].id,
      technician,
      manager,
      api,
      reinspection: reinspectionRevision.id,
      equipmentId: equipment.id,
    })
    return { equipment, checklistVersionId: latestPublishedVersion }
  } catch (error) {
    console.error('Estado da sessão gestora:', await pagina.locator('body').innerText())
    const failedPage = technicianContext.pages()[0]
    if (failedPage) {
      await failedPage.screenshot({
        path: fileURLToPath(new URL('../../target/e2e/scheduling-failure.png', import.meta.url)),
        fullPage: true,
      })
      console.error('Estado da sessão técnica:', await failedPage.locator('body').innerText())
    }
    throw error
  } finally {
    await technicianContext.close()
  }
}
