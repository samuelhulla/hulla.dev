import { createSignal, onMount, onCleanup, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import type { kitchen, OrderQuery } from '@/lib/demos/orders'
import { createExampleChecker } from './check-example'
import DemoEditor from './DemoEditor'

type Store = Awaited<ReturnType<typeof kitchen>>
type Row = Awaited<ReturnType<Store['read']>>[number]
const initial = `db.select('orders')
  .where({ baked: false })
  .orderBy('number', 'asc')
  .limit(10)`
export default function DatabasePlayground() {
  const [source, write] = createSignal(initial)
  const [rows, read] = createSignal<readonly Row[]>([])
  const [live, show] = createSignal<readonly Row[]>([])
  const [paused, pause] = createSignal(false)
  const [busy, working] = createSignal(true)
  const [error, fail] = createSignal(false)
  const [revision, tick] = createSignal(0)
  const [message, tell] = createSignal('Opening SQLite…')
  const [changed, highlight] = createSignal<number>()
  let store: Store | undefined
  let stop: (() => void) | undefined
  let disposed = false
  let config: OrderQuery = {
    where: { baked: false },
    order: 'number',
    direction: 'asc',
    limit: 10,
  }
  function subscribe() {
    const db = store
    if (!db || paused()) return
    stop?.()
    stop = db.filter.subscribe(config, (result) => {
      if (result.status === 'error')
        tell('The subscription failed. Edit the query to retry.')
      if (result.status === 'success' && result.data) {
        show(result.data)
        tick((n) => n + 1)
      }
    })
  }
  const { check, checking, result } = createExampleChecker((query) => {
    config = query
    subscribe()
  })
  function change(value: string) {
    write(value)
    check({ query: value })
  }
  async function start() {
    working(true)
    fail(false)
    try {
      const db = await (await import('@/lib/demos/orders')).kitchen()
      if (disposed) {
        await db.close()
        return
      }
      store = db
      read(await db.read())
      if (disposed) return
      subscribe()
      tell('Edit an item in SQLite or mark an order as baked in the app.')
    } catch {
      fail(true)
      tell('Couldn’t open SQLite. Check that WebAssembly is available.')
    } finally {
      working(false)
    }
  }
  async function mutate(
    action: 'insert' | 'rollback' | 'toggle' | 'rename' | 'bake',
    row?: Row,
    item?: string
  ) {
    const db = store
    if (!db || busy()) return
    working(true)
    const number = row?.number ?? 41 + rows().length
    try {
      let after: readonly Row[]
      if (row) {
        if (action === 'bake') after = await db.bake(row.id)
        else
          after = await db.edit(
            row.id,
            item !== undefined ? { item } : { baked: !row.baked }
          )
      } else
        after = await db.place({
          number,
          item: ['Sourdough', 'Rye loaf', 'Brioche', 'Baguette'][
            rows().length % 4
          ]!,
          cancel: action === 'rollback',
        })
      read(after)
      highlight(number)
      tell(
        (action === 'bake'
          ? 'App → SQLite · bake(' + number + ')'
          : row
            ? 'SQLite · Updated #' + number
            : 'App → SQLite · Inserted #' + number) +
          (paused() ? '. Subscription paused.' : '')
      )
    } catch (e) {
      tell(
        action === 'rollback' && String(e).includes('Cancel order')
          ? 'The mutation threw after the insert. SQLite rolled back the transaction.'
          : 'The write failed. Try again.'
      )
    } finally {
      working(false)
    }
  }
  onMount(() => {
    void start()
  })
  onCleanup(() => {
    disposed = true
    stop?.()
    void store?.close()
  })
  return (
    <div data-demo="db" class="demo-workspace lab">
      <div class="lab-actions">
        <strong>Live query</strong>
        <Button size="sm" variant="ghost" onClick={() => change(initial)}>
          Waiting
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => change(initial.replace('false', 'true'))}>
          Baked
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => change("db.select('orders').orderBy('item')")}>
          All by name
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => change(initial.replace('false', "'false'"))}>
          Type error
        </Button>
      </div>
      <DemoEditor
        compact
        filename="queue.ts"
        label="Edit orders query"
        value={source()}
        onChange={change}
        diagnostics={result()?.diagnostics}
      />
      <div class="lab-status" role="status">
        {checking()
          ? 'Checking query…'
          : (result()?.error ??
            result()?.diagnostics[0]?.message ??
            'Filter by number, item or baked. Use literal values with where, orderBy and limit.')}
        <Show when={result()?.diagnostics.length || result()?.error}>
          {' '}
          Showing the last valid query.
        </Show>
      </div>
      <div class="bench-shell">
        <div class="bench-pair">
          <section>
            <div class="bench-label">
              <strong>SQLite</strong>
              <span>orders · {rows().length}</span>
            </div>
            <div class="bench-scroll">
              <table class="db-grid">
                <thead>
                  <tr>
                    <th>№</th>
                    <th>item</th>
                    <th>baked</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={rows()}>
                    {(row) => (
                      <tr data-changed={changed() === row.number}>
                        <td>{row.number}</td>
                        <td>
                          <Input
                            class="w-full min-w-0 text-sm"
                            aria-label={'Item ' + row.number}
                            value={row.item}
                            disabled={busy()}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape')
                                e.currentTarget.value = row.item
                              if (e.key === 'Enter' || e.key === 'Escape')
                                e.currentTarget.blur()
                            }}
                            onChange={(e) => {
                              const item = e.currentTarget.value.trim()
                              e.currentTarget.value = row.item
                              if (item && item !== row.item)
                                void mutate('rename', row, item)
                            }}
                          />
                        </td>
                        <td>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={'Toggle baked for ' + row.number}
                            aria-pressed={row.baked}
                            disabled={busy()}
                            onClick={() => mutate('toggle', row)}>
                            {String(row.baked)}
                          </Button>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <div class="bench-label">
              <strong>Kitchen app</strong>
              <span classList={{ 'text-success': !paused() }}>
                {paused() ? 'Paused' : '● Result ' + revision()}
              </span>
            </div>
            <div class="bench-scroll" aria-live="polite">
              <For
                each={live()}
                fallback={
                  <span>{busy() ? 'Loading…' : 'No matching orders'}</span>
                }>
                {(row) => (
                  <div
                    class="order-line"
                    data-changed={changed() === row.number}>
                    <span>#{row.number}</span>
                    <strong>{row.item}</strong>
                    <Show when={!row.baked} fallback={<span>✓ Baked</span>}>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy() || paused()}
                        onClick={() => mutate('bake', row)}
                        aria-label={'Bake order ' + row.number}>
                        Bake
                      </Button>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </section>
        </div>
        <div class="lab-actions px-4">
          <Button
            size="sm"
            disabled={busy() || error()}
            onClick={() => mutate('insert')}>
            + Add order
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy() || error()}
            onClick={() => mutate('rollback')}>
            Insert & roll back
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy() || error()}
            onClick={() => {
              stop?.()
              pause(!paused())
              if (!paused()) subscribe()
              tell(
                paused()
                  ? 'Only the table will update while the subscription is paused.'
                  : 'Reading the latest result.'
              )
            }}>
            {paused() ? 'Resume query' : 'Pause query'}
          </Button>
        </div>
        <div class="bench-note" role="status">
          {message()}
          <Show when={error()}>
            <Button size="sm" onClick={start}>
              Retry
            </Button>
          </Show>
        </div>
      </div>
    </div>
  )
}
