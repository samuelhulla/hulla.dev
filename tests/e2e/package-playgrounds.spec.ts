import { expect, test } from '@playwright/test'
import { apiProject } from '../../src/lib/demos/api-project'
import { styleSource } from '../../src/lib/demos/style-project'

test('arbitrary API edits are type-checked across all project files', async ({
  page,
}) => {
  await page.goto('/docs/api')
  const app = page.locator('main [data-demo="api"]')
  await app.scrollIntoViewIfNeeded()
  const project = apiProject('name', 'name')
  for (const name of Object.keys(project) as (keyof typeof project)[]) {
    project[name] = project[name].split('\n\n').slice(1).join('\n\n')
  }
  await expect(app.getByRole('textbox')).toHaveCount(3)
  project['/contract.ts'] = project['/contract.ts'].replace(
    'name: string',
    'email: number'
  )
  await app
    .getByRole('textbox', { name: 'Edit contract.ts', exact: true })
    .fill(project['/contract.ts'])
  await expect(
    app.getByRole('status').filter({ hasText: '2 type errors' })
  ).toBeVisible({
    timeout: 15000,
  })
  await expect(app.getByText(/Property 'name' does not exist/)).toBeVisible()
  await app
    .getByRole('textbox', { name: 'Edit server.ts', exact: true })
    .fill(project['/server.ts'].replace("name: 'Ada Lovelace'", 'email: 42'))
  await app
    .getByRole('textbox', { name: 'Edit profile.ts', exact: true })
    .fill(
      project['/profile.ts'].replace(
        'result.body.name.toUpperCase()',
        'result.body.email.toFixed(2)'
      )
    )
  await expect(
    app.getByRole('status').filter({ hasText: 'No type errors' })
  ).toBeVisible()
})

test('style source runs custom edits, preserves the last good preview, and recovers', async ({
  page,
}) => {
  await page.goto('/docs/style')
  const app = page.locator('main [data-demo="style"]')
  await app.scrollIntoViewIfNeeded()
  const editor = app.getByRole('textbox', {
    name: 'Edit style code',
    exact: true,
  })
  await editor.fill(
    styleSource
      .replace('text-primary-text', 'text-danger')
      .replaceAll("compose('px-6')", "compose('px-8')")
  )
  await expect(app.getByLabel('Composition output')).toContainText(
    'text-danger px-8'
  )
  const notice = app.getByText('Your deployment is ready.', { exact: true })
  await expect(notice).toHaveClass(/text-danger/)
  await editor.fill('export const =')
  await expect(
    app.getByText(/The preview keeps the last working result/)
  ).toBeVisible()
  await expect(notice).toHaveClass(/text-danger/)
  await app.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(app.getByText('Up to date', { exact: true })).toBeVisible()
  await expect(notice).toHaveClass(/text-primary-text/)
  await app.getByRole('button', { name: 'Measure 10,000 compositions' }).click()
  await expect(app.getByText(/ms in this browser/)).toBeVisible()
})

test('a runaway style edit is stopped without freezing the interface', async ({
  page,
}) => {
  await page.goto('/docs/style')
  const app = page.locator('main [data-demo="style"]')
  await app.scrollIntoViewIfNeeded()
  await app
    .getByRole('textbox', { name: 'Edit style code', exact: true })
    .fill('while (true) {}')
  await expect(app.getByText(/Execution stopped after 3 seconds/)).toBeVisible({
    timeout: 10000,
  })
  await app.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(app.getByText('Up to date', { exact: true })).toBeVisible()
})

test('the mobile editor stays readable and keyboard focus can leave it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/docs/api')
  await page.locator('main [data-demo="api"]').scrollIntoViewIfNeeded()
  const editor = page
    .locator('main')
    .getByRole('textbox', { name: 'Edit contract.ts', exact: true })
  await expect(editor).toHaveCSS('font-size', '13px')
  await editor.click()
  await page.keyboard.press('Tab')
  await expect(editor).not.toBeFocused()
  const width = await page.locator('main [data-demo="api"]').boundingBox()
  expect(width!.width).toBeLessThanOrEqual(390)
})

test('editable and static code share their theme and typography', async ({
  page,
}) => {
  await page.goto('/docs/api')
  const app = page.locator('main [data-demo="api"]')
  await app.scrollIntoViewIfNeeded()
  await expect(app.locator('.cm-editor').first()).toBeVisible()
  for (const theme of ['light', 'dark']) {
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value
    }, theme)
    const staticCode = page
      .locator('main .docs-example [data-slot="code-block-content"]')
      .first()
    const editableCode = app.locator('.cm-editor').first()
    for (const property of ['background-color', 'color', 'font-size']) {
      const expected = await staticCode.evaluate(
        (element, name) => getComputedStyle(element).getPropertyValue(name),
        property
      )
      await expect(editableCode).toHaveCSS(property, expected)
    }
    const staticHeader = page
      .locator('main .docs-example [data-slot="code-block-header"]')
      .first()
    const background = await staticHeader.evaluate(
      (element) => getComputedStyle(element).backgroundColor
    )
    await expect(
      app.locator('[data-slot="code-block-header"]').first()
    ).toHaveCSS('background-color', background)
  }
})
