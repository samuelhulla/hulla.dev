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
    headline: 'What breaks if you rename a field?',
    description:
      'Share request and response types between a handler and its callers. A change to the contract shows up in your editor before you start the server.',
    useCase: 'APIs shared by web apps, services, and desktop processes.',
    caption:
      'Use Break the contract to rename name to displayName. Open either TypeScript error to find the code still reading the old field.',
    demo: 'api',
    language: 'ts',
    code: `import { defineContract, route, response } from '@hulla/api'

export const contract = defineContract({
  routes: {
    profile: route.get('/profile', {
      responses: { 200: response.json<{ displayName: string }>() },
    }),
  },
})`,
  },
  ui: {
    purpose: 'Interface components',
    summary:
      'Copy editable components into Astro, React, Solid or React Native.',
    headline: 'Build a checklist with Solid components',
    description:
      'Install the component source, adjust its styles and keep the keyboard behavior. This checklist uses the same Button and Input files as the rest of the site.',
    useCase: 'Product teams sharing a design system across different apps.',
    caption:
      'Add a task with Enter, then check it off. Each Checkbox updates the same Progress bar.',
    demo: 'ui',
    language: 'ts',
    code: '',
  },
  gittar: {
    demo: 'gittar',
    purpose: 'Repository downloads',
    summary:
      'Download a repository or a single folder and reuse the cached files.',
    headline: 'Make two projects from one template',
    description:
      'Download one revision with Bun, cache the snapshot and give each project its own editable copy. Choose how often to check for changes.',
    useCase: 'Starter generators, template catalogs, and build scripts.',
    caption:
      'Edit the first copy and choose another destination. The local simulation keeps the cached starter separate from both projects.',
    language: 'ts',
    code: `import gittar from '@hulla/gittar'

const snapshot = await gittar({
  url: 'hulladev/gittar',
  branch: 'master',
  subpath: 'src',
  update: 'commit',
  outDir: './my-starter',
})`,
  },
  control: {
    demo: 'control',
    purpose: 'Typed results',
    summary: 'Handle expected errors as typed return values in TypeScript.',
    headline: 'Find the first error in a config file',
    description:
      'Return success or failure as a value. Callers can narrow the result and change one branch while preserving the other.',
    useCase:
      'Missing records, invalid input, and recoverable application errors.',
    caption:
      'Break the JSON, then try zero replicas. Notice which checks run before the command stops.',
    language: 'ts',
    code: `import { tcf, err, ok } from '@hulla/control'

const parsed = tcf({
  try: () => JSON.parse(source) as unknown,
  catch: () => new Error('Invalid JSON'),
})
if (parsed.isErr()) return parsed
// Validate the shape before building the deployment plan.
// Return err(problem) for domain failures, ok(plan) on success.`,
  },
  style: {
    purpose: 'Class composition',
    summary: 'Give components typed variants for size, color and state.',
    headline: 'Which class wins?',
    description:
      'Name a set of classes with vn() and combine the result with a caller’s overrides using cn(). A shared composer decides how conflicting utilities merge.',
    useCase: 'Typed size, tone, and state props in any component framework.',
    caption:
      'Change the padding in the compact recipe. Compare the three previews with the final class lists produced by the composer.',
    demo: 'style',
    language: 'ts',
    code: `import { style } from '@hulla/style'
import { cn as mergeClasses } from 'cn'

export const { cn, vn } = style({ composer: mergeClasses })
const $space = vn({ roomy: ['px-2', 'px-4'] })

$space('roomy') // 'px-4'
cn($space('roomy'), 'px-6') // 'px-6'
type Space = typeof $space.infer // 'roomy'`,
  },
  db: {
    purpose: 'PostgreSQL & live queries',
    summary:
      'Run live database queries on PostgreSQL, SQLite or Cloudflare D1.',
    headline: 'Watch a sale change the inventory',
    description:
      'A shared app can run queries on a PostgreSQL service. A device can also keep local data and authorized replicas in SQLite.',
    useCase:
      'Local tools, live dashboards, and field apps with offline access.',
    caption:
      'Set the stock to 10, then buy one item. This browser simulation shows how a committed write updates a subscribed view.',
    demo: 'db',
    language: 'ts',
    code: `import { query } from './_generated/functions'

export const list = query((ctx) =>
  ctx.db
    .select('tasks')
    .limit(100)
)`,
  },
  cli: {
    demo: 'cli',
    purpose: 'Project tooling',
    summary:
      'Install UI source, run database commands and check project setup.',
    headline: 'Preview a component install',
    description:
      'The hulla CLI saves paths and registry choices in your project. Later installs use those settings to copy new source files.',
    useCase:
      'Installing @hulla/ui and repeating component workflows across projects.',
    caption:
      'Switch from Astro to React and compare the file paths. This preview writes nothing to disk.',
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
    headline: 'What happens if you omit the port?',
    description:
      'Describe positional arguments, flags and subcommands. Your code can inspect the original input and decide when to apply defaults.',
    useCase:
      'Developer tools that need validated input and control over their output.',
    caption:
      'Compare an omitted port with an invalid one. The parser runs in this page, so no server starts.',
    language: 'ts',
    code: `import { parser, option } from '@hulla/args'
import { z } from 'zod'

const cli = parser({
  name: 'preview',
  arguments: [
    option({ name: 'port', schema: z.coerce.number().int().min(1).max(65535) }),
  ],
})
const port = cli.parse(['--port', '8080']).arguments.port
port.value // number: 8080
port.detected // true`,
  },
}
