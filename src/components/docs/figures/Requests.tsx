import { Compare, Side, SampleCode } from './Comparison'
import { createSignal, createResource, Show, For } from 'solid-js'
import { Choice, Feedback, Route } from './Parts'
import CodeMirrorSurface from '@/components/site/CodeMirrorSurface'
import ApiPlayground from '@/components/site/ApiPlayground'
import '@/styles/playgrounds.css'
export { default as ProfileRequest } from '@/components/site/ProfileRequest'
export function Contract() {
  return <ApiPlayground />
}

export function Caller() {
  const [mode, set] = createSignal('Browser')
  const [pulse, tick] = createSignal(0)
  const local = () => mode() === 'Same process'
  return (
    <>
      <Choice
        values={['Browser', 'Same process', 'Other server']}
        label="Where the caller runs"
        value={mode()}
        choose={(v) => {
          set(v)
          tick((n) => n + 1)
        }}
      />
      <div class="mt-3">
        <Route
          points={[
            {
              title: mode() === 'Browser' ? 'Browser' : 'Page server',
              detail: 'api.profile()',
              icon: mode() === 'Browser' ? 'screen' : 'server',
            },
            {
              title: local() ? 'Direct call' : 'HTTP route',
              icon: local() ? 'chip' : 'server',
              detail: local() ? 'in process' : 'GET /profile',
            },
            { title: 'Handler', detail: 'profile()', icon: 'file' },
          ]}
          edges={local() ? ['invoke', 'call'] : ['HTTP', 'dispatch']}
          pulse={pulse()}
        />
      </div>
      <div class="fig-code">
        <code>
          {local()
            ? 'inProcessTransport(implementation)'
            : mode() === 'Browser'
              ? 'fetchTransport({ baseUrl: location.origin })'
              : "fetchTransport({ baseUrl: 'https://api.example.com' })"}
        </code>
      </div>
      <Feedback>
        {local()
          ? 'The server can import the implementation directly. The handler still runs, but there’s no HTTP request or host router.'
          : mode() === 'Browser'
            ? 'The browser sends a request to a public URL. The server adapter matches it to a handler.'
            : 'Both sides run on servers, but they live in different processes. The caller still needs a reachable URL.'}
      </Feedback>
    </>
  )
}
export function Dates() {
  const [mode, set] = createSignal('Codec')
  const client = () => mode() === 'Codec'
  const server = () => client() || mode() === 'Transform'
  return (
    <>
      <Choice
        label="Date declaration"
        values={['Type only', 'Schema', 'Transform', 'Codec']}
        value={mode()}
        choose={set}
      />
      <div class="mt-3">
        <Route
          points={[
            {
              title: 'Client',
              icon: 'screen',
              detail: client() ? 'Date' : 'string',
            },
            { title: 'JSON', icon: 'file', detail: 'ISO string' },
            {
              title: 'Handler',
              icon: 'server',
              detail: server() ? 'Date' : 'string',
            },
          ]}
          pulse={
            ['Type only', 'Schema', 'Transform', 'Codec'].indexOf(mode()) + 1
          }
          edges={[client() ? 'encode' : 'send', server() ? 'decode' : 'read']}
        />
      </div>
      <div class="mt-3">
        <CodeMirrorSurface
          compact
          readOnly
          label="Request body in the contract"
          value={
            mode() === 'Type only'
              ? 'request.json<{ at: string }>()'
              : mode() === 'Schema'
                ? 'request.json(z.object({ at: z.iso.datetime() }))'
                : client()
                  ? `const dateCodec = codec(
  z.object({ at: z.iso.datetime() }),
  z.object({ at: z.date() }),
  {
    decode: ({ at }) => ({ at: new Date(at) }),
    encode: ({ at }) => ({ at: at.toISOString() }),
  }
)
request.json(dateCodec)`
                  : `request.json(z.object({
  at: z.iso.datetime().transform(value => new Date(value))
}))`
          }
        />
      </div>
      <Feedback>
        {mode() === 'Type only'
          ? 'TypeScript expects a string. Nothing checks the date at runtime.'
          : mode() === 'Schema'
            ? 'The schema checks the ISO format. Both sides still see a string.'
            : client()
              ? 'You can call getTime() at either end. The codec converts the Date before sending JSON and rebuilds it on receipt.'
              : 'The handler receives a Date. To send a string back, define a separate transform on the response.'}
      </Feedback>
    </>
  )
}

