import { createSignal, onCleanup, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import { Choice, Feedback, Route } from './Parts'
import {
  apiProject,
  type ApiCheck,
  type ContractField,
} from '@/lib/demos/api-project'
import type { boxOffice } from '@/lib/demos/seats'

export function Seats() {
  type Send = ReturnType<typeof boxOffice>
  let send: Send | undefined
  const [seat, pick] = createSignal(7)
  const [sold, book] = createSignal([2, 5, 8, 11])
  const [busy, work] = createSignal(false)
  const [failed, fail] = createSignal(false)
  const [result, reply] = createSignal<Awaited<ReturnType<Send>>>()
  const [rev, tick] = createSignal(0)
  const choose = (n: number) => {
    pick(n)
    reply(undefined)
    fail(false)
  }
  async function reserve(n: number) {
    choose(n)
    work(true)
    try {
      send ??= (await import('@/lib/demos/seats')).boxOffice()
      const r = await send(JSON.stringify({ seat: n }))
      if (r.status === 201) book((prev) => [...prev, n])
      reply(r)
      tick((x) => x + 1)
    } catch {
      fail(true)
    } finally {
      work(false)
    }
  }
  return (
    <>
      <div class="fig-venue">
        <span class="fig-label">Row A</span>
        <div class="fig-seats">
          <For each={Array.from({ length: 12 }, (_, i) => i + 1)}>
            {(n) => (
              <Button
                size="sm"
                variant="outline"
                aria-pressed={seat() === n}
                aria-label={
                  'Seat ' +
                  n +
                  (sold().includes(n) ? ', booked' : ', available')
                }
                disabled={busy()}
                data-sold={sold().includes(n) || undefined}
                onClick={() => choose(n)}>
                {n}
              </Button>
            )}
          </For>
        </div>
        <div class="fig-row">
          <code>POST /seats {'{ "seat": ' + seat() + ' }'}</code>
          <div class="fig-row-tools">
            <Button
              size="sm"
              disabled={busy()}
              onClick={() => void reserve(seat())}>
              Send request
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy()}
              onClick={() => void reserve(13)}>
              Try 13
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy()}
              onClick={() => {
                send = undefined
                book([2, 5, 8, 11])
                choose(7)
                tick(0)
              }}>
              Reset
            </Button>
          </div>
        </div>
      </div>
      <Route
        pulse={result() ? rev() : 0}
        points={[
          { title: 'Fetch adapter', icon: 'screen', detail: 'JSON body' },
          {
            title: 'Schema',
            icon: 'check',
            detail: result()
              ? result()?.ran
                ? 'valid'
                : 'out of range'
              : '1 to 12',
          },
          {
            title: 'Handler',
            icon: 'server',
            detail: result()
              ? result()?.ran
                ? result()?.status === 201
                  ? 'ticket issued'
                  : 'already sold'
                : 'skipped'
              : 'reserve()',
            muted: result()?.ran === false,
          },
        ]}
        edges={['parse', result()?.ran === false ? 'stop' : 'call']}
        blocked={result()?.ran === false ? 1 : undefined}
      />
      <Feedback>
        <Show
          when={result()}
          fallback={
            failed()
              ? 'The local handler failed to load. Send another request to retry.'
              : busy()
                ? 'Sending…'
                : 'Striped seats are taken. Pick any seat and send the request, or try a number outside the row.'
          }>
          {(r) => (
            <>
              <b data-emphasis>{r().status}</b>{' '}
              <code>
                {r().ran ? r().body.replace(/\s+/g, ' ') : 'Invalid seat'}
              </code>{' '}
              ·{' '}
              {r().ran
                ? r().status === 201
                  ? 'Now send it again. The same number still passes validation.'
                  : 'The handler checked existing bookings and found this seat.'
                : 'The server rejected the number before asking about availability.'}
            </>
          )}
        </Show>
      </Feedback>
    </>
  )
}
export function Contract() {
  const [server, write] = createSignal<ContractField>('name')
  const [client, read] = createSignal<ContractField>('name')
  const [field, rename] = createSignal<ContractField>('name')
  const [checking, wait] = createSignal(false)
  const [report, set] = createSignal<ApiCheck>()
  let worker: Worker | undefined,
    revision = 0
  function check() {
    wait(true)
    set(undefined)
    revision++
    function error() {
      worker?.terminate()
      worker = undefined
      wait(false)
      set({
        revision,
        diagnostics: [],
        error: 'Could not start TypeScript. Try again.',
      })
    }
    try {
      if (!worker) {
        worker = new Worker(
          new URL(
            '../../../lib/demos/api-typecheck.worker.ts',
            import.meta.url
          ),
          { type: 'module' }
        )
        worker.onmessage = (event: MessageEvent<ApiCheck>) => {
          if (event.data.revision !== revision) return
          wait(false)
          set(event.data)
        }
        worker.onerror = error
      }
      const project = apiProject(field(), server())
      project['/profile.ts'] = apiProject(field(), client())['/profile.ts']
      worker.postMessage({ revision, project })
    } catch {
      error()
    }
  }
  onCleanup(() => worker?.terminate())
  return (
    <>
      <div class="fig-schema fig-paper">
        <div class="fig-row">
          <span class="fig-label">contract.ts · GET /profile</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              rename(field() === 'name' ? 'displayName' : 'name')
              check()
            }}>
            Rename to {field() === 'name' ? 'displayName' : 'name'}
          </Button>
        </div>
        <code>
          200: response.json&lt;{'{ '}
          <b data-emphasis>{field()}</b>: string {'}'}&gt;()
        </code>
      </div>
      <div class="fig-split fig-consumers">
        <For each={['server.ts', 'profile.ts']}>
          {(file, i) => {
            const key = file === 'profile.ts' ? client : server
            const issue = () =>
              report()?.diagnostics.find((d) => d.file === file)
            return (
              <div>
                <div class="fig-label">{file}</div>
                <pre>
                  {i() ? 'result.body.' : 'response(200, {\n  '}
                  <b classList={{ broken: !!issue() }}>{key()}</b>
                  {i() ? '.toUpperCase()' : ": 'Ada Lovelace'\n})"}
                </pre>
                <Show when={issue()}>
                  {(d) => (
                    <div class="fig-diagnostic">
                      TS{d().code} · {d().message}
                    </div>
                  )}
                </Show>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={key() === field()}
                  onClick={() => {
                    ;(i() ? read : write)(field())
                    check()
                  }}>
                  {key() === field()
                    ? 'Names match'
                    : 'Update ' + (i() ? 'client' : 'handler')}
                </Button>
              </div>
            )
          }}
        </For>
      </div>
      <Feedback>
        {checking()
          ? 'Checking all three files in TypeScript…'
          : report()?.error ||
            (!report()
              ? 'Rename the field, then fix one file at a time. TypeScript runs in your browser.'
              : report()?.diagnostics.length
                ? report()!.diagnostics.length +
                  ' remaining TypeScript ' +
                  (report()!.diagnostics.length === 1 ? 'error.' : 'errors.')
                : 'All three files compile. Only the property changed. The URL is still /profile.')}
      </Feedback>
    </>
  )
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
          edges={[client() ? 'encode' : 'send', server() ? 'decode' : 'read']}
        />
      </div>
      <div class="fig-code">
        <code>at: "2030-01-01T12:00:00.000Z"</code>
      </div>
      <Feedback>
        {mode() === 'Type only'
          ? 'TypeScript expects a string. Nothing checks the date at runtime.'
          : mode() === 'Schema'
            ? 'The schema checks the ISO format. Both sides still see a string.'
            : client()
              ? 'You can call getTime() at either end. The codec converts the Date before sending JSON and rebuilds it on receipt.'
              : 'Only the handler can call getTime(). The server converts the incoming string and sends a string back.'}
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

