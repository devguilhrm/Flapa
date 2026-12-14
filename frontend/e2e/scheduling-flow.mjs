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
  const version = randomUUID(),
    item = randomUUID()
  await api('catalog/checklists', technician, {
    modelId: randomUUID(),
    versionId: version,
    categoryId: equipment.categoryId,
    name: 'Checklist E2E agenda',
    groups: [
      {
        id: randomUUID(),
        title: 'Geral',
        items: [
          {
            id: item,
            code: '01',
            description: 'Estado geral',
            required: true,
            allowsNotApplicable: false,
            observationRequired: false,
            evidenceRequired: false,
          },
        ],
      },
    ],
  })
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
    await technicianPage.reload()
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
      .getByLabel('Observação (opcional)', { exact: true })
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
    await pagina
      .getByRole('button', { name: /Alternar modo de armazenamento/ })
      .first()
      .waitFor({ state: 'visible' })
    const localMode = pagina.getByRole('button', {
      name: 'Alternar modo de armazenamento. Atual: local',
      exact: true,
    })
    if (await localMode.first().isVisible()) await localMode.first().click()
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
    expect(sealed.version).toBe(replacement.version + 1)
    await pagina.reload()
    await expect(pagina.getByText(/Esta revisão está somente para consulta/)).toBeVisible()
    await expect(pagina.getByRole('button', { name: /Remover evidência/ })).toHaveCount(0)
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
    const rectified = randomUUID()
    await api(`service-orders/revisions/${revision}/rectifications`, technician, {
      id: rectified,
      reason: 'Complemento documental E2E',
    })
    const changed = await api(`service-orders/revisions/${rectified}/answers`, technician, {
      expectedVersion: 1,
      responses: [
        {
          itemId: item,
          condition: 'CONFORMING',
          observation: 'Informação complementar preservada',
        },
      ],
    })
    const rectifiedSeal = await api(`service-orders/revisions/${rectified}/seal`, technician, {
      expectedVersion: changed.version,
      findings: [],
    })
    await api(`service-orders/revisions/${rectified}/confirmations`, technician, {
      hash: rectifiedSeal.hash,
      intention: 'Confirmo a retificação E2E',
    })
    const nextReport = await api(`reports/revisions/${rectified}`, technician, {})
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
    await technicianPage.reload()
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
    await technicianPage
      .getByRole('button', { name: 'Revisar e concluir inspeção', exact: true })
      .click()
    await technicianPage.locator('.checklist-conclusao').screenshot({
      path: fileURLToPath(new URL('../../target/e2e/conclusao-nc-inicial.png', import.meta.url)),
    })
    await technicianPage.getByRole('combobox', { name: /^Componente/ }).selectOption(component)
    await technicianPage.getByRole('combobox', { name: /^Tipo de defeito/ }).selectOption(defect)
    await technicianPage
      .getByLabel('Descrição da não conformidade', { exact: true })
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
    await technicianPage
      .locator('.checklist-conclusao')
      .screenshot({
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
    expect(errors).toEqual([])
    console.log(
      'E2E agenda aprovado: sessões distintas, início/retomada, resposta, selagem, confirmação, conclusão, PDF e atendimento pela interface, incluindo resposta de emissão perdida e retry com documento único.',
    )
  } finally {
    await technicianContext.close()
  }
}
