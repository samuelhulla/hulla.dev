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
        'For shared records, connect from the server. Add the query service if browsers need live results. You can also sync selected rows to a device for offline use.',
      links: [
        ['Connect a server', '/docs/db/postgres'],
        ['Build a live list', '/guides/db/quick-start'],
      ],
    },
    {
      title: 'SQLite',
      steps: ['Device', 'Local file'],
      reason:
        'Choose SQLite when a single installation can keep its own data. A persistent file survives restarts. Two devices with separate files won’t see each other’s writes.',
      links: [
        ['Save a draft', '/docs/db/sqlite'],
        ['Add offline edits', '/docs/db/replication'],
      ],
    },
    {
      title: 'D1',
      steps: ['Request', 'Worker', 'D1 binding'],
      reason:
        'Choose D1 when a Cloudflare Worker is your backend and you want Cloudflare to manage storage. The Worker needs a database binding.',
      links: [['Connect a Worker', '/docs/db/d1']],
    },
  ],
  api: [
    {
      title: 'One process',
      steps: ['Caller', 'Handler'],
      reason:
        'If the caller can import the server implementation, it can call the handler directly. This works in tests and server-rendered pages. Use HTTP to test the actual request headers and routing.',
      links: [
        ['First route', '/guides/api/quick-start'],
        ['In-process calls', '/docs/api/transports/in-process'],
      ],
    },
    {
      title: 'HTTP',
      steps: ['Browser', 'HTTP', 'Server'],
      reason:
        'Use HTTP across a network, including calls from a browser to your backend. Choose an adapter that matches the server framework and use Fetch on the client.',
      links: [
        ['Choose a server', '/docs/api/servers'],
        ['Call over HTTP', '/docs/api/transports/fetch'],
      ],
    },
    {
      title: 'Worker',
      steps: ['Page', 'MessagePort', 'Worker'],
      reason:
        'For a web worker, send calls over a message port. This keeps expensive work off the main thread without opening an HTTP listener.',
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
        'Choose the framework that renders the component. An Astro page can use Astro components directly or mount a React or Solid component in an island. Keep the shared stylesheet in the page layout.',
      links: [
        ['Build a reading counter', '/guides/ui/quick-start'],
        ['Browse components', '/docs/ui/components'],
      ],
    },
    {
      title: 'React Native',
      steps: ['Provider', 'Native parts', 'Screen'],
      reason:
        'Use the native files for an iOS or Android screen. The provider supplies the theme, and the components use native views and style objects. Check the component page for native support.',
      links: [['Configure Native', '/docs/ui/native']],
    },
  ],
}
