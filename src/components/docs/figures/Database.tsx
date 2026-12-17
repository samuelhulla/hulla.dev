import { createSignal, For, Show, onCleanup } from 'solid-js'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { Choice, Feedback, Route } from './Parts'
import '@/styles/playgrounds.css'

export function Ranges() {
  const [change, set] = createSignal('Original')
  const left = () =>
    change() === 'Insert AA'
      ? ['A', 'AA', 'B']
      : change() === 'Delete B'
        ? ['A']
        : change() === 'Rename A to CC'
          ? ['B']
          : ['A', 'B']
  const right = () =>
    change() === 'Rename A to CC' ? ['C', 'CC', 'D'] : ['C', 'D']
  return (
    <>
      <Choice
        values={['Original', 'Insert AA', 'Delete B', 'Rename A to CC']}
        value={change()}
        choose={set}
        label="Edit a sorted title"
      />
      <div class="fig-split fig-ranges fig-paper">
        <For each={[left, right]}>
          {(rows, i) => (
            <div>
              <span class="fig-label">
                {i() ? 'After B through D' : 'Through B'}
              </span>
              <div class="fig-tiles">
                <For each={rows()}>
                  {(value) => (
                    <b classList={{ changed: value.length === 2 }}>{value}</b>
                  )}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
      <Feedback>
        {change() === 'Original'
          ? 'The first two requests returned two titles each. B and D are the original page boundaries.'
          : change() === 'Delete B'
            ? 'The first page shrinks to one row. C stays on page two, even though B is gone.'
            : change() === 'Insert AA'
              ? 'AA sorts before B. The first page now has three rows, and C still starts the next page.'
              : 'The same row now sorts between C and D. Both pages refresh together.'}
      </Feedback>
    </>
  )
}
export function Prediction() {
  const [stage, set] = createSignal(2)
  const stages = [
    'Before edits',
    'First pending',
    'Second saved',
    'First resolved',
  ]
  const [outcome, choose] = createSignal('Reject')
  const pending = () => stage() === 1 || stage() === 2
  const confirmed = () => stage() === 3 && outcome() === 'Commit'
  const signedOut = () => stage() === 3 && outcome() === 'Sign out'
  return (
    <>
      <div class="fig-row">
        <Choice
          label="First write outcome"
          values={['Reject', 'Commit', 'Disconnect', 'Sign out']}
          value={outcome()}
          choose={(v) => {
            choose(v)
            set(3)
          }}
          showLabel
        />
      </div>
      <div class="mb-4">
        <Choice
          label="Concurrent writes"
          values={stages}
          value={stages[stage()]}
          choose={(v) => set(stages.indexOf(v))}
        />
      </div>
      <div class="fig-split fig-ledger">
        <For each={['Last confirmed', 'What you see']}>
          {(label, i) => (
            <div>
              <span class="fig-label">{label}</span>
              <Show when={!signedOut()} fallback={<div>Signed out</div>}>
                <div>
                  <samp data-good>
                    {confirmed() || (i() && pending()) ? '☑' : '☐'}
                  </samp>
                  Pack prints
                  {Boolean(i() && pending()) && <small>predicted</small>}
                </div>
                <div>
                  <samp data-good>{stage() >= 2 ? '☑' : '☐'}</samp>Print labels
                </div>
              </Show>
            </div>
          )}
        </For>
      </div>
      <Feedback>
        {stage() === 0
          ? 'Neither task has been checked. The list still matches the last confirmed result.'
          : stage() === 1
            ? 'The browser draws the first checkmark before the server replies.'
            : stage() === 2
              ? 'The server has saved Print labels while Pack prints is pending. Choose an outcome for the first write to see which checkmark survives.'
              : outcome() === 'Commit'
                ? 'Once the query sees the first commit, the confirmed row replaces the prediction.'
                : outcome() === 'Reject'
                  ? 'Only the first checkmark disappears. Restoring the original list would have erased the second edit too.'
                  : signedOut()
                    ? 'Changing accounts clears both the cached result and the prediction.'
                    : 'The prediction disappears while the mutation handle checks whether the server committed. The second edit stays.'}
      </Feedback>
    </>
  )
}
export function Offline() {
  const [online, connect] = createSignal(false)
  const [server, write] = createSignal(3)
  const [disk, save] = createSignal(2)
  const [memory, cache] = createSignal(0)
  function sync() {
    cache(server())
    save(server())
  }
  return (
    <>
      <div class="sync-map fig-paper" data-online={online()}>
        <div class="sync-source">
          <strong>PostgreSQL</strong>
          <code>{server()} rows</code>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              write((n) => n + 1)
              if (online()) sync()
            }}>
            Insert row
          </Button>
        </div>
        <div class="sync-path">
          <span>{online() ? 'Connected' : 'Offline'}</span>
          <Show when={online()}>
            <For each={[server()]}>
              {() => (
                <div class="sync-delivery" aria-hidden="true">
                  <i />
                  <i />
                </div>
              )}
            </For>
          </Show>
        </div>
        <div class="sync-devices">
          <For each={['Live query', 'SQLite replica']}>
            {(title, i) => {
              const count = () => (i() ? disk() : memory())
              return (
                <div>
                  <strong>{title}</strong>
                  <div class="sync-data" aria-hidden="true">
                    <For
                      each={Array.from(
                        { length: Math.min(server(), 8) },
                        (_, i) => i
                      )}>
                      {(n) => <i data-present={n < count()} />}
                    </For>
                  </div>
                  <code>
                    {count()
                      ? count() + ' rows ' + (i() ? 'on disk' : 'in memory')
                      : 'No result'}
                  </code>
                </div>
              )
            }}
          </For>
        </div>
      </div>
      <div class="fig-row">
        <Button
          size="sm"
          onClick={() => {
            connect(!online())
            if (online()) sync()
          }}>
          {online() ? 'Go offline' : 'Reconnect'}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => cache(online() ? server() : 0)}>
          Restart app
        </Button>
      </div>
      <Feedback>
        {online()
          ? 'Both devices have the latest rows. Go offline and insert a row on the server to see when each device receives it.'
          : memory()
            ? 'Both screens still show the last result. Restart the app to clear the in-memory copy.'
            : 'The live query needs a connection to load its first result. SQLite can open the saved rows.'}{' '}
        {disk() < server() ? `${server() - disk()} new on the server.` : ''}
      </Feedback>
    </>
  )
}

