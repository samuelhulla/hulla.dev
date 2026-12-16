type Path = {
  title: string
  steps: string[]
  reason: string
  links: [string, string][]
}
export const paths: Record<string, Path[]> = {
  db: [
    {
      title: 'PostgreSQL',
      steps: ['Browser', 'Service', 'PostgreSQL'],
      reason:
        'Sharing a task list? Let a service publish changes to everyone watching. A server job can skip the first two steps and connect directly.',
      links: [
        ['Connect a server', '/docs/db/postgres'],
        ['Build a live list', '/guides/db/quick-start'],
      ],
    },
    {
      title: 'SQLite',
      steps: ['Device', 'Local file'],
      reason:
        'Keep a notebook available in airplane mode. If part of the notebook belongs to a team, choose which rows to sync separately.',
      links: [
        ['Save a draft', '/docs/db/sqlite'],
        ['Add offline edits', '/docs/db/replication'],
      ],
    },
    {
      title: 'D1',
      steps: ['Request', 'Worker', 'D1 binding'],
      reason:
        'A Worker gets a binding for the duration of a request. Use it to import a catalog in one batch, even when the caller might retry.',
      links: [['Import a catalog', '/docs/db/d1']],
    },
  ],
  api: [
    {
      title: 'One process',
      steps: ['Caller', 'Handler'],
      reason:
        'For a test or a server-rendered page, call a handler in memory. Start here to check the contract before opening a port.',
      links: [
        ['First route', '/guides/api/quick-start'],
        ['In-process calls', '/docs/api/transports/in-process'],
      ],
    },
    {
      title: 'HTTP',
      steps: ['Browser', 'HTTP', 'Server'],
      reason:
        'For a browser or another service, pick a server adapter and send requests with Fetch. Both sides import the same contract.',
      links: [
        ['Choose a server', '/docs/api/servers'],
        ['Call over HTTP', '/docs/api/transports/fetch'],
      ],
    },
    {
      title: 'Worker',
      steps: ['Page', 'MessagePort', 'Worker'],
      reason:
        'Move work off the main thread. A message port carries the call and its reply without an HTTP listener.',
      links: [
        ['Connect a worker', '/docs/api/transports/message-port'],
        ['Desktop apps', '/docs/api/transports/desktop-bridges'],
      ],
    },
  ],
  ui: [
    {
      title: 'Web',
      steps: ['Registry', 'Source files', 'Your page'],
      reason:
        'For Astro, React and Solid, copy the component and keep the shared stylesheet alongside it. Start with one action you can reach from the keyboard.',
      links: [
        ['Build a reading counter', '/guides/ui/quick-start'],
        ['Browse components', '/docs/ui/components'],
      ],
    },
    {
      title: 'React Native',
      steps: ['Provider', 'Native parts', 'Screen'],
      reason:
        'Set the theme once around the app. Compose screens with native text, touch targets and style objects.',
      links: [['Configure Native', '/docs/ui/native']],
    },
    {
      title: 'CLI',
      steps: ['Project config', 'Preview', 'Git diff'],
      reason:
        'Choose a destination for copied files in an existing project. Review the source and dependencies together before committing them.',
      links: [['Set up the CLI', '/guides/cli/quick-start']],
    },
  ],
}
