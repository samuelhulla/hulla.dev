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
    headline: 'Change a profile response',
    description:
      'The handler returns a profile and the client displays the name. TypeScript checks both against the same route.',
    useCase: 'APIs shared by web apps, services, and desktop processes.',
    caption:
      'See which code breaks when a field is renamed and which still works when that field becomes optional.',
    demo: 'api',
    language: 'ts',
    code: `import { defineContract, response, route } from '@hulla/api'

export const contract = defineContract({
  routes: {
    profile: route.get('/profile', {
      responses: { 200: response.json<{ name: string }>() },
    }),
  },
})`,
  },
  ui: {
    purpose: 'Interface components',
    summary:
      'Copy editable components into Astro, React, Solid or React Native.',
    headline: 'Compose an event card',
    description:
      'The card and its RSVP dialog use the Solid components you can install in your own project.',
    useCase: 'Product teams sharing a design system across different apps.',
    caption:
      'Edit the JSX to rearrange the card. Save an RSVP to see how the dialog updates the footer.',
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
    headline: 'Handle a broken config file',
    description:
      'A JSON syntax error can throw. A valid JSON document can still ask for too many replicas.',
    useCase:
      'Missing records, invalid input, and recoverable application errors.',
    caption:
      'Remove the value to trigger a syntax error, then try zero to test the deployment rule.',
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
    headline: 'Resolve conflicting styles',
    description:
      'Choose which padding wins when a component and its caller supply different classes.',
    useCase: 'Typed size, tone, and state props in any component framework.',
    caption:
      'Turn off class merging and watch the space on either side of the button label. The browser decides which padding wins.',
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
      'Rename an item in SQLite and watch its ticket change as you type. Bake an order to write back from the app.',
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
    headline: 'Explore the Hulla CLI',
    description:
      'Look up a component, then add it to a temporary project and inspect the files it brings in.',
    useCase:
      'Installing @hulla/ui and repeating component workflows across projects.',
    caption:
      'Try hulla ui add date-picker to see which components it imports. Change the target with --framework solid.',
    language: 'sh',
    code: `# Record your project settings
hulla init

# Configure your component source
hulla ui init
hulla ui add --framework astro date-picker`,
  },
  args: {
    demo: 'args',
    purpose: 'Argument parsing',
    summary: 'Parse command-line options and validate their values with Zod.',
    headline: 'Parse a preview command',
    description:
      'A port arrives as text. Validate the range and convert it to a number before starting a server.',
    useCase:
      'Developer tools that need validated input and control over their output.',
    caption:
      'Compare an omitted port with an invalid one. Only the omitted port gets the default.',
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
