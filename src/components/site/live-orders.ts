import { createSignal, onCleanup, onMount } from 'solid-js'
import { createStore, reconcile } from 'solid-js/store'
import type { kitchen, OrderQuery } from '@/lib/demos/orders'

type Store = Awaited<ReturnType<typeof kitchen>>
type Rows = Awaited<ReturnType<Store['read']>>
export type Order = Rows[number]
type Action = 'insert' | 'rollback' | 'toggle' | 'rename' | 'bake'

function difference(previous: readonly Order[], next: readonly Order[]) {
  const before = new Map(previous.map((row) => [row.id, row]))
  const ids = new Set(next.map((row) => row.id))
  const removed = previous.filter((r) => !ids.has(r.id))
  const added = next.filter((r) => !before.has(r.id))
  if (removed.length === 1 && !added.length)
    return '#' + removed[0]!.number + ' left'
  if (added.length === 1 && !removed.length)
    return '#' + added[0]!.number + ' joined'
  if (added.length || removed.length)
    return '+' + added.length + ' / −' + removed.length
  const edited = next.find((row) => {
    const old = before.get(row.id)
    return old && (row.item !== old.item || row.baked !== old.baked)
  })
  if (edited) return '#' + edited.number + ' updated'
  if (next.some((row, i) => row.id !== previous[i]?.id)) return 'Reordered'
  return 'Same rows'
}

// Both views use SQLite. Only the subscription callback can change the live list.
export function createOrders(initial?: OrderQuery) {
  let query = initial
  let db: Store | undefined
  let stop: (() => void) | undefined
  let disposed = false
  let pending = Promise.resolve()
  const [rows, read] = createStore<Order[]>([])
  const [live, show] = createStore<Order[]>([])
  const [snapshot, save] = createSignal<readonly Order[]>()
  const [paused, pause] = createSignal(false)
  const [busy, working] = createSignal(true)
  const [error, fail] = createSignal(false)
  const [revision, tick] = createSignal(0)
  const [changed, highlight] = createSignal<number>()
  const [message, tell] = createSignal('Opening SQLite…')
  let returning = false
  const [afterMutation, delay] = createSignal(false)
  const [lastEdit, record] = createSignal<{
    action: Action
    number: number
    item: string
    baked: boolean
  }>()
  const [delivery, receive] = createSignal('Waiting')
  const [mutation, send] = createSignal({
    id: 0,
    label: 'Bake or add',
    rollback: false,
  })
  function subscribe() {
    stop?.()
    if (!db || paused() || disposed) return
    let first = true
    const update: Parameters<Store['queue']['subscribe']>[0] = (result) => {
      if (disposed || paused()) return
      if (result.status === 'error')
        tell('The subscription failed. Edit the query or reconnect to retry.')
      if (result.status !== 'success' || !result.data) return
      delay(!first && returning)
      returning = false
      receive(
        first ? result.data.length + ' matching' : difference(live, result.data)
      )
      first = false
      show(reconcile([...result.data]))
      tick((n) => n + 1)
    }
    stop = query
      ? db.filter.subscribe(query, update)
      : db.queue.subscribe(update)
  }
  async function start() {
    working(true)
    fail(false)
    try {
      const connection = await (await import('@/lib/demos/orders')).kitchen()
      if (disposed) {
        await connection.close()
        return
      }
      db = connection
      read(reconcile([...(await connection.read())]))
      if (!initial) save(await connection.queue())
      if (disposed) return
      subscribe()
      tell(
        'This SQLite database lives in this tab. Reloading resets the orders.'
      )
    } catch {
      await db?.close()
      db = undefined
      fail(true)
      tell('Couldn’t open SQLite. Check that WebAssembly is available.')
    } finally {
      working(false)
    }
  }
  // Serialize against the same connection. Never lock the text field while a
  // previous keystroke is committing, or let a slow write overtake a later one.
  function enqueue(task: (connection: Store) => Promise<void>) {
    const connection = db
    if (!connection || disposed) return
    working(true)
    const current = pending
      .then(async () => {
        if (!disposed) await task(connection)
      })
      .catch(() => {
        tell('SQLite could not complete this operation. Try again.')
      })
    pending = current
    void current.then(() => {
      if (current === pending) working(false)
    })
  }
  function mutate(action: Action, row?: Order, item?: string) {
    enqueue(async (connection) => {
      const number = row?.number ?? 41 + rows.length
      const rollback = action === 'rollback'
      returning = !rollback && (action === 'bake' || !row)
      if (action === 'bake' || !row) {
        send((m) => ({
          id: m.id + 1,
          label: (row ? 'bake' : 'place') + ' · #' + number,
          rollback,
        }))
      }
      const nextItem = ['Sourdough', 'Rye loaf', 'Brioche', 'Baguette'][
        rows.length % 4
      ]!
      try {
        let after: readonly Order[]
        if (!row) {
          after = await connection.place({
            number,
            item: nextItem,
            cancel: rollback,
          })
        } else if (action === 'bake') after = await connection.bake(row.id)
        else
          after = await connection.edit(
            row.id,
            item !== undefined ? { item } : { baked: !row.baked }
          )
        const saved = after.find((r) => r.number === number)!
        record({ action, number, item: saved.item, baked: saved.baked })
        read(reconcile([...after]))
        highlight(number)
        const change =
          action === 'rename'
            ? 'item = ' + JSON.stringify(saved.item)
            : row
              ? 'baked = ' + saved.baked
              : 'inserted ' + saved.item
        tell(
          'SQLite · #' +
            number +
            ' · ' +
            change +
            (paused() ? ' · Query paused' : '')
        )
      } catch (e) {
        if (rollback && String(e).includes('Cancel order')) {
          record({ action, number, item: nextItem, baked: false })
          highlight(undefined)
          tell(
            'SQLite rolled back the insert for #' +
              number +
              '. The live query received no new result.'
          )
        } else throw e
      }
    })
  }
  function toggle() {
    record(undefined)
    pause(!paused())
    subscribe()
    tell(
      paused()
        ? 'SQLite still accepts writes. The kitchen keeps its last result.'
        : 'Subscribed again. The kitchen reads the current rows.'
    )
  }
  function filter(next: OrderQuery) {
    record(undefined)
    query = next
    highlight(undefined)
    subscribe()
    tell(
      paused()
        ? 'Resume the query to apply the new filter.'
        : 'The new query reads the same orders table.'
    )
  }
  onMount(() => void start())
  onCleanup(() => {
    disposed = true
    stop?.()
    void pending.then(() => db?.close())
  })
  return {
    rows,
    live,
    snapshot,
    paused,
    busy,
    error,
    lastEdit,
    afterMutation,
    revision,
    changed,
    message,
    delivery,
    mutation,
    start,
    mutate,
    toggle,
    filter,
    readAgain: () =>
      enqueue(async (connection) => {
        save(await connection.queue())
      }),
  }
}
