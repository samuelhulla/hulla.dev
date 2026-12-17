import { createSignal, createMemo, For, Index, Show } from 'solid-js'
import { err, ok, type Result } from '@hulla/control'
import { flag, option, parser, positional } from '@hulla/args'
import { z } from 'zod'
import { EditInput, SampleCode, ResultText } from './Comparison'
import { Choice, Feedback } from './Parts'

export function Branch() {
  const [id, pick] = createSignal('Found')
  const trace = createMemo(() => {
    const calls: string[] = []
    const found: Result<{ name: string }, Error> =
      id() === 'Found' ? ok({ name: ' Sam ' }) : err(new Error('Unknown ID'))
    const result = found
      .map((user) => {
        calls.push('map')
        return user.name.trim()
      })
      .mapErr((error) => {
        calls.push('mapErr')
        return 'User 2: ' + error.message
      })
    return {
      calls,
      value: result.match(
        (value) => 'Ok("' + value + '")',
        (reason) => 'Err("' + reason + '")'
      ),
    }
  })
  return (
    <>
      <div class="fig-row">
        <Choice
          values={['Found', 'Missing']}
          value={id()}
          choose={pick}
          label="Look up a user"
        />
        <code>findUser({id() === 'Found' ? 1 : 2})</code>
      </div>
      <SampleCode
        label="Transform the lookup"
        code={`const id = ${id() === 'Found' ? 1 : 2}
findUser(id)
  .map(user => user.name.trim())
  .mapErr(error => 'User ' + id + ': ' + error.message)`}
      />
      <div class="fig-fork fig-paper">
        <For each={['map', 'mapErr']}>
          {(call, i) => (
            <div data-run={trace().calls.includes(call)}>
              <small class="fig-label">
                {trace().calls.includes(call) ? 'Called' : 'Skipped'}
              </small>
              <code>{i() ? '.mapErr(explain)' : '.map(trimName)'}</code>
            </div>
          )}
        </For>
      </div>
      <div class="fig-code">
        <samp>
          <ResultText value={trace().value} />
        </samp>
      </div>
      <Feedback>
        {id() === 'Found'
          ? 'The lookup succeeded. map trims the name and mapErr passes that success through.'
          : 'The lookup failed. map never touches the missing user. mapErr changes the message and keeps the error branch.'}
      </Feedback>
    </>
  )
}
const copy = parser({
  name: 'copy',
  arguments: [
    positional({ name: 'source' }),
    option({ name: 'output' }),
    flag({ name: 'quiet' }),
  ],
  settings: { caseSensitive: true },
})
const serve = parser({
  name: 'serve',
  arguments: [
    option({ name: 'port', schema: z.coerce.number().int().min(1).max(65535) }),
  ],
})
export function Arguments() {
  const [text, edit] = createSignal('draft.txt --output final.txt -q')
  const parsed = createMemo(() => {
    try {
      const { source, output, quiet } = copy.parse(
        text().trim() ? text().trim().split(/\s+/) : []
      ).arguments
      return {
        tokens: [
          ['positional', 'source', source],
          ['option', 'output', output],
          ['flag', 'quiet', quiet],
        ] as const,
      }
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Could not parse the input.',
      }
    }
  })
  return (
    <>
      <EditInput
        label="Arguments after copy"
        value={text()}
        edit={edit}
        samples={{
          'All three': 'draft.txt --output final.txt -q',
          'Inline value': 'draft.txt --output=copy.txt',
          'Source only': 'draft.txt',
        }}
      />
      <SampleCode
        label="Parser declarations"
        code={`const copy = parser({
  name: 'copy',
  arguments: [
    positional({ name: 'source' }),
    option({ name: 'output' }),
    flag({ name: 'quiet' }),
  ],
  settings: { caseSensitive: true },
})
copy.parse(${JSON.stringify(text().trim() ? text().trim().split(/\s+/) : [])})`}
      />
      <Show
        when={parsed().tokens}
        fallback={<Feedback>{parsed().error}</Feedback>}>
        {(tokens) => (
          <div class="fig-stack">
            <Index each={tokens()}>
              {(entry) => (
                <div>
                  <code data-blue>
                    {entry()[0]} · {entry()[1]}
                  </code>
                  <samp>
                    {entry()[2].detected ? entry()[2].raw : 'omitted'}
                  </samp>
                  <code data-good>
                    → <ResultText value={String(entry()[2].value)} />
                  </code>
                </div>
              )}
            </Index>
          </div>
        )}
      </Show>
      <Feedback>
        The middle column shows the words consumed by each declaration. An
        omitted flag becomes false, while an omitted option has no value. This
        example splits on whitespace and never copies a file.
      </Feedback>
    </>
  )
}
export function Port() {
  const [option, set] = createSignal('--port 8080')
  const result = createMemo(() => {
    try {
      const arg = serve.parse(option() === 'Omit' ? [] : option().split(' '))
        .arguments.port
      return {
        detected: String(arg.detected),
        value: String(arg.value),
        message:
          arg.detected && arg.value === undefined
            ? 'Supply a value after --port='
            : 'Port ' + (arg.value ?? 3000),
      }
    } catch {
      return {
        detected: 'parse failed',
        value: 'ParserError',
        message:
          'Zod rejected the input. The program stops before choosing a fallback.',
      }
    }
  })
  return (
    <>
      <Choice
        values={['--port 8080', 'Omit', '--port nope', '--port=']}
        value={option()}
        choose={set}
        label="Port input"
      />
      <div class="fig-code">
        <code>$ bun src/cli.ts {option() === 'Omit' ? '' : option()}</code>
      </div>
      <div class="fig-split fig-ledger">
        <div>
          <span class="fig-label">detected</span>
          <samp>{result().detected}</samp>
        </div>
        <div>
          <span class="fig-label">value</span>
          <samp>{result().value}</samp>
        </div>
      </div>
      <Feedback>{result().message}</Feedback>
    </>
  )
}
export function Cache() {
  const [state, choose] = createSignal('Branch moved')
  const hit = () => state() !== 'Empty cache'
  const head = () => (state() === 'Branch moved' ? 'b72' : 'a31')
  const downloads = (policy: string) =>
    !hit() || policy === 'always' || (policy === 'commit' && head() !== 'a31')
  return (
    <>
      <Choice
        label="Snapshot available"
        values={['Unchanged', 'Branch moved', 'Empty cache']}
        choose={choose}
        value={state()}
      />
      <div class="fig-row">
        <code>Cached · {hit() ? 'a31' : 'empty'}</code>
        <code>Remote main · {head()}</code>
      </div>
      <div class="fig-stack" aria-live="polite">
        <For each={['never', 'commit', 'always']}>
          {(policy) => (
            <div>
              <code>update: '{policy}'</code>
              <span class="cache-transfer" data-download={downloads(policy)}>
                {policy === 'commit' && hit() ? 'Check SHA → ' : ''}
                {downloads(policy) ? '↓ Download' : '↻ Reuse'}
              </span>
              <samp data-blue>
                Copy <ResultText value={downloads(policy) ? head() : 'a31'} />
              </samp>
            </div>
          )}
        </For>
      </div>
      <Feedback>
        {!hit()
          ? 'An empty cache requires a download even with never. This option cannot guarantee offline operation.'
          : head() === 'a31'
            ? 'Only always downloads the archive again. The commit check still contacts the remote.'
            : 'The simulation starts with the same snapshot for all three calls. Only never copies the older revision.'}
      </Feedback>
    </>
  )
}
