import { reference, referenceTitle } from '../lib/reference'
import { componentGroups } from './component-groups'
import { packagePreviews } from './package-previews'

export type DocEntry = {
  title: string
  href: `/docs/${string}`
  description: string
  chooseWhen?: string
  tip?: string
}

export type DocGroup = {
  area?: 'guides' | 'reference'
  title: string
  href: `/docs/${string}`
  description: string
  alternatives?: boolean
  chooserColumnTitle?: string
  chooserTitle?: string
  entries: readonly DocEntry[]
}

export type DocPackage = {
  kind: 'api' | 'ui' | 'cli' | 'control' | 'style' | 'db' | 'args' | 'gittar'
  title: `@hulla/${string}` | 'hulla CLI'
  href: `/docs/${string}`
  description: string
  groups: readonly DocGroup[]
}

export { versions } from './versions'

function referenceGroup(
  kind: DocPackage['kind'],
  href: DocGroup['href']
): DocGroup {
  const { pages } = reference(kind)
  const title = referenceTitle(kind)
  const description =
    kind === 'cli'
      ? 'Look up command syntax, arguments and flags in the help text from the released hulla executable.'
      : 'Generated from the TypeScript declarations and JSDoc published with @hulla/' +
        kind +
        '.'
  return {
    area: 'reference',
    title,
    description,
    href,
    entries: [
      { title, href: `/docs/${kind}/exports`, description },
      ...pages.map(({ title, href, description }) => ({
        title,
        href,
        description,
      })),
    ],
  }
}

