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
      'Write a POST route, validate its input with Zod and call it from TypeScript.',
    href: '/guides/api/quick-start',
  },
  {
    id: 'args/quick-start',
    packageKind: 'args',
    title: 'Build a greeting command',
    description:
      'Read a name and a greeting from the terminal, then choose a default for each.',
    href: '/guides/args/quick-start',
  },
  {
    id: 'args/recipes',
    packageKind: 'args',
    title: 'Build a notes CLI',
    description:
      'Add and list notes in a JSON file. Reject bad input before it reaches disk.',
    href: '/guides/args/recipes',
  },
  {
    id: 'cli/quick-start',
    packageKind: 'cli',
    title: 'Install your first component',
    description:
      'Pin a UI registry and import your first Button into an Astro page.',
    href: '/guides/cli/quick-start',
  },
  {
    id: 'control/quick-start',
    packageKind: 'control',
    title: 'Handle a missing title',
    description:
      'Let the caller decide what to print when a page ID is missing.',
    href: '/guides/control/quick-start',
  },
  {
    id: 'control/config-checker',
    packageKind: 'control',
    title: 'Build a config checker',
    description:
      'Turn JSON into a server URL or explain which setting needs fixing.',
    href: '/guides/control/config-checker',
  },
  {
    id: 'db/quick-start',
    packageKind: 'db',
    title: 'Build a live task list',
    description:
      'Save a task to PostgreSQL and watch a second React tab update.',
    href: '/guides/db/quick-start',
  },
  {
    id: 'style/quick-start',
    packageKind: 'style',
    title: 'Style a button',
    description:
      'Switch between two button styles with typed class names and plain CSS.',
    href: '/guides/style/quick-start',
  },
  {
    id: 'ui/quick-start',
    packageKind: 'ui',
    title: 'Build a reading counter',
    description:
      'Wire up an Astro Card and two Buttons to track pages as you read.',
    href: '/guides/ui/quick-start',
  },
  {
    id: 'gittar/quick-start',
    packageKind: 'gittar',
    title: 'Build a template downloader',
    description:
      'Make two editable projects from a single cached repository snapshot.',
    href: '/guides/gittar/quick-start',
  },
  {
    id: 'db/shared-file',
    packageKind: 'db',
    title: 'Keep two SQLite windows in sync',
    description:
      'Watch a second connection commit a change and prove that the first window saw it.',
    href: '/guides/db/shared-file',
  },
  {
    id: 'api/reservations',
    packageKind: 'api',
    title: 'Handle a seat booked twice',
    description:
      'Return a useful conflict to the second caller and verify the same behavior over HTTP.',
    href: '/guides/api/reservations',
  },
  {
    id: 'control/import-lines',
    packageKind: 'control',
    title: 'Keep the good rows in a broken import',
    description:
      'Read a batch line by line and send the editor a repair list with the original line numbers.',
    href: '/guides/control/import-lines',
  },
  {
    id: 'args/labels',
    packageKind: 'args',
    title: 'Plan a label print run',
    description:
      'Combine flags, an environment variable and a default without hiding a bad quantity.',
    href: '/guides/args/labels',
  },
  {
    id: 'style/overrides',
    packageKind: 'style',
    title: 'Let a caller change one spacing rule',
    description:
      'Resolve conflicting padding while preserving responsive rules, state and variant types.',
    href: '/guides/style/overrides',
  },
  {
    id: 'ui/reading-queue',
    packageKind: 'ui',
    title: 'Keep keyboard focus in a reading queue',
    description:
      'Remove the current book, announce what changed and give focus a useful place to land.',
    href: '/guides/ui/reading-queue',
  },
  {
    id: 'gittar/review',
    packageKind: 'gittar',
    title: 'Stage a template update for review',
    description:
      'Compare a pinned snapshot with a local file and protect edits when importing it.',
    href: '/guides/gittar/review',
  },
  {
    id: 'cli/component-review',
    packageKind: 'cli',
    title: 'Review a component refresh in isolation',
    description:
      'Separate a clean registry install from local edits and catch changes outside the component folder.',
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
  return paths.find((path) => path.items.some((g) => g.packageKind === kind))!
}
