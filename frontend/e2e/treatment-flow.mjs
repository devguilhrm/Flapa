import { expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export async function verifyTreatment({
  pagina,
  technicianPage,
  origem,
  id,
  technician,
  manager,
  api,
  reinspection,
  equipmentId,
}) {
  const picture = await readFile(
    fileURLToPath(new URL('../../target/e2e/evidence.png', import.meta.url)),
  )
  const path = `${origem}/nao-conformidades/${id}`
  await pagina.goto(path)
  const managerPanel = pagina.getByRole('region', { name: 'Tratamento central' })
  const origin = await api(`nonconformities/${id}`)
  await expect(
    managerPanel.getByRole('link', { name: 'Consultar inspeção de origem', exact: true }),
  ).toHaveAttribute(
    'href',
    `/inspecoes/${origin.orderId}/checklist?revisaoId=${origin.sourceRevisionId}`,
  )
  let release = pagina.getByRole('region', { name: 'Liberação de uso', exact: true })
  await expect(release.getByText('Bloqueado', { exact: true })).toBeVisible()
  await release.getByRole('combobox', { name: /^Decisão de uso/ }).selectOption('release')
  await release
    .getByRole('textbox', { name: /^Motivo da decisão/ })
    .fill('Tentativa com NC crítica ativa')
  await release.getByRole('button', { name: 'Registrar decisão', exact: true }).click()
  await expect(release.getByRole('alert')).toContainText('NC alta/crítica ativa')
  await release.getByRole('checkbox').check()
  await release.getByRole('button', { name: 'Descartar decisão local', exact: true }).click()
  await expect(release.getByRole('combobox', { name: /^Decisão de uso/ })).toBeEnabled()
  await release.getByRole('combobox', { name: /^Decisão de uso/ }).selectOption('block')
  await release
    .getByRole('textbox', { name: /^Motivo da decisão/ })
    .fill('Bloqueio E6 até correção verificada')
  await release.getByRole('button', { name: 'Registrar decisão', exact: true }).click()
  await expect(release.getByText('Decisão registrada no servidor.', { exact: true })).toBeVisible()
  await managerPanel.getByRole('combobox', { name: /^Responsável/ }).selectOption(technician)
  await managerPanel.getByLabel('Prazo (Recife)', { exact: true }).fill('2027-01-15T15:00')
  await managerPanel.getByRole('button', { name: 'Atribuir responsável', exact: true }).click()
  await expect(managerPanel.getByText(/ATRIBUIDA/)).toBeVisible()
  console.log('E6 liberação: NC crítica recusada e bloqueio explícito registrado.')
  for (let attempt = 1; attempt <= 2; attempt++) {
    await technicianPage.goto(`${origem}/inspecoes`)
    await technicianPage.getByRole('link', { name: new RegExp(`Corrigir.*${id}`) }).click()
    await expect(technicianPage).toHaveURL(path)
    const execution = technicianPage.getByRole('region', { name: 'Tratamento central' })
    await execution
      .getByLabel('Ação corretiva', { exact: true })
      .fill(`Correção E6 tentativa ${attempt}`)
    await execution
      .getByLabel('Início da intervenção (Recife)', { exact: true })
      .fill('2026-01-01T10:00')
    if (attempt === 1)
      await execution
        .getByLabel('Foto da correção', { exact: true })
        .setInputFiles({ name: 'correction-e6.png', mimeType: 'image/png', buffer: picture })
    else
      await execution
        .getByLabel('Justificativa de impossibilidade da foto', { exact: true })
        .fill('Câmera indisponível; conclusão do reparo conferida pelo gestor')
    if (attempt === 1)
      await technicianPage.route(`**/api/v1/nonconformities/${id}/submit`, async (route) => {
        const committed = await route.fetch()
        expect(committed.ok()).toBeTruthy()
        await route.abort('failed')
      })
    await execution.getByRole('button', { name: 'Submeter correção', exact: true }).click()
    if (attempt === 1) {
      await expect(execution.getByRole('alert')).toContainText('Verifique a conexão')
      await technicianPage.unroute(`**/api/v1/nonconformities/${id}/submit`)
      await execution.getByRole('button', { name: 'Consultar estado central', exact: true }).click()
      const result = await technicianPage.request.get(`${origem}/api/v1/nonconformities/${id}`, {
        headers: { 'X-Actor-Id': technician },
      })
      expect(result.ok()).toBeTruthy()
      const snapshot = await result.json()
      expect(snapshot.cycles).toHaveLength(1)
      expect(snapshot.cycles[0].evidence).toHaveLength(1)
    }

    await expect(
      execution.getByText('Outro gestor precisa verificar sua correção.', { exact: true }),
    ).toBeVisible()
    await expect(execution.getByRole('button', { name: 'Aprovar ciclo', exact: true })).toHaveCount(
      0,
    )
    await pagina.reload()
    if (attempt === 2) {
      await managerPanel
        .getByRole('button', { name: 'Consultar reinspeções compatíveis', exact: true })
        .click()
      await managerPanel
        .getByRole('combobox', { name: /^Reinspeção conforme/ })
        .selectOption(reinspection)
      await managerPanel.getByRole('button', { name: 'Vincular reinspeção', exact: true }).click()
      await expect(
        managerPanel.getByRole('link', { name: `Reinspeção ${reinspection}`, exact: true }),
      ).toBeVisible()
      const linked = await api(`nonconformities/${id}`)
      expect(linked.situacao).toBe('AWAITING_REVIEW')
      expect(linked.reinspections).toHaveLength(1)
      console.log('E6 reinspeção vinculada, sem encerramento implícito.')
    }
    await managerPanel
      .getByLabel('Observação da decisão', { exact: true })
      .fill(
        attempt === 1 ? 'Reprovado E6: vazamento persiste' : 'Aprovado E6: estanqueidade conferida',
      )
    await managerPanel
      .getByRole('button', {
        name: attempt === 1 ? 'Reprovar ciclo' : 'Aprovar ciclo',
        exact: true,
      })
      .click()
    await expect(
      managerPanel.getByText(new RegExp(attempt === 1 ? 'EM_TRATAMENTO' : 'RESOLVIDA')),
    ).toBeVisible()
  }
  await technicianPage.goto(`${origem}/inspecoes`)
  await expect(
    technicianPage
      .getByRole('region', { name: 'Correções atribuídas' })
      .getByText('Nenhuma correção pendente atribuída a você nesta frente.'),
  ).toBeVisible()
  await pagina.reload()
  const attempts = pagina.getByRole('region', { name: 'Tentativas de correção' })
  await expect(attempts.getByRole('heading', { name: 'Ciclo 1', exact: true })).toBeVisible()
  await expect(attempts.getByRole('heading', { name: 'Ciclo 2', exact: true })).toBeVisible()
  await expect(attempts.getByText('Correção E6 tentativa 1', { exact: true })).toBeVisible()
  await expect(attempts.getByText('Correção E6 tentativa 2', { exact: true })).toBeVisible()
  await attempts
    .getByRole('button', { name: 'Consultar foto correction-e6.png', exact: true })
    .click()
  const proof = attempts.getByRole('img', {
    name: 'Evidência da correção: correction-e6.png',
    exact: true,
  })
  await expect(proof).toBeVisible()
  await expect
    .poll(() => proof.evaluate((img) => img.complete && img.naturalWidth > 0))
    .toBeTruthy()
  const [download] = await Promise.all([
    pagina.waitForEvent('download'),
    attempts.getByRole('link', { name: 'Baixar foto correction-e6.png', exact: true }).click(),
  ])
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  expect(Buffer.concat(chunks).equals(picture)).toBeTruthy()
  await expect(
    attempts.getByText(/Câmera indisponível; conclusão do reparo conferida pelo gestor/),
  ).toBeVisible()
  release = pagina.getByRole('region', { name: 'Liberação de uso', exact: true })
  await expect(release.getByText('Bloqueado', { exact: true })).toBeVisible()
  const commands = []
  await pagina.route('**/api/v1/service-orders/revisions/*/release-decisions', async (route) => {
    commands.push(route.request().postDataJSON())
    const committed = await route.fetch()
    expect(committed.ok()).toBeTruthy()
    await route.abort('failed')
  })
  await release.getByRole('combobox', { name: /^Decisão de uso/ }).selectOption('release')
  await release
    .getByRole('textbox', { name: /^Motivo da decisão/ })
    .fill('Liberação E6 após decisão independente')
  await release.getByRole('button', { name: 'Registrar decisão', exact: true }).click()
  await expect(release.getByRole('alert')).toContainText('Verifique a conexão')
  await pagina.unroute('**/api/v1/service-orders/revisions/*/release-decisions')
  await pagina.reload()
  await expect(release.getByText('Liberado', { exact: true })).toBeVisible()
  const replay = pagina.waitForRequest(
    (request) => request.method() === 'POST' && request.url().endsWith('/release-decisions'),
  )
  await release.getByRole('button', { name: 'Reenviar decisão', exact: true }).click()
  expect((await replay).postDataJSON()).toEqual(commands[0])
  await expect(release.getByText('Decisão registrada no servidor.', { exact: true })).toBeVisible()
  const status = await api(`catalog/equipment/${equipmentId}/release`, manager)
  expect(status.state).toBe('RELEASED')
  expect(status.history.total).toBe(2)
  console.log('E6 liberação após aprovação: ACK recuperado com o mesmo UUID e histórico único.')
  expect((await api(`nonconformities/${id}`)).cycles).toHaveLength(2)
  for (const width of [390, 768, 1440]) {
    await pagina.setViewportSize({ width, height: 1000 })
    expect(
      await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy()
    await pagina.screenshot({
      path: fileURLToPath(new URL(`../../target/e2e/treatment-${width}.png`, import.meta.url)),
      fullPage: true,
    })
  }
  console.log(
    'E6: atribuição, duas tentativas, reinspeção vinculada, decisão independente, liberação separada e replay após recarga aprovados.',
  )
}