const packageDefinitions: readonly Omit<DocPackage, 'description'>[] = [
  {
    kind: 'api',
    title: '@hulla/api',
    href: '/docs/api',
    groups: [
      {
        title: 'Getting started',
        href: '/docs/api/start-here',
        description:
          'A contract is the description of an API that the server and client share. Start with a working request to see where TypeScript and runtime validation each help.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/api',
            description:
              '@hulla/api lets you define an HTTP route once and use it to type-check both the server that handles requests and the client that calls it.',
          },
          {
            title: 'Installation',
            href: '/docs/api/installation',
            description:
              'The @hulla/api package includes the contract, client and server APIs, plus support for HTTP through Fetch.',
          },
          {
            title: 'How a request works',
            href: '/docs/api/mental-model',
            description:
              'A route’s contract determines what the client can send and what the handler receives. A schema can make those two values different.',
          },
        ],
      },
      {
        title: 'Build an endpoint',
        href: '/docs/api/core',
        description:
          'An endpoint connects a URL to a handler. The contract describes what the handler accepts and what the client can expect in response.',
        entries: [
          {
            title: 'API contracts',
            href: '/docs/api/core/contracts',
            description:
              'A contract is a TypeScript object that describes the requests and responses your API supports.',
          },
          {
            title: 'Implementing the server',
            href: '/docs/api/core/servers',
            description:
              'A server implementation pairs each route in a contract with a handler, the function that runs when a request matches that route.',
          },
          {
            title: 'Calling the API',
            href: '/docs/api/core/clients',
            description:
              'A client turns the routes in your @hulla/api contract into TypeScript functions that your application can call.',
          },
          {
            title: 'Error handling',
            href: '/docs/api/core/errors',
            description:
              'Declare errors your callers can handle by status, and catch failures that prevent the client from reading a response.',
          },
          {
            title: 'Sharing a contract',
            href: '/docs/api/reference/exports',
            description:
              'A frontend can use the same contract as the server without importing the code that handles requests.',
          },
        ],
      },
      {
        title: 'Validation and codecs',
        description:
          'HTTP carries text and bytes. A schema checks incoming values, and a codec can convert them to application types such as Date on both sides of the connection.',
        href: '/docs/api/validation',
        entries: [
          {
            title: 'Where request fields go',
            href: '/docs/api/core/request-transport',
            description:
              'Declare what a route accepts so the server can reject invalid requests before your handler runs.',
          },
          {
            title: 'Schemas and codecs',
            href: '/docs/api/core/value-round-trips',
            description:
              'Validate request and response data at runtime and choose how values like dates travel over HTTP.',
          },
        ],
      },
      {
        title: 'Server structure',
        description:
          'Middleware handles work shared by several routes. Request context gives their handlers access to values such as the current session.',
        href: '/docs/api/application',
        entries: [
          {
            title: 'Server context and middleware',
            href: '/docs/api/core/server-context',
            description:
              'Server context holds values that handlers need for the current request. Middleware runs code before or after a handler.',
          },
          {
            title: 'Organizing server code',
            href: '/docs/api/core/server-composition',
            description:
              'You can split a server implementation across files while keeping a single contract and a single URL for each route.',
          },
        ],
      },
      {
        title: 'Client connections',
        href: '/docs/api/transports',
        description:
          'A transport carries calls from your client to the server. Choose one based on where the two run and how they can communicate.',
        chooserColumnTitle: 'Connection',
        chooserTitle: 'Choose how the client connects',
        entries: [
          {
            title: 'HTTP calls with Fetch',
            href: '/docs/api/transports/fetch',
            description:
              'The Fetch transport lets a typed client call your API over HTTP. The Fetch adapter lets a server handle those calls as Web Requests.',
            chooseWhen:
              'A browser needs to call your API, or the service runs on a different machine.',
            tip: 'Start with the server’s base URL. A relative path works in a browser on the same origin.',
          },
          {
            title: 'Same-process calls',
            href: '/docs/api/transports/in-process',
            description:
              'The in-process transport calls your API implementation directly when the client and server run in the same JavaScript process.',
            chooseWhen:
              'A loader or test runs in the same process as the handler.',
            tip: 'Import the implementation only in server code. This call skips HTTP middleware.',
          },
          {
            title: 'Workers and IPC',
            href: '/docs/api/transports/message-port',
            description:
              'The MessagePort transport lets two JavaScript contexts exchange API requests and responses through a pair of connected ports.',
            chooseWhen:
              'Your API runs in a worker that can receive a MessagePort.',
            tip: 'Give each side one end of the channel and close both ports when the worker stops.',
          },
          {
            title: 'WebSocket connections',
            href: '/docs/api/transports/websocket',
            description:
              'The WebSocket transport carries API calls and streamed responses over a connection your app has already opened.',
            chooseWhen:
              'You already have a dedicated socket for requests and streams.',
            tip: 'After reconnecting, start a new session. Check before retrying a write that may have succeeded.',
          },
          {
            title: 'Desktop IPC bridges',
            href: '/docs/api/transports/desktop-bridges',
            description:
              'Desktop apps use inter-process communication (IPC) to call code outside the web view. An IPC bridge carries those calls between the UI and the host.',
            chooseWhen:
              'An Electron, Tauri or Dioxus window needs to call native code.',
            tip: 'Choose the adapter for your desktop runtime and expose only the routes the window needs.',
          },
        ],
        alternatives: true,
      },
      {
        title: 'Results and caching',
        href: '/docs/api/integrations',
        description:
          'Client integrations can turn failed calls into Result values or share cached responses across views. You can use either independently.',
        entries: [
          {
            title: 'Result-based calls',
            href: '/docs/api/integrations/control',
            description:
              'The @hulla/api-control integration lets you handle a failed call as a Result value in your application.',
          },
          {
            title: 'Choosing a query cache',
            href: '/docs/api/integrations/query-libraries',
            description:
              'A query cache lets several components share the result of an API call. It can also refresh that result after a write.',
          },
          {
            title: 'TanStack Query',
            href: '/docs/api/integrations/tanstack-query',
            description:
              'The TanStack Query integration derives query keys and functions from a typed @hulla/api client.',
          },
          {
            title: 'SWR',
            href: '/docs/api/integrations/swr',
            description:
              'The SWR integration creates cache keys and fetchers for the routes on an @hulla/api client.',
          },
        ],
        alternatives: true,
      },
      {
        title: 'HTTP servers',
        href: '/docs/api/servers',
        description:
          'A server adapter registers your API with a router. Pick the integration for the server that already receives your HTTP requests.',
        entries: [
          {
            title: 'Node.js HTTP',
            href: '/docs/api/servers/node-http',
            description:
              'The Node.js HTTP adapter turns your API implementation into a request listener for node:http.',
          },
          {
            title: 'Express',
            href: '/docs/api/servers/express',
            description:
              'The Express adapter adds routes from an @hulla/api contract to an Express app or Router.',
          },
          {
            title: 'Fastify',
            href: '/docs/api/servers/fastify',
            description:
              'The Fastify adapter registers your @hulla/api handlers as Fastify routes.',
          },
          {
            title: 'Hono',
            href: '/docs/api/servers/hono',
            description:
              'The Hono adapter registers @hulla/api routes in a Hono application so they can use the app’s middleware.',
          },
          {
            title: 'H3',
            href: '/docs/api/servers/h3',
            description:
              'The H3 adapter makes your API implementation available to an H3 app through its event handler.',
          },
          {
            title: 'Elysia',
            href: '/docs/api/servers/elysia',
            description:
              'The Elysia adapter registers the routes in your @hulla/api contract on an Elysia app.',
          },
          {
            title: 'Koa',
            href: '/docs/api/servers/koa',
            description:
              'The Koa adapter turns an @hulla/api implementation into middleware you can pass to app.use().',
          },
          {
            title: 'NestJS',
            href: '/docs/api/servers/nestjs',
            description:
              'The NestJS adapter creates a controller from your @hulla/api implementation. Nest can register that controller in a module alongside the ones you wrote by hand.',
          },
        ],
        alternatives: true,
      },
      {
        title: 'Web frameworks',
        href: '/docs/api/full-stack',
        description:
          'Web frameworks can run code on both the server and the browser. The integration for your framework shows where to register an endpoint and how to call it from a page.',
        entries: [
          {
            title: 'Server and browser calls',
            href: '/docs/api/full-stack/hybrid-rendering',
            description:
              'A server-rendered page can call an API during rendering and call it again in the browser after the user interacts with it.',
          },
          {
            title: 'Next.js',
            href: '/docs/api/full-stack/next',
            description:
              'The Next.js integration serves a shared API contract through a Route Handler in the App Router.',
          },
          {
            title: 'Next.js data and caching',
            href: '/docs/api/full-stack/next-data',
            description:
              'Next.js can cache the result of an API read across renders. Saving a change through a separate API route can leave that cached result out of date.',
          },
          {
            title: 'TanStack Start',
            href: '/docs/api/full-stack/tanstack-start',
            description:
              'The TanStack Start integration serves your @hulla/api contract from a server route in your application.',
          },
          {
            title: 'React Router',
            href: '/docs/api/full-stack/react-router',
            description:
              'The React Router integration exposes an API through a resource route, a route that returns a response without rendering a page.',
          },
          {
            title: 'SolidStart',
            href: '/docs/api/full-stack/solid-start',
            description:
              'The SolidStart adapter lets a file-based API route serve the endpoints defined in your @hulla/api contract.',
          },
          {
            title: 'SvelteKit',
            href: '/docs/api/full-stack/sveltekit',
            description:
              'The SvelteKit integration connects your @hulla/api handlers to an endpoint in a +server.ts file.',
          },
          {
            title: 'SvelteKit remote functions',
            href: '/docs/api/full-stack/sveltekit-remote-functions',
            description:
              'SvelteKit remote functions let a Svelte component call code that runs on the server. That code can reuse your @hulla/api implementation directly.',
          },
          {
            title: 'Nuxt',
            href: '/docs/api/full-stack/nuxt',
            description:
              'The Nuxt integration exposes your API through a Nitro server route and provides a typed client for Vue pages.',
          },
          {
            title: 'Astro',
            href: '/docs/api/full-stack/astro',
            description:
              'The Astro integration serves your @hulla/api routes from an Astro endpoint that runs on each request.',
          },
        ],
        alternatives: true,
      },
      {
        title: 'Runtimes and hosting',
        href: '/docs/api/runtimes',
        description:
          'Some hosts call a Fetch handler directly. Others deliver a platform-specific event. Choose the environment where your server code runs.',
        entries: [
          {
            title: 'Choose a web runtime',
            href: '/docs/api/runtimes/runtime-hosts',
            description:
              'A runtime determines how your server receives a request. That determines which @hulla/api adapter to use.',
          },
          {
            title: 'Bun',
            href: '/docs/api/runtimes/bun',
            description:
              'Bun’s HTTP server accepts a Fetch handler, so it can serve @hulla/api routes directly using the built-in Fetch adapter.',
          },
          {
            title: 'Deno',
            href: '/docs/api/runtimes/deno',
            description:
              'Deno can serve @hulla/api routes with the Fetch adapter included in the core package.',
          },
          {
            title: 'Vercel Functions',
            href: '/docs/api/runtimes/vercel',
            description:
              'A standalone Vercel Function can serve @hulla/api routes through the built-in Fetch adapter.',
          },
          {
            title: 'Cloudflare Workers',
            href: '/docs/api/runtimes/cloudflare',
            description:
              'The Cloudflare adapter turns your @hulla/api implementation into the fetch handler of a Worker.',
          },
          {
            title: 'Cloudflare Pages Functions',
            href: '/docs/api/runtimes/cloudflare-pages',
            description:
              'The Pages Functions adapter lets a Cloudflare Pages project serve an API alongside its static files.',
          },
          {
            title: 'AWS Lambda',
            href: '/docs/api/runtimes/aws-lambda',
            description:
              'The AWS Lambda adapter converts HTTP events from API Gateway or a Lambda Function URL into calls to your @hulla/api handlers.',
          },
          {
            title: 'Azure Functions',
            href: '/docs/api/runtimes/azure-functions',
            description:
              'The Azure Functions adapter lets an HTTP trigger run your @hulla/api implementation.',
          },
          {
            title: 'Google Cloud Run functions',
            href: '/docs/api/runtimes/google-cloud-functions',
            description:
              'The Google Cloud adapter connects @hulla/api handlers to an HTTP function in Cloud Run functions.',
          },
          {
            title: 'Netlify Functions',
            href: '/docs/api/runtimes/netlify-functions',
            description:
              'The Netlify Functions adapter lets a Netlify site serve the routes in your @hulla/api contract from a serverless function.',
          },
        ],
        alternatives: true,
      },
      {
        title: 'OpenAPI',
        href: '/docs/api/tooling',
        description:
          'OpenAPI describes your HTTP routes in a format other tools can read. The file you maintain determines which direction to generate.',
        entries: [
          {
            title: 'OpenAPI overview',
            href: '/docs/api/integrations/openapi',
            description:
              'OpenAPI is a format for describing an HTTP API independently of the language used to build it.',
          },
          {
            title: 'Generate OpenAPI',
            href: '/docs/api/integrations/openapi/export',
            description:
              'The OpenAPI exporter converts your @hulla/api contract into a document that other tools can read.',
          },
          {
            title: 'Generate from OpenAPI',
            href: '/docs/api/integrations/openapi/import',
            description:
              'The OpenAPI importer generates a TypeScript contract from an existing API specification.',
          },
        ],
        alternatives: true,
      },
      {
        title: 'Routing and adapters',
        href: '/docs/api/internals',
        description:
          'Inspect how contracts compile into routes and compare the routing, parsing and cancellation behavior of server adapters.',
        entries: [
          {
            title: 'Inspect compiled routes',
            href: '/docs/api/reference/architecture',
            description:
              'Compiling a contract turns its nested routes into a list of operations with their final HTTP paths.',
          },
          {
            title: 'Adapter requirements',
            href: '/docs/api/reference/adapter-conformance',
            description:
              'An adapter connects a framework’s router to your @hulla/api handlers. The framework determines which parts of an incoming request the adapter can read.',
          },
        ],
      },
      {
        title: 'Upgrading to 2.x',
        href: '/docs/api/upgrade',
        description:
          'The 2.x API uses a shared contract. Follow the walkthrough for one route or check the changes to specific 1.x calls.',
        entries: [
          {
            title: 'Upgrade from 1.x',
            href: '/docs/api/start/migration',
            description:
              'In @hulla/api 2.x, the client and the server import a shared contract. Applications using 1.x need to separate route declarations from their handlers.',
          },
          {
            title: 'Changes in 2.0',
            href: '/docs/api/reference/migration',
            description:
              'Version 2 separates route definitions from the code that handles requests. This page maps the 1.x API to its 2.x equivalents.',
          },
        ],
      },
      referenceGroup('api', '/docs/api/reference'),
    ],
  },
  {
    kind: 'db',
    title: '@hulla/db',
    href: '/docs/db',
    groups: [
      {
        href: '/docs/db/guides',
        title: 'Getting started',
        description:
          '@hulla/db uses a TypeScript schema to describe the rows in your database. The database you use determines which adapter to install.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/db',
            description:
              '@hulla/db is a TypeScript library for reading and writing data in PostgreSQL, SQLite and Cloudflare D1.',
          },
          {
            title: 'Where should the data live?',
            href: '/docs/db/mental-model',
            description:
              'The database you choose determines which devices can share data and what your app can do without a connection.',
          },
          {
            title: 'Installation',
            href: '/docs/db/installation',
            description:
              'Each database has its own adapter. Install the core library and the adapter for the environment where your queries run.',
          },
        ],
      },
      {
        href: '/docs/db/storage',
        title: 'Choose a database',
        chooserTitle: 'Compare storage options',
        chooserColumnTitle: 'Database',
        description:
          'If you already use one of these databases, install its adapter. For a new project, start with where your code runs and which devices need to share writes.',
        entries: [
          {
            title: 'Connect to PostgreSQL',
            chooseWhen:
              'Several clients need to write to the same records or subscribe through the query service.',
            tip: 'A server can connect directly. Add a SQLite replica for offline access on devices.',
            href: '/docs/db/postgres',
            description:
              'The PostgreSQL adapter lets a Node.js or Bun application query a shared database using the tables in your TypeScript schema.',
          },
          {
            title: 'Run a SQLite database',
            chooseWhen:
              'The app runs on one device or on a server with a persistent disk.',
            tip: 'Each file has its own data. Separate installations won’t share writes automatically.',
            href: '/docs/db/sqlite',
            description:
              'The SQLite adapter runs queries in your application and can store the data in a local file.',
          },
          {
            title: 'Cloudflare D1',
            chooseWhen:
              'Your backend runs in a Worker or Pages Function and you want Cloudflare to manage the database.',
            tip: 'Use a D1 binding on the server. Clients access the data through your Worker.',
            href: '/docs/db/d1',
            description:
              'The @hulla/db-d1 adapter lets you query a Cloudflare D1 database from a Worker or Pages Function using TypeScript.',
          },
        ],
        alternatives: true,
      },
      {
        href: '/docs/db/database-guides',
        title: 'Tables and queries',
        description:
          'A schema gives each table a name and defines the values it can store. Once you have a table, you can query it directly or expose selected operations to a client.',
        entries: [
          {
            title: 'Schemas and constraints',
            href: '/docs/db/schemas',
            description:
              'A schema describes the tables in your database and the values each column accepts. @hulla/db uses it to infer TypeScript types and validate writes.',
          },
          {
            title: 'Values and codecs',
            href: '/docs/db/data-types',
            description:
              'A field type determines which values you can save and what you get back when you read a row. A codec converts between the stored value and the value your app uses.',
          },
          {
            title: 'Read and write data',
            href: '/docs/db/database',
            description:
              'Use a typed database connection to select, insert, update and delete rows. Group related writes in a transaction when they must succeed together.',
          },
          {
            title: 'Queries and mutations',
            href: '/docs/db/functions',
            description:
              'Queries and mutations are named functions that give callers access to specific operations on your database.',
          },
        ],
      },
      {
        href: '/docs/db/server',
        title: 'Serve a client app',
        description:
          'A browser can call named functions on a server without a database connection. The generated client supplies the types and the query service runs the functions.',
        entries: [
          {
            title: 'Code generation',
            href: '/docs/db/code-generation',
            description:
              'Generate a typed client for your @hulla/db queries and mutations, keep it current during development and prepare the service for deployment.',
          },
          {
            title: 'Database service',
            href: '/docs/db/runtime',
            description:
              'The query service runs your database functions on a server so a browser can call them over HTTP and subscribe to changes.',
          },
        ],
      },
      {
        href: '/docs/db/access',
        title: 'Access control',
        description:
          'A session identifies the caller. Each function still needs to check which rows that person may read or change.',
        entries: [
          {
            title: 'Authentication and authorization',
            href: '/docs/db/authentication',
            description:
              'Authentication tells a database function who made the request. Authorization determines which rows that person may read or change.',
          },
          {
            title: 'Better Auth storage',
            href: '/docs/db/better-auth',
            description:
              'The Better Auth adapter stores accounts and sessions in your @hulla/db database.',
          },
        ],
      },
      {
        href: '/docs/db/browser',
        title: 'Live data',
        description:
          'A live query updates a view after a write. If the interface needs to respond before the server confirms the change, add an optimistic update.',
        entries: [
          {
            title: 'Live queries and pagination',
            href: '/docs/db/live-queries',
            description:
              'A live query sends a new result to a subscriber when the underlying data changes.',
          },
          {
            title: 'Framework bindings and SSR',
            href: '/docs/db/framework-bindings',
            description:
              'Subscribe to live queries in React, Vue, Svelte and Solid. Use server-rendered data for the first render while the browser connects.',
          },
          {
            title: 'Optimistic updates',
            href: '/docs/db/optimistic-writes',
            description:
              'An optimistic update shows the expected result of a mutation while the app waits for the server to confirm the write.',
          },
        ],
      },
      {
        title: 'Offline access',
        description:
          'For an app to reopen offline, it needs a local copy of its data. A SQLite replica can hold selected results from a PostgreSQL service.',
        href: '/docs/db/sync',
        entries: [
          {
            title: 'Replicas and offline edits',
            href: '/docs/db/replication',
            description:
              'A replica is a local copy of selected server data. It lets an app read rows it has already downloaded while the device is offline.',
          },
        ],
      },
      {
        href: '/docs/db/integrations',
        title: 'Server rendering',
        description:
          'A server can include query results in the initial HTML. A browser subscription keeps those rows current after the page loads.',
        entries: [
          {
            title: 'Server rendering and live views',
            href: '/docs/db/meta-frameworks',
            description:
              'Server rendering puts the first query result in the HTML. A live subscription can keep that result current once the page opens in a browser.',
          },
          {
            title: 'Next.js',
            href: '/docs/db/frameworks/next',
            description:
              'Load tasks with @hulla/db in a Next.js Server Component and subscribe to changes in a Client Component.',
          },
          {
            title: 'Nuxt',
            href: '/docs/db/frameworks/nuxt',
            description:
              'Read tasks with @hulla/db in a Nitro route and keep the list up to date in a Vue component.',
          },
          {
            title: 'SvelteKit',
            href: '/docs/db/frameworks/sveltekit',
            description:
              'Read tasks with @hulla/db in a SvelteKit server load function and subscribe to changes in a Svelte 5 component.',
          },
          {
            title: 'SolidStart',
            href: '/docs/db/frameworks/solidstart',
            description:
              'Load tasks with @hulla/db in a SolidStart server function and subscribe to changes with createQuery.',
          },
          {
            title: 'Astro',
            href: '/docs/db/frameworks/astro',
            description:
              'Read tasks with @hulla/db in Astro frontmatter and keep the list live with a React island.',
          },
        ],
        alternatives: true,
      },
      {
        href: '/docs/db/operations',
        title: 'Inspect and deploy',
        description:
          'Use Studio to check the data during development. For a deployed app, plan where the query service will run and how to apply schema changes.',
        entries: [
          {
            title: 'Database Studio',
            href: '/docs/db/studio',
            description:
              'Database Studio is a local interface for browsing the tables and relationships in your @hulla/db database.',
          },
          {
            title: 'Deployment',
            href: '/docs/db/deployment',
            description:
              'Deploy an application server with PostgreSQL and add a persistent query service for browser subscriptions.',
          },
          {
            title: 'Options and limits',
            href: '/docs/db/reference',
            description:
              'A database connection can time out while the server is still running a query. The client and the service have separate limits.',
          },
        ],
      },
      {
        title: 'Rust',
        href: '/docs/db/native',
        description:
          'The hulladb crate provides a native API for Rust applications.',
        entries: [
          {
            title: 'Native Rust applications',
            href: '/docs/db/rust',
            description:
              'The hulladb crate lets a Rust application define tables and run typed queries directly from Rust.',
          },
        ],
      },
      referenceGroup('db', '/docs/db/reference-overview'),
    ],
  },
  {
    kind: 'ui',
    title: '@hulla/ui',
    href: '/docs/ui',
    groups: [
      {
        title: 'Get started',
        href: '/docs/ui/guides',
        description:
          'The @hulla/ui registry provides component source files for your framework. Use the catalog to find a component or start with the setup for your app.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/ui',
            description:
              '@hulla/ui is a collection of components for Astro, React, Solid and React Native. The CLI copies the source files into your project.',
          },
          {
            title: 'Component catalog',
            href: '/docs/ui/components',
            description:
              'Find an @hulla/ui component for your framework, try its props and inspect the source files the CLI will add to your app.',
          },
          {
            title: 'Composition and themes',
            href: '/docs/ui/composition',
            description:
              'Use layout to position components, variants to change their emphasis and theme tokens to give the whole app a consistent appearance.',
          },
          {
            title: 'React Native components',
            href: '/docs/ui/native',
            description:
              'Install editable @hulla/ui components in a React Native or Expo app. The components use native views, text and touch controls.',
          },
        ],
      },
      ...componentGroups,
      referenceGroup('ui', '/docs/ui/reference-overview'),
    ],
  },
  {
    kind: 'style',
    title: '@hulla/style',
    href: '/docs/style',
    groups: [
      {
        title: 'Compose styles',
        href: '/docs/style/guides',
        description:
          'The cn helper combines class names. The vn helper gives recurring choices, such as a button’s size, a typed name.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/style',
            description:
              '@hulla/style is a TypeScript library for combining CSS classes and defining the visual options a component accepts.',
          },
          {
            title: 'Composition',
            href: '/docs/style/composition',
            description:
              'The cn helper combines class names into a single string. It accepts conditional inputs so a component can include a class only when it applies.',
          },
          {
            title: 'Variants',
            href: '/docs/style/variants',
            description:
              'A variant is a named styling choice, such as a notice’s tone or a button’s size. The vn helper maps each choice to the classes it needs.',
          },
          {
            title: 'Serialization and composition',
            href: '/docs/style/reference',
            description:
              'Serialization converts each input to a style value. Composition combines those values into the output of cn.',
          },
        ],
      },
      {
        title: 'Style merging and native apps',
        href: '/docs/style/concepts',
        description:
          'A composer determines how style inputs are combined. Tailwind class conflicts and React Native style objects need different handling.',
        entries: [
          {
            title: 'Custom merging',
            href: '/docs/style/custom-merging',
            description:
              'A composer decides how @hulla/style combines classes. You can supply a custom composer to resolve conflicting Tailwind utilities.',
          },
          {
            title: 'React Native styles',
            href: '/docs/style/native',
            description:
              'The React Native adapter lets cn and vn return values you can pass to a component’s style prop.',
          },
        ],
        alternatives: true,
      },
      referenceGroup('style', '/docs/style/reference-overview'),
    ],
  },
  {
    kind: 'cli',
    title: 'hulla CLI',
    href: '/docs/cli',
    groups: [
      {
        title: 'Set up a project',
        href: '/docs/cli/guides',
        description:
          'The CLI copies component files into the app you select. Project settings tell it where to find the registry and where to write those files.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/cli',
            description:
              'The hulla command-line tool installs UI component source files in your project and manages the settings used for later updates.',
          },
          {
            title: 'UI components',
            href: '/docs/cli/ui',
            description:
              'The hulla ui commands copy components from a registry into your project. You can then change their markup and styles like any other source file.',
          },
          {
            title: 'Configuration',
            href: '/docs/cli/configuration',
            description:
              'The hulla CLI saves settings per project so later commands use the same component registry and file locations.',
          },
          {
            title: 'Flags and diagnostics',
            href: '/docs/cli/reference',
            description:
              'The hulla CLI reads your project configuration from the directory where you run the command. Use hulla doctor to check what it found.',
          },
        ],
      },
      {
        title: 'Automation and integrations',
        href: '/docs/cli/concepts',
        description:
          'Shared project settings help build jobs repeat an installation. Agent skills give coding assistants instructions for working with a package.',
        entries: [
          {
            title: 'CI and troubleshooting',
            href: '/docs/cli/automation',
            description:
              'The hulla CLI can run without interactive prompts in a build or continuous integration job.',
          },
          {
            title: 'Agent skills',
            href: '/docs/cli/agent-skills',
            description:
              'An agent skill is a set of instructions a coding assistant can consult when working with a Hulla package.',
          },
          {
            title: 'Legacy API generator',
            href: '/docs/cli/api',
            description:
              'The legacy API generator produces client files for older @hulla/api projects that define their routes with createApi.',
          },
        ],
        alternatives: true,
      },
      referenceGroup('cli', '/docs/cli/reference-overview'),
    ],
  },
  {
    kind: 'args',
    title: '@hulla/args',
    href: '/docs/args',
    groups: [
      {
        title: 'Parse user input',
        href: '/docs/args/guides',
        description:
          'A parser reads arguments from the command line. Each argument declaration describes what a user can type and how the program should interpret it.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/args',
            description:
              '@hulla/args is a TypeScript library for reading command-line arguments. It turns the strings you receive from the terminal into values your program can use.',
          },
          {
            title: 'Arguments',
            href: '/docs/args/arguments',
            description:
              'Arguments are the inputs someone supplies when running a command. In @hulla/args, the way an argument is written determines how you declare it.',
          },
          {
            title: 'Validation',
            href: '/docs/args/validation',
            description:
              'A validation schema checks a command-line value before your program uses it. It can also convert text into another type, such as a number.',
          },
        ],
      },
      {
        title: 'Commands and settings',
        href: '/docs/args/concepts',
        description:
          'Commands group related arguments by action. Parser options apply to the way the whole command line is read.',
        entries: [
          {
            title: 'Commands',
            href: '/docs/args/commands',
            description:
              'A command groups the arguments for one action in a command-line program. Each command can have its own inputs and aliases.',
          },
          {
            title: 'Parser options',
            href: '/docs/args/options',
            description:
              'Parser options control which part of the argument array @hulla/args reads and how it matches names and aliases.',
          },
          {
            title: 'Parsed values and errors',
            href: '/docs/args/reference',
            description:
              'The parser returns a record for each declared argument. A record describes what the user typed and what the parser made of it.',
          },
        ],
      },
      referenceGroup('args', '/docs/args/reference-overview'),
    ],
  },
  {
    kind: 'control',
    title: '@hulla/control',
    href: '/docs/control',
    groups: [
      {
        title: 'Handle a failure',
        href: '/docs/control/guides',
        description:
          'A Result lets a caller handle an expected failure as a value. You can return one directly or convert an exception from an existing library.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/control',
            description:
              '@hulla/control is a TypeScript library for handling errors as return values. A Result contains either a successful value or a reason an operation failed.',
          },
          {
            title: 'Results',
            href: '/docs/control/results',
            description:
              'A Result represents two possible outcomes of a function. The success value and the error can have different types.',
          },
          {
            title: 'Catching exceptions',
            href: '/docs/control/attempts',
            description:
              'The tcf helper turns a thrown exception or a rejected promise into a Result that the caller can inspect.',
          },
        ],
      },
      {
        title: 'Combine operations',
        href: '/docs/control/concepts',
        description:
          'Once a function returns a Result, you can transform just one branch or wait for asynchronous work to finish before checking the outcome.',
        entries: [
          {
            title: 'Chaining operations',
            href: '/docs/control/chaining',
            description:
              'A Result can transform a successful value while passing an error through unchanged. It can also transform only the error.',
          },
          {
            title: 'Asynchronous results',
            href: '/docs/control/async',
            description:
              'An asynchronous operation can return a promise that resolves to a Result, or a Result that contains a promise. The difference is when you find out whether the work succeeded.',
          },
          {
            title: 'Result behavior',
            href: '/docs/control/reference',
            description:
              'A result is either a success or a failure. Its tag determines which callbacks run when you chain methods together.',
          },
        ],
      },
      referenceGroup('control', '/docs/control/reference-overview'),
    ],
  },
  {
    kind: 'gittar',
    title: '@hulla/gittar',
    href: '/docs/gittar',
    groups: [
      {
        title: 'Copy a template',
        href: '/docs/gittar/guides',
        description:
          'A template download creates a local snapshot of a repository. Each project can have its own editable copy of all or part of that snapshot.',
        entries: [
          {
            title: 'Introduction',
            href: '/docs/gittar',
            description:
              '@hulla/gittar downloads a snapshot of a Git repository and copies its files into a directory you choose.',
          },
          {
            title: 'Caching and copying',
            href: '/docs/gittar/caching',
            description:
              'The cache stores downloaded repository snapshots. The output directory holds the files your application can edit.',
          },
          {
            title: 'Repository URLs and snapshots',
            href: '/docs/gittar/reference',
            description:
              'A repository URL tells @hulla/gittar where to download a snapshot. You can also select a branch, a commit or a single folder.',
          },
        ],
      },
      referenceGroup('gittar', '/docs/gittar/reference-overview'),
    ],
  },
]

