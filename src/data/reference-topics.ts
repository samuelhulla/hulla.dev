// The first matching topic takes an export. Match import paths separately
// from symbol names: e.g. the core and Control clients both export createClient.
export type Topic = {
  group: string
  slug: string
  title: string
  paths: string[]
  names?: RegExp
}

function section(group: string) {
  return (
    slug: string,
    title: string,
    paths: string,
    names?: RegExp
  ): Topic => ({
    group,
    slug,
    title,
    paths: paths.split(' '),
    names,
  })
}

const core = section('Contracts')
const runtime = section('Client & server')
const transport = section('Connections')
const host = section('HTTP servers')
const platform = section('Runtime adapters')
const web = section('Frameworks')
const links = section('Integrations')
const schema = section('Schema')
const queries = section('Queries & writes')
const storage = section('Database adapters')
const app = section('Application')
const internal = section('Internal modules')
const commands = section('Commands')
const types = section('TypeScript')
const tools = section('Registry tools')

export const topics = {
  api: [
    core(
      'contracts',
      'Contracts & routes',
      'api',
      /^(defineContract|Contract|contractInput|ContractOptions|ContractRoutes|route|router|HttpMethod|Router|Route|RouteOptions|RouterOptions)$/
    ),
    core(
      'problems',
      'Problem details',
      'api api/errors api/server',
      /Problem|APIError/
    ),
    core('errors', 'Declared errors', 'api api/errors', /Error|Problem|Issue/),
    core(
      'compiler',
      'Contract compiler',
      'api api/compiler',
      /ompile|Compiled/
    ),
    core(
      'validation',
      'Schemas & codecs',
      'api api/validation',
      /^(codec|Codec.*|SchemaOutbound|IdentitySchema|ObjectSchema|JsonValue|TextWireObject)$|^.*SchemaExecution$|^(compileSchemaExecution|decodeSchema|decodeSchemaValue|encodeSchema|isSchema|SchemaValidationError|validateSchemaOutbound)$/
    ),
    core('schemas', 'Validation types', 'api/validation'),
    core('responses', 'Responses', 'api', /Response|^response$|routeOutput/),
    core(
      'requests',
      'Request input',
      'api',
      /Request|^request$|^Route(Input|Headers|Params|Query)/
    ),
    core('routers', 'Route & router types', 'api api/compiler api/errors'),
    core('stream', 'Streaming', 'api/stream'),
    runtime(
      'client',
      'Client calls',
      'api/client',
      /^(createClient|Client|ClientFor|ClientOptions|ClientRequestOptions|ClientHeaders|ClientRoutes|ClientSource)$/
    ),
    runtime(
      'client-middleware',
      'Client middleware',
      'api/client',
      /Middleware|RouteIntegration|Context/
    ),
    runtime(
      'client-transport',
      'Client transport types',
      'api/client',
      /Transport|Response/
    ),
    runtime('client-routes', 'Client route types', 'api/client'),
    runtime(
      'server',
      'Server implementation',
      'api/server',
      /^(defineServer|DefineServerOptions|Server|ServerDefinition|ServerExecutable|ServerImplementation|ServerImplementationFragment|ServerExecutableFor)$/
    ),
    runtime(
      'server-context',
      'Context & middleware',
      'api/server',
      /Context|Middleware/
    ),
    runtime(
      'server-errors',
      'Server errors',
      'api/server',
      /Error|Problem|Issue|Location/
    ),
    runtime(
      'handlers',
      'Handlers & responses',
      'api/server',
      /Handler|Response|Metadata/
    ),
    runtime('server-adapters', 'Server adapters', 'api/server'),
    runtime('adapters', 'Adapter runtime', 'api/adapters'),
    transport('fetch', 'HTTP & Fetch', 'api/fetch'),
    transport('in-process', 'In-process calls', 'api/in-process'),
    transport('websocket', 'WebSocket', 'api-websocket'),
    transport(
      'messages',
      'Message protocol',
      'api-message-port',
      /Message$|FormData|PROTOCOL|CHANNEL/
    ),
    transport('message-port', 'MessagePort', 'api-message-port'),
    transport(
      'desktop',
      'Desktop bridges',
      'api-message-port/desktop api-message-port/electron api-message-port/tauri api-message-port/dioxus'
    ),
    host('node', 'Node.js', 'api-node/http api-node'),
    host('express', 'Express', 'api-express'),
    host('fastify', 'Fastify', 'api-fastify'),
    host('hono', 'Hono', 'api-hono'),
    host('h3', 'H3', 'api-h3'),
    host('elysia', 'Elysia', 'api-elysia'),
    host('koa', 'Koa', 'api-koa'),
    host('nestjs', 'NestJS', 'api-nestjs'),
    platform(
      'cloudflare',
      'Cloudflare Workers & Pages',
      'api-cloudflare api-cloudflare/pages'
    ),
    platform('lambda', 'AWS Lambda', 'api-aws-lambda'),
    platform('azure', 'Azure Functions', 'api-azure-functions'),
    platform('google', 'Cloud Run functions', 'api-google-cloud-functions'),
    platform('netlify', 'Netlify Functions', 'api-netlify-functions'),
    web('next', 'Next.js', 'api-next/client api-next/server'),
    web('nuxt', 'Nuxt', 'api-nuxt/client api-nuxt/server'),
    web('astro', 'Astro', 'api-astro'),
    web('react-router', 'React Router', 'api-react-router'),
    web('solid-start', 'SolidStart', 'api-solid-start'),
    web('sveltekit', 'SvelteKit', 'api-sveltekit/server api-sveltekit/remote'),
    web('tanstack-start', 'TanStack Start', 'api-tanstack-start'),
    links('control', 'Result client', 'api-control'),
    links('query', 'TanStack Query & SWR', 'api-tanstack-query api-swr'),
    links(
      'openapi-import',
      'OpenAPI import',
      'api-openapi',
      /generateContract|GenerateContract|Generated|ImportError|SchemaCode|SchemaProperty|readOpenAPI|zodSchema/
    ),
    links(
      'openapi-types',
      'OpenAPI objects',
      'api-openapi',
      /Object$|JSONSchema|SecurityRequirement/
    ),
    links('openapi', 'OpenAPI export', 'api-openapi'),
  ],
  db: [
    schema(
      'fields',
      'Fields & validation',
      'db db/schema db/zod',
      /Field|Json|^v$|^Scalar$|Reference|^create.*Schema$/
    ),
    schema(
      'rows',
      'Rows & keys',
      'db db/schema',
      /^(Row|Id|Insert|Patch|Input|Output|TableShape|Key.*|Storage.*|parse.*|prepareInsert|IndexDefinition)$/
    ),
    schema(
      'tables',
      'Tables & schemas',
      'db db/schema',
      /Table|chema|replicaDefinition/
    ),
    queries(
      'mutations',
      'Mutations & writes',
      'db',
      /Mutation|Write|Conflict|Insert|Update|Optimistic/
    ),
    queries(
      'results',
      'Selections & aggregates',
      'db',
      /Aggregate|Select|Group|Predicate|Expression|Project|^sql$|^Page/
    ),
    queries(
      'subscriptions',
      'Queries & subscriptions',
      'db',
      /Query|Read|Function/
    ),
    queries(
      'offline',
      'Offline access',
      'db',
      /Offline|Replica|SourceConnection|ClientAuth/
    ),
    queries('database', 'Connections & errors', 'db db/schema'),
    storage(
      'postgres',
      'PostgreSQL',
      'db-postgres db-postgres-browser db-postgres/server db-postgres/service'
    ),
    storage(
      'sqlite',
      'SQLite',
      'db-sqlite db-sqlite-browser db-sqlite/node db-sqlite/bun db-sqlite/browser db-sqlite/expo'
    ),
    storage('d1', 'Cloudflare D1', 'db-d1'),
    storage('engine', 'Engine API', 'db/engine'),
    app('config', 'Configuration', 'db/config'),
    app('bindings', 'Observers & bindings', 'db/bindings'),
    app('react', 'React', 'db-react'),
    app('vue', 'Vue', 'db-vue'),
    app('solid', 'Solid', 'db-solid'),
    app('svelte', 'Svelte', 'db-svelte'),
    app('auth', 'Better Auth', 'db-better-auth db-better-auth/schema'),
    app('codegen', 'Code generation', 'db-cli/build db-cli/codegen'),
    app('studio', 'Studio', 'db-studio'),
    internal('internal-engine', 'Engine internals', 'db/internal/engine'),
    internal(
      'internal-runtime',
      'Runtime internals',
      'db/internal/client db/internal/connect db/internal/functions db/internal/worker'
    ),
    internal(
      'internal-storage',
      'Build & storage internals',
      'db/internal/codegen db-postgres/internal/host db-sqlite/internal/statements'
    ),
  ],
  args: [
    types('parser', 'Parser & settings', 'args', /^parser$|^Parser(?!Error)/),
    types('commands', 'Commands', 'args', /^[cC]ommand/),
    types('arguments', 'Arguments & flags', 'args', /^(?!.*Error|Code$)/),
    types('errors', 'Parser errors', 'args', /Error|^Code$/),
  ],
  control: [
    types('functions', 'Result functions', 'control', /^[a-z]/),
    types('types', 'Result types', 'control'),
  ],
  style: [
    types('classes', 'Class composition', 'style', /^(?!Variant)/),
    types('variants', 'Variants', 'style', /^Variant/),
    types(
      'native',
      'Native styles & colors',
      'style-native style-native/color'
    ),
  ],
  gittar: [
    types('repository', 'Repository URLs', 'gittar', /Repository|TarUrl/),
    types('download', 'Downloads & cache', 'gittar', /^(?!.*Error$)/),
    types('errors', 'Download errors', 'gittar', /Error$/),
  ],
  ui: [
    tools('library', 'Library & components', 'ui', /^create|^UILibrary/),
    tools('build', 'Build output', 'ui', /Build|Generated|CopyFile|Output/),
    tools('config', 'Paths & configuration', 'ui'),
  ],
  cli: [
    commands(
      'project',
      'Project setup',
      'hulla',
      /^hulla(?: (doctor|init|install))?$/
    ),
    commands('ui', 'Components', 'hulla', /^hulla ui/),
    commands('api', 'Legacy API commands', 'hulla', /^hulla api/),
    commands(
      'packages',
      'Package integrations',
      'hulla',
      /^hulla (db|style|control)$/
    ),
  ],
} satisfies Record<string, Topic[]>
