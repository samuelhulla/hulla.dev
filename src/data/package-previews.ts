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
    headline: 'Which requests reach the handler?',
    description:
      'The booking route checks seat numbers before it looks up a reservation.',
    useCase: 'APIs shared by web apps, services, and desktop processes.',
    caption:
      'Send a string instead of a number. Then try the TypeScript editor to see what breaks when a field changes.',
    demo: 'api',
    language: 'ts',
    code: `import { defineContract, request, response, route } from '@hulla/api'
import { z } from 'zod'

export const contract = defineContract({
  routes: {
    reserve: route.post('/seats', {
      body: request.json(z.object({seat:z.number().int().min(1).max(12)})),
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
    headline: 'Build an RSVP dialog',
    description:
      'Edit the Button props and try the same controls in a working form.',
    useCase: 'Product teams sharing a design system across different apps.',
    caption:
      'Change the button size or variant. Open the RSVP form and try navigating with Tab and Escape.',
    demo: 'ui',
    language: 'ts',
    code: '',
  },
  gittar: {
    demo: 'gittar',
    purpose: 'Repository downloads',
    summary:
      'Download a repository or a single folder and reuse the cached files.',
    headline: 'How many downloads do two projects need?',
    description:
      'Each project gets its own files from the same cached starter.',
    useCase: 'Starter generators, template catalogs, and build scripts.',
    caption:
      'Copy the starter, edit its title and choose another folder. Watch the download count in this simulation.',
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
    headline: 'Handle errors during an import',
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
    headline: 'Override a ticket’s padding',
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
    purpose: 'Databases & live queries',
    summary:
      'Run live database queries on PostgreSQL, SQLite or Cloudflare D1.',
    headline: 'What changes after a mutation?',
    description:
      'The table keeps every order. The baker subscribes to the ones still waiting.',
    useCase:
      'Local tools, live dashboards, and field apps with offline access.',
    caption:
      'Pause the query, add an order and resume. Try rolling back the next insert. SQLite runs in this tab.',
    demo: 'db',
    language: 'ts',
    code: `import { defineSchema, defineTable, v } from '@hulla/db'
const schema = defineSchema({ orders: defineTable({ item: v.string(), baked: v.boolean() }) })
export const queue = schema.query(({ db }) => db.select('orders').where({ baked: false }))`,
  },
  cli: {
    demo: 'cli',
    purpose: 'Project tooling',
    summary:
      'Install UI source, run database commands and check project setup.',
    headline: 'What will the CLI install?',
    description:
      'Inspect the component files for your framework before installing.',
    useCase:
      'Installing @hulla/ui and repeating component workflows across projects.',
    caption:
      'Edit the command to preview the files from the registry. This example leaves your project untouched.',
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
if (count.detected && count.value === undefined) throw new Error('Empty count')
console.log(count.value ?? 6)`,
  },
}