export function QueryKey(props: { library: 'swr' | 'query' }) {
  const levels = ['Prefix', 'Router', 'Route', 'Input'] as const
  const [level, setLevel] = createSignal<(typeof levels)[number]>('Input')
  const [user, choose] = createSignal('user-1')
  const index = () => levels.indexOf(level())
  const segments = () => [
    "'api'",
    "'users'",
    "'byId'",
    "{ params: { id: '" + user() + "' } }",
  ]
  const expression = () =>
    [props.library, 'users', 'byId'].slice(0, index() + 1).join('.') +
    '.queryKey(' +
    (index() === 3 ? segments()[3] : '') +
    ')'
  const notes = () =>
    [
      "The prefix names this cache. It won't appear in the request URL.",
      'All the users routes share these first two segments, including rename.',
      'Both profiles use the same route. Choose Input to see how the cache distinguishes them.',
      'A different ID changes the last segment. The cache can keep both profiles even though the same function loaded them.',
    ][index()]
  return (
    <>
      <div class="fig-row">
        <Choice
          label="Build a key through"
          values={levels}
          value={level()}
          choose={setLevel}
        />
        <Choice
          label="Profile"
          values={['user-1', 'user-2']}
          value={user()}
          choose={choose}
          disabled={index() !== 3}
        />
      </div>
      <div class="fig-paper p-4">
        <code>{expression()}</code>
        <div class="fig-segments">
          <samp>[</samp>
          <For each={segments().slice(0, index() + 1)}>
            {(item, i) => (
              <samp classList={{ 'fig-match': i() === index() }}>
                {item}
                {i() === index() ? '' : ','}
              </samp>
            )}
          </For>
          <samp>]</samp>
        </div>
      </div>
      <Feedback>{notes()}</Feedback>
    </>
  )
}