export function Service() {
  const [step, go] = createSignal(3)
  const [outcome, set] = createSignal('Commit')
  const [playing, play] = createSignal(false)
  let timer: ReturnType<typeof setInterval> | undefined
  function stop() {
    clearInterval(timer)
    play(false)
  }
  function jump(index: number) {
    stop()
    go(index)
  }
  function replay() {
    if (playing()) return stop()
    go(0)
    play(true)
    timer = setInterval(() => {
      go((n) => Math.min(n + 1, 5))
      if (step() === 5) stop()
    }, 1850)
  }
  onCleanup(() => clearInterval(timer))
  const writes = () => outcome() === 'Commit'
  const saved = () => step() >= 3 && writes()
  const items = (changed: boolean) =>
    changed ? '["Call Sam", "Print maps"]' : '["Print maps"]'
  const events = () =>
    [
      [
        'Subscribe',
        'const stop = api.list.subscribe(render)',
        'The browser sends the query name to the service. Only the service needs PostgreSQL credentials.',
      ],
      [
        'Read',
        'ctx.db.select("tasks").orderBy("title")',
        'The service runs the query. PostgreSQL returns the rows that the handler is allowed to read.',
      ],
      [
        'Send snapshot',
        'render(snapshot.data)',
        'The browser displays the first result and keeps listening. A second user now submits a task.',
      ],
      [
        'Write',
        'api.create({ title: "Call Sam" })',
        writes()
          ? 'The mutation commits. The stored rows have changed, but the first browser still shows its earlier result.'
          : 'The mutation throws. PostgreSQL rolls back the insert and the original rows stay in place.',
      ],
      [
        'Refresh',
        writes()
          ? 'ctx.db.select("tasks").orderBy("title")'
          : '// Nothing to refresh',
        writes()
          ? 'The service checks the affected query again. This read happens on the server.'
          : 'The failed write left no committed change to send.',
      ],
      [
        'Deliver',
        writes() ? 'render(snapshot.data)' : '// No new snapshot',
        writes()
          ? 'The subscriber receives a replacement list containing both tasks. It didn’t submit a second request for the list.'
          : 'The subscriber keeps its original list. The caller that tried to add the task receives the error.',
      ],
    ] as const
  const event = () => events()[step()]!
  return (
    <>
      <div class="fig-row">
        <Choice
          values={['Commit', 'Roll back']}
          label="Mutation outcome"
          value={outcome()}
          showLabel
          choose={(v) => {
            stop()
            set(v)
            go(3)
          }}
        />
        <Button
          size="sm"
          variant="outline"
          aria-pressed={playing()}
          onClick={replay}>
          {playing() ? 'Stop playback' : 'Play exchange'}
        </Button>
      </div>
      <div class="mb-3">
        <Choice
          label="Query service events"
          values={events().map((e) => e[0])}
          value={event()[0]}
          choose={(v) => jump(events().findIndex((e) => e[0] === v))}
        />
      </div>
      <Route
        pulse={step() + 1}
        reverse={step() === 2 || step() === 5}
        blocked={step() > 3 && !writes() ? 0 : undefined}
        points={[
          {
            title: 'Browser',
            icon: 'screen',
            detail: step() === 3 ? 'second tab' : 'subscriber',
          },
          {
            title: 'Service',
            icon: 'server',
            detail: step() === 3 ? 'create()' : 'list()',
          },
          {
            title: 'PostgreSQL',
            icon: 'database',
            detail: saved() ? '2 rows' : '1 row',
          },
        ]}
        edges={
          [
            ['watch', ''],
            ['', 'read'],
            ['snapshot', 'rows'],
            ['submit', writes() ? 'insert' : 'abort'],
            ['', writes() ? 'read' : ''],
            writes() ? ['snapshot', 'rows'] : ['', ''],
          ][step()]!
        }
      />
      <div class="fig-split fig-ledger">
        <div>
          <span class="fig-label">First tab</span>
          <samp>
            {step() < 2 ? 'pending' : items(step() === 5 && writes())}
          </samp>
        </div>
        <div>
          <span class="fig-label">Committed rows</span>
          <samp>{items(saved())}</samp>
        </div>
      </div>
      <div class="fig-code">
        <code>{event()[1]}</code>
      </div>
      <Feedback>{event()[2]}</Feedback>
      <div class="fig-row pb-4">
        <Button
          variant="outline"
          size="sm"
          disabled={step() === 0}
          onClick={() => jump(step() - 1)}>
          Back
        </Button>
        <span class="fig-label">
          {step() + 1} / 6 · {event()[0]}
        </span>
        <Button size="sm" onClick={() => jump((step() + 1) % events().length)}>
          {step() === 5 ? 'Start over' : events()[step() + 1]?.[0] + ' →'}
        </Button>
      </div>
    </>
  )
}

