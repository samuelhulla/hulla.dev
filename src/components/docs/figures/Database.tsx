import { createSignal, onMount, onCleanup, For, Show } from 'solid-js'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { Choice, Feedback, Route } from './Parts'
import type { kitchen } from '@/lib/demos/orders'

type Store = Awaited<ReturnType<typeof kitchen>>
type Order = Awaited<ReturnType<Store['read']>>[number]
export function Live() {
  const [snapshot, show] = createSignal<readonly Order[]>([])
  const [rows, read] = createSignal<readonly Order[]>([])
  const [version, tick] = createSignal(0)
  const [watching, watch] = createSignal(false)
  const [busy, work] = createSignal(true)
  const [message, tell] = createSignal(
    'Opening a temporary SQLite database in this tab…'
  )
  const [ready, setReady] = createSignal(false)
  const [failed, fail] = createSignal(false)
  let db: Store | undefined,
    stop: (() => void) | undefined,
    closed = false
  const connect = () => {
    if (!db) return
    watch(true)
    stop = db.queue.subscribe((s) => {
      if (closed) return
      if (s.status === 'success' && s.data) {
        show(s.data)
        tick((n) => n + 1)
      }
      if (s.status === 'error')
        tell(
          'Reading the queue failed. Stop and restart the subscription to try again.'
        )
    })
  }
  async function start() {
    work(true)
    fail(false)
    try {
      db = await (await import('@/lib/demos/orders')).kitchen()
      if (closed) {
        await db.close()
        return
      }
      read(await db.read())
      if (closed) return
      connect()
      setReady(true)
      tell(
        'The query selects orders with baked: false. Finish an order and compare the stored rows with the new result.'
      )
    } catch {
      fail(true)
      tell(
        'SQLite could not open. Check that the browser can load WebAssembly.'
      )
    } finally {
      work(false)
    }
  }
  onMount(() => {
    void start()
  })
  onCleanup(() => {
    closed = true
    stop?.()
    void db?.close()
  })
  async function change(action: 'bake' | 'cancel' | 'add') {
    if (!db || busy()) return
    const next = rows().find((o) => !o.baked)
    const number = 41 + rows().length
    work(true)
    try {
      if (action === 'bake' && next) {
        read(await db.bake(next.id))
        tell(
          'Order ' +
            next.number +
            ' is still in SQLite. It no longer matches the filter.' +
            (!watching()
              ? ' The last result stays on screen until you subscribe again.'
              : '')
        )
      } else {
        read(
          await db.place({
            item: ['Focaccia', 'Rye loaf', 'Brioche', 'Baguette'][number % 4]!,
            number,
            cancel: action === 'cancel',
          })
        )
        tell(
          watching()
            ? 'The mutation committed. The callback receives the whole queue, including earlier orders still waiting.'
            : 'The write committed while the subscription was stopped. Subscribe again to read the current queue.'
        )
      }
    } catch (e) {
      tell(
        String(e).includes('Cancel order')
          ? 'The mutation threw after inserting the row. SQLite rolled back the write, so there’s no new order to deliver.'
          : 'The write failed. Try another operation.'
      )
    } finally {
      work(false)
    }
  }
  return (
    <>
      <Route
        points={[
          { title: 'Order desk', icon: 'screen', detail: 'mutation' },
          {
            title: 'SQLite',
            icon: 'database',
            detail: ready() ? rows().length + ' stored' : '…',
          },
          {
            title: 'Kitchen',
            icon: 'screen',
            detail: watching() ? 'snapshot ' + version() : 'stopped',
            muted: !watching(),
          },
        ]}
        edges={['write', watching() ? 'result' : 'off']}
        blocked={watching() ? undefined : 1}
        pulse={version()}
      />
      <div class="fig-row">
        <div class="fig-row-tools">
          <Button
            size="sm"
            disabled={busy() || !rows().some((o) => !o.baked)}
            onClick={() => void change('bake')}>
            Finish next
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!ready() || busy() || rows().length >= 16}
            onClick={() => void change('add')}>
            Add order
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!ready() || busy()}
            onClick={() => void change('cancel')}>
            Roll back
          </Button>
        </div>
        <Show
          when={ready()}
          fallback={
            failed() && (
              <Button size="sm" onClick={() => void start()}>
                Retry
              </Button>
            )
          }>
          <Button
            variant="outline"
            size="sm"
            disabled={busy()}
            onClick={() => {
              if (watching()) {
                stop?.()
                stop = undefined
                watch(false)
                tell(
                  'stop() removed the listener. Change the orders to see what the kitchen misses.'
                )
              } else {
                connect()
                tell(
                  'A new subscription reads the current result. It doesn’t replay every missed edit.'
                )
              }
            }}>
            {watching() ? 'Stop listening' : 'Subscribe again'}
          </Button>
        </Show>
      </div>
      <div class="fig-split fig-ledger">
        <div>
          <code>db.select('orders')</code>
          <For each={rows()}>
            {(order) => (
              <div>
                <samp>#{order.number}</samp>
                {order.item}
                <small>{order.baked ? 'baked' : 'waiting'}</small>
              </div>
            )}
          </For>
        </div>
        <div>
          <code>{watching() ? 'queue.subscribe(render)' : 'stop()'}</code>
          <For
            each={snapshot()}
            fallback={ready() && version() > 0 && <div>All caught up</div>}>
            {(order) => (
              <div>
                <samp>#{order.number}</samp>
                {order.item}
              </div>
            )}
          </For>
        </div>
      </div>
      <Feedback>
        {message()}{' '}
        {rows().length >= 16 ? 'Reload to start a fresh batch.' : ''}
      </Feedback>
    </>
  )
}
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
  const [stage, set] = createSignal(0)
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
            set(0)
          }}
        />
        <Button size="sm" onClick={() => set((s) => (s + 1) % 4)}>
          {
            [
              'Check the first task',
              'Save the second task',
              'Resolve the first write',
              'Start over',
            ][stage()]
          }
        </Button>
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
          ? 'Pick how the first write will end. Step through two overlapping edits.'
          : stage() === 1
            ? 'The browser draws the first checkmark before the server replies.'
            : stage() === 2
              ? 'The second task is now confirmed. The first checkmark is still a prediction.'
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
  const [mode, set] = createSignal('Live query')
  const [step, advance] = createSignal(0)
  const disk = () => mode() === 'SQLite replica'
  const online = () => !step() || step() === 3
  return (
    <>
      <Choice
        label="Device storage"
        values={['Live query', 'SQLite replica']}
        value={mode()}
        choose={set}
      />
      <div class="mt-3">
        <Route
          points={[
            { title: 'Dispatcher', detail: '3 jobs assigned', icon: 'screen' },
            {
              title: 'PostgreSQL',
              detail: online() ? 'available' : 'unreachable',
              icon: 'database',
            },
            {
              title: 'Technician',
              detail:
                step() === 2 && !disk()
                  ? 'no result'
                  : disk()
                    ? '3 on disk'
                    : '3 in memory',
              icon: 'phone',
            },
          ]}
          pulse={online() ? step() : 0}
          edges={['assign', online() ? 'sync' : 'offline']}
          blocked={online() ? undefined : 1}
        />
      </div>
      <div class="fig-row">
        <code>
          {
            [
              'Initial download',
              'No signal',
              'Reopened offline',
              'Reconnected',
            ][step()]
          }
        </code>
        <Button size="sm" onClick={() => advance((s) => (s + 1) % 4)}>
          {['Go offline', 'Restart the app', 'Reconnect', 'Start over'][step()]}
        </Button>
      </div>
      <Feedback>
        {step() === 0
          ? 'Both devices are online. The technician has loaded the three jobs.'
          : step() === 1
            ? 'The open screen can still show the last result. Restart the app to test what survives.'
            : step() === 2
              ? disk()
                ? 'The replica can read previously downloaded rows from the local file. It cannot fetch new assignments yet.'
                : 'A browser subscription loses its in-memory result on restart. Switch to a SQLite replica to compare.'
              : 'The service can check access again and send the current assignments.'}
      </Feedback>
    </>
  )
}

export function Service() {
  const [step, go] = createSignal(0)
  const [outcome, set] = createSignal('Commit')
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
          choose={(v) => {
            set(v)
            go(0)
          }}
        />
        <span class="fig-label">
          {step() + 1} / 6 · {event()[0]}
        </span>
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
          onClick={() => go((s) => s - 1)}>
          Back
        </Button>
        <Button size="sm" onClick={() => go((s) => (s + 1) % events().length)}>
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
