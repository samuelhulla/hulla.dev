import { createSignal, createMemo, For, Show } from 'solid-js'
import { err, ok, type Result } from '@hulla/control'
import { flag, option, parser, positional } from '@hulla/args'
import { z } from 'zod'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Choice, Feedback, Route } from './Parts'

export function Branch() {
  const [id, pick] = createSignal('User 1')
  const trace = createMemo(() => {
    const calls: string[] = []
    const found: Result<{ name: string }, Error> =
      id() === 'User 1' ? ok({ name: ' Sam ' }) : err(new Error('Unknown ID'))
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
          values={['User 1', 'User 2']}
          value={id()}
          choose={pick}
          label="Look up a user"
        />
        <code>findUser({id() === 'User 1' ? 1 : 2})</code>
      </div>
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
        <samp>{trace().value}</samp>
      </div>
      <Feedback>
        {id() === 'User 1'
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
      <div class="fig-row">
        <code>copy</code>
        <Input
          aria-label="Arguments to copy"
          class="min-w-0 flex-1 font-mono"
          value={text()}
          onInput={(e) => edit(e.currentTarget.value)}
        />
      </div>
      <div class="fig-row-tools mb-3">
        <For
          each={[
            'draft.txt --output final.txt -q',
            'draft.txt --output=copy.txt',
            'draft.txt',
          ]}>
          {(v, i) => (
            <Button size="sm" variant="outline" onClick={() => edit(v)}>
              {['All three', 'Inline value', 'Source only'][i()]}
            </Button>
          )}
        </For>
      </div>
      <Show
        when={parsed().tokens}
        fallback={<Feedback>{parsed().error}</Feedback>}>
        {(tokens) => (
          <div class="fig-stack">
            <For each={tokens()}>
              {([kind, name, argument]) => (
                <div>
                  <code data-blue>
                    {kind}('{name}')
                  </code>
                  <samp>{argument.detected ? argument.raw : 'omitted'}</samp>
                  <code data-good>→ {String(argument.value)}</code>
                </div>
              )}
            </For>
          </div>
        )}
      </Show>
      <Feedback>
        Each space starts a new token in this example. The parser reads the
        arguments here without copying a file.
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
  const [policy, set] = createSignal('commit')
  const [state, choose] = createSignal('Branch moved')
  const hit = () => state() !== 'Empty cache'
  const refresh = () =>
    !hit() ||
    policy() === 'always' ||
    (policy() === 'commit' && state() === 'Branch moved')
  const head = () => (state() === 'Branch moved' ? 'b72' : 'a31')
  const check = () => policy() === 'commit' && hit()
  return (
    <>
      <div class="fig-row">
        <Choice
          label="Previously cached branch"
          values={['Unchanged', 'Branch moved', 'Empty cache']}
          choose={choose}
          value={state()}
        />
        <code>update: '{policy()}'</code>
      </div>
      <Route
        points={[
          {
            title: 'Remote',
            detail: 'main · ' + head(),
            icon: 'server',
            muted: !check() && !refresh(),
          },
          {
            title: 'Cache',
            icon: 'folder',
            detail: refresh()
              ? (hit() ? 'replace · ' : 'save · ') + head()
              : 'reuse · a31',
          },
          {
            title: 'Output',
            icon: 'file',
            detail: 'copy · ' + (refresh() ? head() : 'a31'),
          },
        ]}
        edges={[refresh() ? 'download' : check() ? 'check' : '', 'copy']}
      />
      <div class="fig-row">
        <Choice
          label="Update policy"
          values={['commit', 'always', 'never']}
          value={policy()}
          choose={set}
        />
        <samp>{refresh() ? '1 download' : '0 downloads'}</samp>
      </div>
      <Feedback>
        {!hit()
          ? 'No snapshot exists. All three policies need the network for this first download.'
          : policy() === 'always'
            ? 'The old snapshot is ignored. Even an unchanged branch downloads again.'
            : policy() === 'never'
              ? 'The saved snapshot of main is copied without checking whether the branch moved.'
              : refresh()
                ? 'The remote commit differs from a31. The cache and the new copy both use b72.'
                : 'Checking main returned a31, so the existing files can be reused.'}
      </Feedback>
    </>
  )
}
