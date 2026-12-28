import { parseInvite, invitation } from '../src/lib/demos/invite'
import { emptyProject, execute, filesFor } from '../src/lib/demos/terminal'
import { compareErrors } from '../src/lib/demos/error-modes'
import { profileKeys } from '../src/lib/demos/query-keys'
import { componentImports } from '../src/lib/component-imports'
import { inspectProfile } from '../src/lib/demos/profile'
import { checkQuery } from '../src/lib/demos/query-editor'
import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { apiProject } from '../src/lib/demos/api-project'
import { evaluateStyle } from '../src/lib/demos/evaluate-style'
import { styleSource } from '../src/lib/demos/style-project'
import { kitchen } from '../src/lib/demos/orders'
import { boxOffice } from '../src/lib/demos/seats'
import {
  templateOptions,
  templateSource,
} from '../src/lib/demos/workflow-models'
import { createApiChecker } from '../src/lib/demos/api-checker'
import {
  deploymentConfig,
  previewArguments,
} from '../src/lib/demos/input-workflows'

describe('package benefit demonstrations', () => {
  test('the real compiler catches both broken consumers, then accepts the repair', () => {
    const root = new URL(
      '../node_modules/@typescript/old/lib/',
      import.meta.url
    )
    const libraries = Object.fromEntries(
      readdirSync(root)
        .filter((name) => /^lib.*\.d\.ts$/.test(name))
        .map((name) => [
          `/lib/${name}`,
          readFileSync(new URL(name, root), 'utf8'),
        ])
    )
    for (const dir of ['', 'v4/classic/', 'v4/core/', 'v4/locales/']) {
      const folder = new URL('../node_modules/zod/' + dir, import.meta.url)
      for (const name of readdirSync(folder).filter((file) =>
        file.endsWith('.d.ts')
      )) {
        libraries['/node_modules/zod/' + dir + name] = readFileSync(
          new URL(name, folder),
          'utf8'
        )
      }
    }
    const check = createApiChecker(libraries)
    const query = checkQuery(
      "db.select('orders').where({ baked: false }).orderBy('item').limit(1)",
      check
    )
    expect(query).toMatchObject({
      query: { where: { baked: false }, order: 'item', limit: 1 },
    })
    expect(
      checkQuery("db.select('orders').where({ baked: 'false' })", check)
        .diagnostics
    ).not.toHaveLength(0)
    expect(
      checkQuery("db.select('orders'); throw new Error()", check).diagnostics
    ).not.toHaveLength(0)
    expect(check(apiProject('name', 'name'))).toEqual([])
    const wrongBody = apiProject('name', 'name')
    wrongBody['/server.ts'] = wrongBody['/server.ts'].replaceAll(
      '// return response',
      'return response'
    )
    expect(check(wrongBody).map((error) => error.file)).toEqual([
      'server.ts',
      'server.ts',
    ])
    const custom = apiProject('name', 'name')
    custom['/contract.ts'] = custom['/contract.ts'].replace(
      'name: z.string()',
      'email: z.number()'
    )
    expect(check(custom).map((error) => error.file)).toEqual([
      'server.ts',
      'profile.ts',
    ])
    custom['/server.ts'] = custom['/server.ts'].replace(
      "name: 'Ada Lovelace'",
      'email: 42'
    )
    custom['/profile.ts'] = custom['/profile.ts'].replace(
      'result.body.name.toUpperCase()',
      'result.body.email.toFixed(2)'
    )
    expect(check(custom)).toEqual([])
    custom['/contract.ts'] = 'export const ='
    expect(check(custom).some((error) => error.file === 'contract.ts')).toBe(
      true
    )
    for (const field of ['displayName', 'handle'] as const) {
      const errors = check(apiProject(field, 'name'))
      expect(errors.map(({ file, code }) => ({ file, code }))).toEqual([
        { file: 'server.ts', code: 2353 },
        { file: 'profile.ts', code: 2339 },
      ])
      expect(errors.every(({ message }) => message.includes(field))).toBe(true)
      expect(check(apiProject(field, field))).toEqual([])
    }
    // Returning to an earlier contract must invalidate the service cache too.
    expect(check(apiProject('name', 'handle')).length).toBe(2)
    expect(check(apiProject('name', 'name'))).toEqual([])
  })

  test('editable style source executes both custom logic and the configured processor', () => {
    const basic = evaluateStyle(styleSource)
    expect(basic.preview.variant).toBe('px-6')
    expect(basic.preview.classes).toContain('px-4')
    expect(basic.preview.classes).not.toContain('px-6')
    const edited = evaluateStyle(
      styleSource.replace("override = 'px-4'", "override = 'px-8'")
    )
    expect(edited.preview.classes).toContain('px-8')
    const unmerged = evaluateStyle(
      styleSource.replace('style({ composer: mergeClasses })', 'style()')
    )
    expect(unmerged.preview.classes).toContain('px-6 px-4')
    const timing = evaluateStyle(styleSource, true)
    expect(timing.elapsed).toBeGreaterThanOrEqual(0)
    expect(timing.characters).toBeGreaterThan(10000)
    expect(() => evaluateStyle('export const =')).toThrow()
    expect(() => evaluateStyle('export const preview = {}')).toThrow()
  })

  test('the handler sees unchecked JSON, a normalized value or transformed fields according to its contract', async () => {
    const invalid = JSON.stringify({ name: 42 })
    expect((await inspectProfile('Type only', invalid)).received).toEqual(
      invalid
    )
    expect(await inspectProfile('Validate', invalid)).toMatchObject({
      status: 400,
      received: undefined,
    })
    const input = JSON.stringify({ name: '  Ada  ' })
    expect((await inspectProfile('Validate', input)).received).toEqual(
      '{"name":"Ada"}'
    )
    expect((await inspectProfile('Transform', input)).received).toEqual(
      '{"displayName":"Ada"}'
    )
  })
  test('a rejected request never reaches the booking handler', async () => {
    const send = boxOffice()
    expect(await send('{"seat":"7"}')).toMatchObject({ status: 400, calls: 0 })
    expect(await send('{"seat":7}')).toMatchObject({ status: 201, calls: 1 })
    expect(await send('{"seat":7}')).toMatchObject({ status: 409, calls: 2 })
  })
  test('a table edit changes the sorted subscription and a mutation returns the committed table', async () => {
    const db = await kitchen()
    const rows = await db.read()
    const next = Promise.withResolvers<string>()
    const ready = Promise.withResolvers<void>()
    const stop = db.filter.subscribe(
      { where: { baked: false }, order: 'item', direction: 'asc', limit: 1 },
      (result) => {
        if (result.data?.[0]?.item === 'Rye loaf') ready.resolve()
        if (result.data?.[0]?.item === 'Apple pie')
          next.resolve(result.data[0].id)
      }
    )
    try {
      await ready.promise
      const edited = await db.edit(rows[0]!.id, { item: 'Apple pie' })
      expect(edited[0]?.item).toBe('Apple pie')
      const after = await db.bake(await next.promise)
      expect(after[0]?.baked).toBe(true)
    } finally {
      stop()
      await db.close()
    }
  })
  test('a committed order leaves the queue without a second read racing the live query', async () => {
    const db = await kitchen()
    const rows = await db.read()
    const ready = Promise.withResolvers<void>()
    const changed = Promise.withResolvers<void>()
    const stop = db.queue.subscribe((result) => {
      if (!result.data) return
      if (result.data.length === 2) ready.resolve()
      if (result.data.length === 1 && result.data[0]?.id === rows[1]?.id)
        changed.resolve()
    })
    try {
      await ready.promise
      const saved = await db.bake(rows[0]!.id)
      expect(saved[0]!.baked).toBe(true)
      await changed.promise
      await expect(
        Promise.resolve(db.place({ item: 'Rye', number: 43, cancel: true }))
      ).rejects.toThrow('Cancel order')
      expect(await db.read()).toHaveLength(2)
    } finally {
      stop()
      await db.close()
    }
  })

  test('the invitation accepts composition and validates JSX before previewing it', () => {
    const source = invitation
      .replace('"elevated"', '"outline"')
      .replace(
        '<CardHeader>',
        '<CardContent>See you there</CardContent><CardHeader>'
      )
    const { root, parts } = parseInvite(source)
    expect(root.props.variant).toBe('outline')
    expect(parts[2]).toMatchObject({
      name: 'CardContent',
      body: ['See you there'],
    })
    expect(parts.find((p) => p.name === 'Button')?.props.onClick).toBe(true)
    for (const invalid of [
      invitation.replace('"primary"', '"huge"'),
      invitation.replace('{openForm}', '{alert(1)}'),
      invitation.replace('/prague-night.png', 'https://example.com/image.png'),
      invitation.replace('</CardTitle>', '</Badge>'),
      invitation + '; run()',
    ])
      expect(() => parseInvite(invalid)).toThrow()
  })

  test('the terminal previews commands against a private component tree', () => {
    const project = emptyProject()
    const manual = { 'hulla ui add': 'Usage: hulla ui add' }
    const run = (cmd: string) => execute(cmd, project, manual)
    expect(run('hulla ui add --help').output).toBe(manual['hulla ui add'])
    expect(run('hulla ui add').choices?.names).toContain('card')
    expect(run('hulla ui list card').choices?.names).toContain('card')
    const installed = run('hulla ui --framework astro add date-picker').project
    expect(installed).toEqual(
      run('hulla ui add date-picker --framework astro').project
    )
    expect(installed.installed).toEqual(
      expect.arrayContaining(['input', 'time-picker', 'button'])
    )
    expect(filesFor(installed)).toContain('src/components/input/input.astro')
    const failure = execute('hulla ui add missing', installed, manual)
    expect(failure.failed).toBe(true)
    expect(failure.project).toBe(installed)
    const removal = execute('hulla ui remove input', installed, manual)
    expect(removal.project.installed).not.toContain('input')
    expect(removal.output).toContain('time-picker')
    expect(run('hulla ui add --framework unknown button').failed).toBe(true)
    expect(
      filesFor(run('hulla ui add --framework solid button dialog').project)
    ).toContain('src/components/dialog/dialog.tsx')
    expect(project.installed).toEqual([])
  })

  test('only literal options for the simulated template are accepted', () => {
    expect(templateOptions(templateSource)).toMatchObject({
      subpath: 'web',
      update: 'never',
    })
    expect(() =>
      templateOptions(templateSource.replace('"web"', '"missing"'))
    ).toThrow()
    expect(() =>
      templateOptions(templateSource.replace('"web"', 'choosePath()'))
    ).toThrow()
    expect(
      templateOptions(templateSource.replace('"web"', '"api"')).subpath
    ).toBe('api')
  })

  test('syntax and domain failures stop later deployment work', () => {
    const syntax = deploymentConfig('{')
    expect(syntax.result.isErr()).toBe(true)
    expect(syntax.steps).toEqual(['Parse JSON'])
    for (const value of [
      'null',
      '{}',
      '{"replicas":0}',
      '{"replicas":2.5}',
      '{"replicas":"3"}',
      '{"replicas":11}',
    ]) {
      const domain = deploymentConfig(value)
      expect(domain.result.isErr()).toBe(true)
      expect(domain.steps).toEqual(['Parse JSON', 'Validate config'])
    }
    const valid = deploymentConfig('{"replicas":3}')
    expect(valid.result.isOk()).toBe(true)
    expect(
      valid.result.match(
        (value) => value,
        (error) => error.message
      )
    ).toBe('3 replicas ready for deployment')
    expect(valid.steps).toContain('Build deployment plan')
  })

  test('actual argument parsing distinguishes supplied, absent, and invalid ports', () => {
    expect(previewArguments('storefront --port 8080 --open')).toMatchObject({
      values: { project: 'storefront', port: 8080, open: true },
      metadata: { portDetected: true },
    })
    expect(previewArguments('storefront')).toMatchObject({
      values: { project: 'storefront', port: 3000, open: false },
      metadata: { portDetected: false, rawPort: undefined },
    })
    for (const args of [
      '',
      'storefront --port nope',
      'storefront --port=',
      'storefront --port 0',
      'storefront --port 65536',
      'storefront --unknown',
    ]) {
      expect(previewArguments(args).error).toBeTruthy()
      expect(previewArguments(args).values).toBeUndefined()
    }
  })
})

