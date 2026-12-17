import { createSignal, onMount, onCleanup } from 'solid-js'
import type { kitchen } from '@/lib/demos/orders'
import { Button } from '@/components/button'
import { Compare, Side } from './Comparison'
import { Hint } from '@/components/site/ExampleControls'
import { Feedback } from './Parts'

type Store = Awaited<ReturnType<typeof kitchen>>
type Rows = Readonly<Awaited<ReturnType<Store['read']>>>

export default function ReadModes() {
  let store: Store | undefined
  let stop: (() => void) | undefined
  let disposed = false
  const [snapshot, read] = createSignal<Rows>()
  const [current, observe] = createSignal<Rows>()
  const [active, setActive] = createSignal(true)
  const [busy, work] = createSignal(true)
  const [error, warn] = createSignal('')
  const [saved, change] = createSignal(false)
  const [revision, tick] = createSignal(0)
  function watch() {
    if (!store) return
    setActive(true)
    stop = store.queue.subscribe((result) => {
      if (result.status === 'error')
        warn('Subscription failed. Reload to reconnect.')
      if (result.status === 'success' && result.data) {
        observe(result.data)
        tick((n) => n + 1)
      }
    })
  }
  onMount(async () => {
    try {
      const db = await (await import('@/lib/demos/orders')).kitchen()
      if (disposed) {
        await db.close()
        return
      }
      store = db
      read(await db.queue())
      if (!disposed) watch()
    } catch {
      warn('SQLite could not open. This comparison needs WebAssembly.')
    } finally {
      work(false)
    }
  })
  onCleanup(() => {
    disposed = true
    stop?.()
    void store?.close()
  })
  async function run(action: 'write' | 'read') {
    if (!store || busy()) return
    work(true)
    try {
      if (action === 'read') read(await store.queue())
      else {
        const first = (await store.read())[0]!
        await store.edit(first.id, { baked: !first.baked })
        change(!first.baked)
      }
    } catch {
      warn('The database operation failed. Reload to reset the orders.')
    } finally {
      work(false)
    }
  }
  const lines = (rows?: Rows) =>
    rows?.map((row) => '#' + row.number + '  ' + row.item).join('\n') ??
    'Waiting for SQLite…'
  const differs = () => lines(snapshot()) !== lines(current())
  return (
    <>
      <Hint>
        Both views read the same SQLite table. Mark order 41 as baked, then
        compare the saved result with the subscription before reading again.
      </Hint>
      <div class="fig-row">
        <code>Order 41 · baked = {String(saved())}</code>
        <Button
          disabled={busy() || !!error() || !current()}
          onClick={() => run('write')}>
          {saved() ? 'Reopen order 41' : 'Bake order 41'}
        </Button>
      </div>
      <Compare>
        <Side
          label="One read"
          code="const rows = await db.queue()"
          result={lines(snapshot())}>
          <Button
            size="sm"
            variant="outline"
            disabled={busy() || !!error()}
            onClick={() => run('read')}>
            Read again
          </Button>
        </Side>
        <Side
          label={
            active()
              ? 'Subscribed · result ' + revision()
              : 'Stopped · last result'
          }
          code={
            active()
              ? 'const stop = db.queue.subscribe(\n  ({ data }) => data && render(data)\n)'
              : 'stop()'
          }
          result={lines(current())}>
          <Button
            size="sm"
            variant="outline"
            disabled={busy() || !!error() || !current()}
            onClick={() => {
              if (active()) {
                stop?.()
                setActive(false)
              } else watch()
            }}>
            {active() ? 'Stop subscription' : 'Subscribe again'}
          </Button>
        </Side>
      </Compare>
      <Feedback>
        {error() ||
          (!active()
            ? 'Stopping leaves the last result on screen. Write to the table and subscribe again to get the current rows.'
            : differs()
              ? 'Only the subscription received a replacement list. The array you read earlier stays the same until you run the query again.'
              : 'Both views show orders where baked is false. Changing the flag keeps the row in SQLite even when it disappears from the query.')}
      </Feedback>
    </>
  )
}
