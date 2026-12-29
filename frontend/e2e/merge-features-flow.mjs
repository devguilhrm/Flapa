import { chromium, expect } from '@playwright/test'
import { build, preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

// A origem aqui é demonstrativa; operational-flow verifica o servidor real.
process.env.VITE_DATA_MODE = 'demo'
await build({ build: { outDir: '../target/merge-006/demo-dist', emptyOutDir: true } })
const server = await preview({ build: { outDir: '../target/merge-006/demo-dist' }, preview: { host: '127.0.0.1', port: 0, strictPort: true } })
const browser = await chromium.launch({ headless: true })
const output = new URL('../../target/merge-006/visual/', import.meta.url)
await mkdir(output, { recursive: true })
const report = []
try {
  const address = server.httpServer.address()
  const origin = `http://127.0.0.1:${address.port}`
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  await context.addInitScript(() => sessionStorage.setItem('flapa:usuario-demonstracao', 'admin@flapa.local'))
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['inspecoes', 'checklist', 'radar-metricas', 'equipamentos']) {
      await page.goto(`${origin}/${route}`)
      if (route === 'inspecoes') await expect(page.getByRole('heading', { name: 'Registros de inspeção' })).toBeVisible()
      if (route === 'checklist') await expect(page.getByRole('heading', { name: 'Checklist', exact: true })).toBeVisible()
      if (route === 'radar-metricas') await expect(page.getByRole('note').filter({ hasText: 'Dados demonstrativos' })).toBeVisible()
      if (route === 'equipamentos') await expect(page.getByRole('heading', { name: 'Equipamentos', exact: true })).toBeVisible()
      if (route === 'inspecoes' && width === 320) {
        const tabs = page.getByRole('tablist', { name: 'Seções de inspeções' }).getByRole('tab')
        for (const tab of await tabs.all()) { const box = await tab.boundingBox(); expect(box.width).toBeGreaterThanOrEqual(180); expect(box.height).toBeGreaterThanOrEqual(44) }
      }
      const geometry = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }))
      expect(geometry.document, `${route} a ${width}px`).toBeLessThanOrEqual(width + 1)
      await page.screenshot({ path: new URL(`${route}-${width}.png`, output).pathname, fullPage: true })
      report.push({ route, width, ...geometry })
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${origin}/inspecoes`)
  await page.getByRole('searchbox', { name: 'Buscar inspeção', exact: true }).fill('INS-024')
  await expect(page.getByText('INS-024', { exact: true })).toBeVisible()
  await expect(page.getByText('INS-021', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Limpar filtros', exact: true }).click()
  const record = page.getByRole('group', { name: 'Ações de INS-024', exact: true })
  const more = record.getByRole('button', { name: 'Mais detalhes', exact: true })
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(record.getByRole('button', { name: 'Menos detalhes' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(more).toBeFocused()
  await record.getByRole('button', { name: 'Mostrar ações' }).click()
  await record.getByRole('button', { name: 'Ocultar INS-024 nesta sessão' }).click()
  await expect(record).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Registros de inspeção' })).toBeVisible()
  await page.getByRole('button', { name: 'Mostrar registros ocultos' }).click()
  await expect(record).toBeVisible()
  const results = page.getByRole('group', { name: 'Resultados de inspeções' })
  await results.scrollIntoViewIfNeeded()
  let box = await results.boundingBox()
  await page.mouse.move(box.x + box.width * 0.75, box.y + 16)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.75 - 120, box.y + 16, { steps: 10 })
  await page.mouse.up()
  await expect(page.getByRole('button', { name: 'Em andamento', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('tab', { name: 'Inspeções', exact: true })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('tab', { name: /Não conformidades/ }).click()
  await expect(page).toHaveURL(/aba=nao-conformidades/)
  await page.getByRole('tab', { name: /Últimas ocorrências/ }).click()
  await expect(page.getByRole('searchbox', { name: 'Buscar ocorrências' })).toBeVisible()
  await page.goto(`${origin}/checklist`)
  const answers = page.getByRole('region', { name: 'Preenchimento', exact: true })
  const item = answers.getByRole('heading', { level: 3 }).first()
  const before = await item.textContent()
  const title = answers.getByRole('heading', { level: 2 }).first()
  await title.scrollIntoViewIfNeeded()
  box = await title.boundingBox()
  await page.mouse.move(box.x + Math.min(box.width - 4, 180), box.y + 10)
  await page.mouse.down()
  await page.mouse.move(box.x + Math.min(box.width - 4, 180) - 120, box.y + 10, { steps: 10 })
  await page.mouse.up()
  await expect(item).not.toHaveText(before)
  await page.goto(`${origin}/radar-metricas`)
  const equipment = page.getByRole('combobox', { name: 'Equipamento', exact: true }).first()
  await equipment.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('searchbox').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(equipment).toBeFocused()
  await page.evaluate(() => localStorage.setItem('flapa-tema-escuro', 'true'))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Confiabilidade R(t)', exact: true })).toBeVisible()
  const helpContrast = await page.getByRole('button', { name: 'Sobre o Pareto', exact: true }).evaluate((button) => {
    const luminance = (color) => {
      const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }
    const style = getComputedStyle(button)
    const text = luminance(style.color)
    const background = luminance(style.backgroundColor)
    return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
  })
  expect(helpContrast, 'Ajuda do Radar no tema escuro').toBeGreaterThanOrEqual(4.5)
  await page.screenshot({ path: new URL('radar-dark-1280.png', output).pathname, fullPage: true })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(`${origin}/checklist`)
  await page.getByRole('button', { name: 'Próximo grupo', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Iluminação', exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: /Resposta para/ }).first()).toBeVisible()
  expect(errors).toEqual([])
  report.push({ helpContrast, interactions: 'filtros, detalhes/teclado/Escape, ocultação/recarga/restauração, gestos reais, abas/URL, seletor pesquisável e tema escuro', errors })
  await writeFile(new URL('report.json', output), JSON.stringify(report, null, 2))
  console.log('006: 24 verificações responsivas e interações de teclado/filtros/gestos/navegação aprovadas.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
