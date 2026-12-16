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
