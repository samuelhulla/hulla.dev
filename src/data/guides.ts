import type { DocPackage } from './docs'

export type Guide = {
  id: string
  packageKind: DocPackage['kind']
  title: string
  description: string
  href: `/guides/${string}`
}

export const guides: readonly Guide[] = [
  {
    id: 'api/quick-start',
    packageKind: 'api',
    title: 'Build a task API',
    description:
      'A typed API lets a form and its server agree on what a valid submission looks like. This guide builds a task endpoint with @hulla/api and Zod.',
    href: '/guides/api/quick-start',
  },
  {
    id: 'args/quick-start',
    packageKind: 'args',
    title: 'Build a greeting command',
    description:
      'A command-line parser turns the words after a command into named values. This guide uses @hulla/args to build a greeting command.',
    href: '/guides/args/quick-start',
  },
  {
    id: 'args/recipes',
    packageKind: 'args',
    title: 'Build a notes CLI',
    description:
      'Subcommands let a command-line tool perform several related actions. This guide builds a notes app with separate commands to add and list notes.',
    href: '/guides/args/recipes',
  },
  {
    id: 'cli/quick-start',
    packageKind: 'cli',
    title: 'Install your first component',
    description:
      'Installing a component with the hulla CLI adds its source to your app. This guide sets up the registry in an Astro project and renders a Button.',
    href: '/guides/cli/quick-start',
  },
  {
    id: 'control/quick-start',
    packageKind: 'control',
    title: 'Handle a missing title',
    description:
      'A Result lets a function return a specific error that its caller can handle. This guide uses @hulla/control to look up a page title by ID.',
    href: '/guides/control/quick-start',
  },
  {
    id: 'control/config-checker',
    packageKind: 'control',
    title: 'Build a config checker',
    description:
      'A configuration file can contain invalid JSON or a value the app can’t use. This guide shows how to report those errors separately with @hulla/control.',
    href: '/guides/control/config-checker',
  },
  {
    id: 'db/quick-start',
    packageKind: 'db',
    title: 'Build a live task list',
    description:
      'A live query keeps a React component up to date when another user changes the database. This guide builds a shared task list with @hulla/db and PostgreSQL.',
    href: '/guides/db/quick-start',
  },
  {
    id: 'style/quick-start',
    packageKind: 'style',
    title: 'Style a button',
    description:
      'A styling variant gives a component a named choice, such as a button’s tone. This guide defines two button styles with @hulla/style and plain CSS.',
    href: '/guides/style/quick-start',
  },
  {
    id: 'ui/quick-start',
    packageKind: 'ui',
    title: 'Build a reading counter',
    description:
      'Astro can add interactivity to a page with a small browser script. This guide uses a Card and two Buttons from @hulla/ui to build a reading counter.',
    href: '/guides/ui/quick-start',
  },
  {
    id: 'gittar/quick-start',
    packageKind: 'gittar',
    title: 'Build a template downloader',
    description:
      'A project generator can reuse one downloaded template to create several independent projects. This guide builds a Bun script with @hulla/gittar.',
    href: '/guides/gittar/quick-start',
  },
  {
    id: 'db/shared-file',
    packageKind: 'db',
    title: 'Keep two SQLite windows in sync',
    description:
      'Two windows can share a SQLite file while each keeps its own database connection. A live query can update one window when the other saves a change.',
    href: '/guides/db/shared-file',
  },
  {
    id: 'api/reservations',
    packageKind: 'api',
    title: 'Handle a seat booked twice',
    description:
      'An API can tell a caller that a request was valid but a resource is no longer available. A booking system uses HTTP 409 for this kind of conflict.',
    href: '/guides/api/reservations',
  },
  {
    id: 'control/import-lines',
    packageKind: 'control',
    title: 'Keep the good rows in a broken import',
    description:
      'A batch import can keep valid records even if some lines fail. This guide uses a separate Result for each line of a JSON file.',
    href: '/guides/control/import-lines',
  },
  {
    id: 'args/labels',
    packageKind: 'args',
    title: 'Plan a label print run',
    description:
      'Command-line tools often accept a setting from several places. This guide shows how to give an explicit option priority over an environment variable or a default.',
    href: '/guides/args/labels',
  },
  {
    id: 'style/overrides',
    packageKind: 'style',
    title: 'Let a caller change one spacing rule',
    description:
      'Tailwind utilities can conflict when a caller adds a class that changes a component’s default spacing. This guide configures @hulla/style to resolve those conflicts.',
    href: '/guides/style/overrides',
  },
  {
    id: 'ui/reading-queue',
    packageKind: 'ui',
    title: 'Keep keyboard focus in a reading queue',
    description:
      'Removing a focused button from a page can leave keyboard users without a clear place to continue. This guide shows how to move focus after deleting a list item.',
    href: '/guides/ui/reading-queue',
  },
  {
    id: 'gittar/review',
    packageKind: 'gittar',
    title: 'Stage a template update for review',
    description:
      'Updating a project from a starter template can replace files you’ve edited. This guide shows how to review a specific revision before copying files into your project.',
    href: '/guides/gittar/review',
  },
  {
    id: 'cli/component-review',
    packageKind: 'cli',
    title: 'Review a component refresh in isolation',
    description:
      'Updating a component you’ve customized can overwrite local changes. This guide uses a separate install to review what would change before you update the app.',
    href: '/guides/cli/component-review',
  },
]

export const guideRedirects = Object.fromEntries(
  guides.map((guide) => [`/docs/${guide.id}`, guide.href])
)
export function findGuide(pathname: string) {
  return guides.find((guide) => guide.href === pathname.replace(/\/$/, ''))
}
export function adjacentGuides(pathname: string) {
  const current = findGuide(pathname)
  const pages = guides.filter(
    (guide) => guide.packageKind === current?.packageKind
  )
  const index = current ? pages.indexOf(current) : -1
  return {
    previous: index > 0 ? pages[index - 1] : undefined,
    next: index >= 0 ? pages[index + 1] : undefined,
  }
}

// Paths suggest a progression across packages. Package pagination stays local.
export const paths = [
  { title: 'APIs and data', kinds: ['api', 'db'] },
  { title: 'User interfaces', kinds: ['cli', 'ui', 'style'] },
  { title: 'Command-line tools', kinds: ['args', 'gittar'] },
  { title: 'Error handling', kinds: ['control'] },
].map(({ title, kinds }) => ({
  title,
  items: kinds.flatMap((kind) => guides.filter((g) => g.packageKind === kind)),
}))

export function guidePath(kind: DocPackage['kind']) {
  return {
    title: kind === 'cli' ? 'hulla CLI' : `@hulla/${kind}`,
    items: guides.filter((g) => g.packageKind === kind),
  }
}