export function Conflict() {
  const [version, advance] = createSignal(5)
  const [seen, review] = createSignal(4)
  const [draft, edit] = createSignal('North entrance')
  const [state, set] = createSignal<
    'deferred' | 'review' | 'rejected' | 'saved'
  >('deferred')
  const done = () => state() === 'saved' || state() === 'rejected'
  const title = () =>
    state() === 'saved'
      ? draft().trim()
      : version() === 5
        ? 'Gate B'
        : 'Gate B · after 10'
  function retry() {
    if (version() !== seen()) {
      set('deferred')
      return
    }
    advance((v) => v + 1)
    set('saved')
  }
  return (
    <>
      <div class="fig-split fig-paper">
        <div>
          <span class="fig-label">Alice’s phone · read v{seen()}</span>
          <Input
            aria-label="Alice’s proposed title"
            value={draft()}
            onInput={(e) => edit(e.currentTarget.value)}
            disabled={state() !== 'review'}
            maxLength={54}
          />
        </div>
        <div>
          <span class="fig-label">Server · v{version()}</span>
          <strong>{title()}</strong>
        </div>
      </div>
      <div class="fig-row">
        <Show
          when={!done()}
          fallback={
            <Button
              size="sm"
              onClick={() => {
                advance(5)
                review(4)
                edit('North entrance')
                set('deferred')
              }}>
              Start over
            </Button>
          }>
          <Show
            when={state() === 'review'}
            fallback={
              <Button
                size="sm"
                onClick={() => {
                  review(version())
                  set('review')
                }}>
                Review current version
              </Button>
            }>
            <Button size="sm" disabled={!draft().trim()} onClick={retry}>
              Retry with v{seen()}
            </Button>
            <Show when={version() === 5}>
              <Button size="sm" variant="outline" onClick={() => advance(6)}>
                Bob edits again
              </Button>
            </Show>
          </Show>
          <Button size="sm" variant="ghost" onClick={() => set('rejected')}>
            Discard Alice’s edit
          </Button>
        </Show>
      </div>
      <div class="fig-code">
        <code>
          {state() === 'rejected'
            ? "{ action: 'reject' }"
            : state() === 'deferred'
              ? "{ action: 'defer' }"
              : "{ action: 'retry', input: { id, title: " +
                JSON.stringify(draft().trim()) +
                ", version: '" +
                seen() +
                "' } }"}
        </code>
      </div>
      <Feedback>
        {state() === 'rejected'
          ? 'The queued write failed. The server kept Bob’s title.'
          : state() === 'saved'
            ? 'The versions matched. The server saved the revised title and incremented the version.'
            : state() === 'deferred'
              ? 'Alice sent v' +
                seen() +
                ', but the server has v' +
                version() +
                '. The app deferred the conflict. Her edit stays on the phone, even after a restart.'
              : seen() !== version()
                ? 'Bob saved another change after Alice read the task. Try sending her edit with the old version.'
                : 'Edit the draft to include both changes, then retry. You can also let Bob make another edit before the retry.'}
      </Feedback>
    </>
  )
}
