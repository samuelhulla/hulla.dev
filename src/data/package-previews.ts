import type { DocPackage } from './docs'

type PackagePreview = {
  purpose: string
  summary: string
  headline: string
  description: string
  useCase: string
  caption: string
  code: string
  language: 'ts' | 'sh'
  demo?: DocPackage['kind']
}

export const packagePreviews: Record<DocPackage['kind'], PackagePreview> = {
  api: {
    purpose: 'HTTP contracts',
    summary: 'Define a route once and type-check both the server and client.',
    headline: 'Can two people book A7?',
    description:
      'A typed response lets a ticket office distinguish a booking from a conflict.',
    useCase: 'APIs shared by web apps, services, and desktop processes.',
    caption:
      'Reserve the same seat twice. Both replies come from a real in-process handler.',
    demo: 'api',
    language: 'ts',
    code: `import { defineContract, request, response, route } from '@hulla/api'

export const contract = defineContract({
  routes: {
    reserve: route.post('/seats', {
      body: request.json<{ seat: number }>(),
      responses: {
        201: response.json<{ ticket: string }>(),
        409: response.json<{ taken: number }>(),
      },
    }),
  },
})`,
  },
  ui: {
    purpose: 'Interface components',
    summary:
      'Copy editable components into Astro, React, Solid or React Native.',
    headline: 'Where does focus go next?',
    description:
      'Removing a book also removes its button. Keep the keyboard in the queue.',
    useCase: 'Product teams sharing a design system across different apps.',
    caption:
      'Finish the middle book with Enter. Follow the focus ring through the last book and back to the start.',
    demo: 'ui',
    language: 'ts',
    code: '',
  },
  gittar: {
    demo: 'gittar',
    purpose: 'Repository downloads',
    summary:
      'Download a repository or a single folder and reuse the cached files.',
    headline: 'Protect an edited starter',
    description:
      'Stage an upstream file before copying it into an existing project.',
    useCase: 'Starter generators, template catalogs, and build scripts.',
    caption:
      'Edit your copy and try a second import. This browser model uses the guide’s overwrite protection.',
    language: 'ts',
    code: `import gittar from '@hulla/gittar'

const snapshot = await gittar({
  url: 'hulladev/gittar',
  branch: 'v0.0.7',
  subpath: 'src',
  update: 'commit',
  outDir: './my-starter',
})`,
  },
  control: {
    demo: 'control',
    purpose: 'Typed results',
    summary: 'Handle expected errors as typed return values in TypeScript.',
    headline: 'Save a broken book import',
    description:
      'An import can keep valid titles while sending just the broken rows back for repair.',
    useCase:
      'Missing records, invalid input, and recoverable application errors.',
    caption:
      'Edit the three JSON lines. Each gets its own result, even if a neighbor fails.',
    language: 'ts',
    code: `import { tcf } from '@hulla/control'

const rows = ['{"title":"Orbit"}', '{', '{}']
for (const row of rows) {
  const parsed = tcf({
    try: (): unknown => JSON.parse(row),
    catch: () => new Error('Broken JSON'),
  })
  if (parsed.isErr()) console.error(parsed.error.message)
  else console.log('Check the title next', parsed.value)
}`,
  },
  style: {
    purpose: 'Class composition',
    summary: 'Give components typed variants for size, color and state.',
    headline: 'A tram pass for a narrow roll',
    description:
      'A variant sets padding. A caller can override the base size while preserving the breakpoint.',
    useCase: 'Typed size, tone, and state props in any component framework.',
    caption:
      'Change the pass and override its padding. Watch the printed ticket and the class list.',
    demo: 'style',
    language: 'ts',
    code: `import { style } from '@hulla/style'
import { twMerge } from 'tailwind-merge'

const { cn, vn } = style({ composer: twMerge })
const spacing = vn({ day: 'px-6 sm:px-8', weekend: 'px-4 sm:px-6' })
cn(spacing('day'), 'px-2') // 'sm:px-8 px-2'`,
  },
  db: {
    purpose: 'PostgreSQL & live queries',
    summary:
      'Run live database queries on PostgreSQL, SQLite or Cloudflare D1.',
    headline: 'The bakery has two windows',
    description:
      'A live query keeps the baker’s queue in step with orders from the till.',
    useCase:
      'Local tools, live dashboards, and field apps with offline access.',
    caption:
      'Pause updates and take another order. Resume to see the latest queue in this browser simulation.',
    demo: 'db',
    language: 'ts',
    code: `import { defineSchema, defineTable, v } from '@hulla/db'
const schema = defineSchema({ tickets: defineTable({ order: v.string() }) })
export const list = schema.query(({ db }) => db.select('tickets'))`,
  },
  cli: {
    demo: 'cli',
    purpose: 'Project tooling',
    summary:
      'Install UI source, run database commands and check project setup.',
    headline: 'What changed in Button?',
    description:
      'A fresh install gives you a baseline for reviewing changes in copied source.',
    useCase:
      'Installing @hulla/ui and repeating component workflows across projects.',
    caption:
      'Compare a local edit with a fresh install and switch frameworks. This model writes nothing to disk.',
    language: 'sh',
    code: `# Record your project settings
hulla init

# Configure your component source
hulla ui init
hulla ui add --framework astro button`,
  },
  args: {
    demo: 'args',
    purpose: 'Argument parsing',
    summary: 'Parse command-line options and validate their values with Zod.',
    headline: 'How many labels will print?',
    description:
      'A supplied count takes priority over printer settings. Invalid input stops the print job.',
    useCase:
      'Developer tools that need validated input and control over their output.',
    caption:
      'Clear the flag, then unset the printer default. Enter --count 0 to see why validation comes first.',
    language: 'ts',
    code: `import { parser, option } from '@hulla/args'
import { z } from 'zod'

const cli = parser({
  name: 'labels',
  arguments: [option({ name: 'count', schema: z.coerce.number().int().min(1).max(48) })],
})
const count = cli.parse(['--count', '2']).arguments.count
console.log(count.detected ? count.value : 6)`,
  },
}
