import { createSignal, onMount, onCleanup, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import type { kitchen } from '@/lib/demos/orders'

type Store = Awaited<ReturnType<typeof kitchen>>
type Row = Awaited<ReturnType<Store['read']>>[number]
export default function DatabasePlayground() {
  const [rows, read] = createSignal<readonly Row[]>([])
  const [live, show] = createSignal<readonly Row[]>([])
  const [paused, pause] = createSignal(false)
  const [busy, working] = createSignal(true)
  const [message, tell] = createSignal('Opening SQLite in this tab…')
  const [error, fail] = createSignal(false)
  const [revision, tick] = createSignal(0)
  let store: Store | undefined
  let stop: (() => void) | undefined
  let disposed = false
  const watch = (db: Store) => {
    pause(false)
    stop = db.queue.subscribe((result) => {
      if (result.status === 'error') {
        tell('Couldn’t read the queue. Try subscribing again.')
        return
      }
      if (result.status === 'success' && result.data) {
        show(result.data)
        tick((n) => n + 1)
      }
    })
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
      watch(db)
      tell(
        'Bake a loaf to remove it from the live query. Its row stays in SQLite.'
      )
    } catch {
      fail(true)
      tell(
        'SQLite couldn’t open. Check that WebAssembly is available and retry.'
      )
    } finally {
      working(false)
    }
  }
  async function change(action: 'place' | 'bake' | 'rollback', row?: Row) {
    const db = store
    if (!db || busy()) return
    working(true)
    const number = 41 + rows().length
    try {
      const after = row
        ? await db.bake(row.id)
        : await db.place({
            number,
            item: ['Sourdough', 'Rye loaf', 'Brioche', 'Baguette'][
              rows().length % 4
            ]!,
            cancel: action === 'rollback',
          })
      read(after)
      tell(
        (row
          ? 'bake(' + row.number + ') set baked to true.'
          : 'place(' + number + ') inserted a row.') +
          (paused()
            ? ' The last result stays on screen until you subscribe again.'
            : '')
      )
    } catch (e) {
      tell(
        action === 'rollback' && String(e).includes('Cancel order')
          ? 'The mutation threw after insert. SQLite rolled it back, so no order was added.'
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
    <div data-demo="db" class="bench-shell">
      <div class="bench-rail">
        <div class="flex flex-wrap items-center gap-2">
          <Button disabled={busy() || error()} onClick={() => change('place')}>
            + Add order
          </Button>
          <Button
            variant="outline"
            disabled={busy() || error()}
            onClick={() => change('rollback')}>
            Insert & roll back
          </Button>
        </div>
        <Button
          variant="secondary"
          disabled={busy() || error()}
          onClick={() => {
            if (!store) return
            if (paused()) {
              watch(store)
              tell('Subscribed again. The query reads the current orders.')
            } else {
              stop?.()
              pause(true)
              tell('Unsubscribed. Try adding an order now.')
            }
          }}>
          {paused() ? 'Resume query' : 'Pause query'}
        </Button>
      </div>
      <div class="bench-pair">
        <section>
          <div class="bench-label">
            <strong>SQLite</strong>
            <span>{rows().length} rows</span>
          </div>
          <div class="bench-line">db.select('orders')</div>
          <div class="bench-scroll">
            <For each={[...rows()].reverse()}>
              {(row) => (
                <div class="order-line">
                  <span>#{row.number}</span>
                  <strong>{row.item}</strong>
                  <Show
                    when={!row.baked}
                    fallback={<span class="text-success">✓ Baked</span>}>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy()}
                      onClick={() => change('bake', row)}
                      aria-label={'Bake order ' + row.number}>
                      Bake
                    </Button>
                  </Show>
                </div>
              )}
            </For>
          </div>
        </section>
        <section>
          <div class="bench-label">
            <strong>Live query</strong>
            <span classList={{ 'text-success': !paused() }}>
              {paused() ? 'Paused' : '● Snapshot ' + revision()}
            </span>
          </div>
          <div class="bench-line">.where({'{ baked: false }'})</div>
          <div class="bench-scroll" aria-live="polite">
            <For
              each={[...live()].reverse()}
              fallback={
                <span class="text-sm">
                  {busy() ? 'Loading…' : 'All caught up'}
                </span>
              }>
              {(row) => (
                <div class="order-line">
                  <span>#{row.number}</span>
                  <strong>{row.item}</strong>
                  <span>Waiting</span>
                </div>
              )}
            </For>
          </div>
        </section>
      </div>
      <div class="bench-note" role="status">
        {message()}{' '}
        <Show when={error()}>
          <Button size="sm" onClick={start}>
            Retry
          </Button>
        </Show>
      </div>
    </div>
  )
}