export function ResponseType() {
  const [mode, set] = createSignal('Schema')
  const client = () => mode() === 'Codec'
  const type = () => mode() === 'Type only'
  return (
    <>
      <Choice
        values={['Type only', 'Schema', 'Codec']}
        label="Response declaration"
        value={mode()}
        choose={set}
      />
      <div class="fig-code">
        <code>
          {type()
            ? 'response.json<User>()'
            : client()
              ? 'response.json(userCodec)'
              : 'response.json(userSchema)'}
        </code>
      </div>
      <div class="mt-3">
        <Route
          points={[
            {
              title: 'Server',
              detail: type()
                ? 'serialize'
                : client()
                  ? 'validate + encode'
                  : 'validate',
              icon: 'server',
            },
            { title: 'Response', detail: 'JSON', icon: 'file' },
            {
              title: 'Client',
              detail: client() ? 'validate + decode' : 'parse JSON',
              icon: 'screen',
            },
          ]}
          pulse={['Type only', 'Schema', 'Codec'].indexOf(mode()) + 1}
          edges={['write', 'read']}
        />
      </div>
      <Feedback>
        {type()
          ? 'The generic tells TypeScript which fields to expect. Neither side checks the payload shape at runtime.'
          : client()
            ? 'The server encodes the application value. The client checks the wire format and converts it back.'
            : 'A schema checks the outgoing body and can transform it. The client gets that output without running the schema again.'}
      </Feedback>
    </>
  )
}
export function Paths() {
  const [op, set] = createSignal('Original')
  const key = () => (op() === 'Rename key' ? 'profile' : 'byId')
  const route = () => (op() === 'Move URL' ? '/members' : '/users')
  return (
    <>
      <Choice
        values={['Original', 'Rename key', 'Move URL']}
        label="Edit route"
        value={op()}
        choose={set}
      />
      <div class="mt-3">
        <SampleCode
          label="Router in contract.ts"
          code={`users: router('${route()}', {
  routes: {
    ${key()}: route.get('/:id', { params: userParams, responses }),
  },
})`}
        />
      </div>
      <div class="fig-split fig-ledger mt-3">
        <div>
          <span class="fig-label">Client call</span>
          <code>
            client.users.<b data-emphasis>{key()}</b>(
            {"{ params: { id: 'ada' } }"})
          </code>
        </div>
        <div>
          <span class="fig-label">Handler key</span>
          <code>
            users.<b data-emphasis>{key()}</b>
          </code>
        </div>
      </div>
      <div class="fig-code">
        <code>
          GET /api<b data-blue>{route()}</b>/ada
        </code>
      </div>
      <Feedback>
        {op() === 'Rename key'
          ? 'Update TypeScript callers and handlers. The existing HTTP URL still works.'
          : op() === 'Move URL'
            ? 'The method name stays the same. A client built with the old contract will still request /users until it updates.'
            : 'The route key names the TypeScript method. The base path, router prefix and route pattern form the request URL.'}
      </Feedback>
    </>
  )
}

export function ErrorModes() {
  const [scenario, choose] = createSignal('Missing project')
  const [pair] = createResource(scenario, async (value) => {
    const { compareErrors } = await import('@/lib/demos/error-modes')
    return compareErrors(
      value === 'Missing project' ? 'missing' : 'docs',
      value === 'Disconnected'
    )
  })
  return (
    <>
      <Choice
        label="Lookup"
        value={scenario()}
        choose={choose}
        values={['Found', 'Missing project', 'Disconnected']}
      />
      <div class="mt-4">
        <SampleCode
          label="Shared call"
          code={`const result = await api.project({ params: { id: '${scenario() === 'Missing project' ? 'missing' : 'docs'}' } })`}
        />
      </div>
      <Compare>
        <For each={['Default client', 'Throw mode']}>
          {(label, i) => {
            const row = () => (pair.loading ? undefined : pair()?.[i()])
            return (
              <Side
                label={label}
                code={
                  i()
                    ? `createClient(contract, {\n  transport,\n  errorMode: 'throw',\n})`
                    : 'createClient(contract, { transport })'
                }
                result={row()?.label ?? 'Calling…'}>
                <Show when={row()}>
                  {(r) => (
                    <SampleCode label={'Values in ' + label} code={r().code} />
                  )}
                </Show>
              </Side>
            )
          }}
        </For>
      </Compare>
      <Feedback>
        {scenario() === 'Missing project'
          ? 'The handler returned the same declared 404 to both clients. Read the ID on result.body.data in the first client or on the caught error in the second.'
          : scenario() === 'Disconnected'
            ? 'This transport throws before reaching the handler. Neither client gets an HTTP status, so a status check alone would miss this failure.'
            : 'Both clients resolve with a project. Throw mode changes what TypeScript lets you assume on the next line because declared errors go to catch.'}
      </Feedback>
    </>
  )
}
