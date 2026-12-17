import { Hint, Presets } from './ExampleControls'
import { createMemo, createSignal, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import { createOrders } from './live-orders'
import OrderItem from './OrderItem'
import OrderFlow from './OrderFlow'
import { createExampleChecker } from './check-example'
import DemoEditor from './DemoEditor'

const initial = `db.select('orders')
  .where({ baked: false }) // edit me
  .orderBy('number', 'asc')
  .limit(10)`
const queries = {
  Waiting: initial,
  Baked: initial.replace('false', 'true'),
  'All by name': "db.select('orders').orderBy('item')",
  'Type error': initial.replace('false', "'false'"),
}
const options = Object.keys(queries) as (keyof typeof queries)[]
export default function DatabasePlayground() {
  const [source, write] = createSignal(initial)
  const orders = createOrders({
    where: { baked: false },
    order: 'number',
    direction: 'asc',
    limit: 10,
  })
  const {
    rows,
    live,
    paused,
    busy,
    error,
    revision,
    message,
    changed,
    mutate,
    start,
  } = orders
  const { check, checking, result } = createExampleChecker(orders.filter)
  function change(value: string) {
    write(value)
    check({ query: value })
  }
  const operation = createMemo(() => {
    const edit = orders.lastEdit()
    if (!edit)
      return {
        file: 'subscription.ts',
        code: paused()
          ? 'stop()\n// The last result stays on screen.'
          : `const stop = db.filter.subscribe(
  criteria,
  ({ data }) => data && render(data)
)`,
      }
    const { action, number, baked } = edit
    const item = JSON.stringify(edit.item)
    if (action === 'insert' || action === 'rollback')
      return {
        file: 'place.ts',
        code: `await db.insert('orders', {
  number: ${number}, item: ${item},
  baked: false,
})${action === 'rollback' ? "\nthrow new Error('Cancel order')" : ''}`,
      }
    const bake = action === 'bake'
    return {
      file: bake ? 'bake.ts' : 'edit.ts',
      code: `// Order #${number}
await ${bake ? 'db' : 'tx'}.update('orders', {
  ${action === 'rename' ? 'item: ' + item : 'baked: ' + baked},
}).where({ id }).expectRows(1)`,
    }
  })
  return (
    <div data-demo="db" class="demo-workspace lab">
      <Hint>
        Type in an <b>item</b> cell and watch the kitchen ticket. Then choose{' '}
        <b>Bake</b>. The mutation sets <code>baked</code> to <code>true</code>,
        so the order leaves the waiting list.
      </Hint>
      <div class="lab-actions">
        <Presets
          label="Live query"
          showLabel
          values={options}
          value={options.find((k) => queries[k] === source())}
          choose={(k) => change(queries[k])}
        />
      </div>
      <div class="order-code">
        <DemoEditor
          compact
          filename="queue.ts"
          label="Edit orders query"
          value={source()}
          onChange={change}
          diagnostics={result()?.diagnostics}
        />
        <DemoEditor
          compact
          readOnly
          label="Subscription or most recent database write"
          filename={operation().file}
          value={operation().code}
          height={120}
        />
      </div>
      <div
        class="lab-status"
        classList={{ 'lab-error': !!result()?.diagnostics.length }}
        role="status">
        {checking()
          ? 'Checking query…'
          : (result()?.error ??
            result()?.diagnostics[0]?.message ??
            'Edit the filter to change what the kitchen sees. The second snippet follows your last action.')}
        <Show when={result()?.diagnostics.length || result()?.error}>
          {' '}
          Showing the last valid query.
        </Show>
      </div>
      <div class="bench-shell">
        <OrderFlow orders={orders} />
        <div class="bench-pair">
          <section>
            <div class="bench-label">
              <strong class="flex items-center gap-2">
                <svg
                  width="18"
                  height="19"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="var(--lesson-blue)"
                  stroke-width="1.6"
                  aria-hidden="true">
                  <ellipse cx="10" cy="4" rx="8" ry="3" />
                  <path d="M2 4v12c0 4 16 4 16 0V4M2 10c0 4 16 4 16 0" />
                </svg>
                SQLite
              </strong>
              <span>orders · {rows.length}</span>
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
                  <For each={rows}>
                    {(row) => (
                      <tr data-changed={changed() === row.number}>
                        <td>{row.number}</td>
                        <td>
                          <OrderItem
                            row={row}
                            write={(item) => mutate('rename', row, item)}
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
          <section class="bakery">
            <div class="bench-label">
              <strong class="flex items-center gap-2">
                <svg
                  width="23"
                  height="19"
                  viewBox="0 0 26 20"
                  fill="none"
                  stroke="var(--color-primary-text)"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  aria-hidden="true">
                  <path d="M2 14C2 4 11 3 14 3s10 2 10 11q0 3-3 3H5q-3 0-3-3ZM8 4l2 5m3-6 2 5m3-4 2 4" />
                </svg>
                Kitchen queue
              </strong>
              <span classList={{ 'text-success': !paused() }}>
                {paused() ? 'Paused' : '● Live · v' + revision()}
              </span>
            </div>
            <div class="bench-scroll" aria-live="polite">
              <For
                each={live}
                fallback={
                  <span>{busy() ? 'Loading…' : 'No matching orders'}</span>
                }>
                {(row) => (
                  <div
                    class="order-line"
                    data-changed={!paused() && changed() === row.number}>
                    <span>#{row.number}</span>
                    <strong>{row.item || 'Untitled'}</strong>
                    <Show when={!row.baked} fallback={<span>✓ Baked</span>}>
                      <Button
                        size="sm"
                        variant="inverted"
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
            <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span class="text-sm">
                {live.length} matching {live.length === 1 ? 'order' : 'orders'}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={busy() || error()}
                onClick={() => mutate('insert')}>
                + Add order
              </Button>
            </div>
          </section>
        </div>
        <div class="lab-actions border-border border-t px-4">
          <Button
            size="sm"
            variant="outline"
            disabled={busy() || error()}
            onClick={() => mutate('rollback')}>
            Insert & roll back
          </Button>
          <Button
            size="sm"
            variant={paused() ? 'primary' : 'outline'}
            disabled={busy() || error()}
            onClick={orders.toggle}>
            {paused() ? 'Resume query' : 'Pause query'}
          </Button>
        </div>
        <div class="bench-note order-statement" role="status">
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