export const docPackages: readonly DocPackage[] = packageDefinitions.map(
  (pkg) => ({
    ...pkg,
    description: packagePreviews[pkg.kind].summary,
  })
)

export const docGroups = docPackages.flatMap((pkg) => pkg.groups)

export const flatApiDocs = docPackages
  .find((pkg) => pkg.kind === 'api')!
  .groups.flatMap((group) => group.entries)
export const flatDocs = docGroups.flatMap((group) => group.entries)

export function findDocPackage(pathname: string): DocPackage | undefined {
  return docPackages.find(
    (pkg) => pathname === pkg.href || pathname.startsWith(`${pkg.href}/`)
  )
}

export function findDoc(pathname: string): DocEntry | undefined {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  return flatDocs.find((entry) => entry.href === normalized)
}

export function findDocGroup(pathname: string): DocGroup | undefined {
  const current = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  return docGroups.find((group) =>
    group.entries.some((entry) => entry.href === current)
  )
}

export function findDocGroupPage(pathname: string): DocGroup | undefined {
  const current = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  return docGroups.find((group) => group.href === current)
}

const chapterNext: Partial<Record<DocGroup['href'], DocEntry['href']>> = {
  '/docs/api/servers': '/docs/api/core/clients',
  '/docs/api/full-stack': '/docs/api/integrations/query-libraries',
  '/docs/api/runtimes': '/docs/api/transports/fetch',
  '/docs/db/integrations': '/docs/db/deployment',
}

// A reader following one framework should never have to page through its peers.
export function adjacentDocs(pathname: string) {
  const chapter = findDocGroup(pathname) ?? findDocGroupPage(pathname)
  if (!chapter) return {}
  const groups =
    findDocPackage(pathname)?.groups.filter(
      (group) => group.area === chapter.area
    ) ?? []
  const index = groups.indexOf(chapter)
  const before = groups[index - 1]
  const after = groups[index + 1]
  const current = findDoc(pathname)
  const position = current ? chapter.entries.indexOf(current) : -1
  const previous = before?.alternatives ? before : before?.entries.at(-1)
  const next = after?.alternatives ? after : after?.entries[0]
  // The next page for an integration is a task that uses it.
  if (current && chapter.alternatives) {
    const followUp = chapterNext[chapter.href]
    if (followUp) return { previous: chapter, next: findDoc(followUp) }
  }
  if (chapter.alternatives) {
    return { previous: current ? chapter : previous, next }
  }
  return {
    previous: position > 0 ? chapter.entries[position - 1] : previous,
    next: chapter.entries[position + 1] ?? next,
  }
}