describe('side-by-side examples', () => {
  test('a declared failure resolves only on the default client', async () => {
    const labels = async (id: string, disconnected = false) =>
      (await compareErrors(id, disconnected)).map((r) => r.label)
    expect(await labels('docs')).toEqual(['Resolved · 200', 'Resolved · 200'])
    expect(await labels('missing')).toEqual([
      'Resolved · 404',
      'Rejected · declared error',
    ])
    expect(await labels('docs', true)).toEqual([
      'Rejected · transport',
      'Rejected · transport',
    ])
  })
  test('the two integrations generate distinct read keys under one prefix', () => {
    for (const library of ['swr', 'query'] as const) {
      const keys = profileKeys(library)
      expect(keys.route).toEqual(['api', 'users', 'byId'])
      expect(keys.first).toEqual([...keys.route, { params: { id: 'user-1' } }])
      expect(keys.second).toEqual([...keys.route, { params: { id: 'user-2' } }])
    }
  })
  test('the date picker counts shared dependencies once per target', () => {
    const web = componentImports('date-picker', 'astro').parts
    expect(web.filter((p) => p.name === 'button')).toEqual([
      { name: 'button', via: ['date-picker', 'time-picker'] },
    ])
    expect(web).toContainEqual({ name: 'input', via: ['time-picker'] })
    expect(
      componentImports('date-picker', 'react-native').parts.some(
        (p) => p.name === 'time-picker'
      )
    ).toBe(false)
    expect(componentImports('input', 'astro').parents).toContain('time-picker')
  })
})
