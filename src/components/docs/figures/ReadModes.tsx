import '@/styles/order-flow.css'
import { Show } from 'solid-js'
import { Button } from '@/components/button'
import { createOrders, type Order } from '@/components/site/live-orders'
import OrderItem from '@/components/site/OrderItem'
import { Compare, Side } from './Comparison'
import { Hint } from '@/components/site/ExampleControls'
import { Feedback } from './Parts'

export default function ReadModes() {
  const orders = createOrders()
  const { rows, snapshot, busy, live, paused, revision, error, mutate } = orders
  const lines = (result?: readonly Order[]) =>
    result
      ?.map((row) => '#' + row.number + '  ' + (row.item || 'Untitled'))
      .join('\n') ?? 'Waiting for SQLite…'
  const differs = () => lines(snapshot()) !== lines(live)
  const saved = () => rows[0]?.baked
  return (
    <>
      <Hint>
        Type a new name for order 41 in SQLite. Compare the two results before
        you click <b>Read again</b>.
      </Hint>
      <div class="fig-row order-source">
        <Show when={rows[0]}>
          {(row) => (
            <>
              <label>
                <span>SQLite · #41</span>
                <OrderItem
                  row={row()}
                  write={(item) => mutate('rename', row(), item)}
                />
              </label>
              <code>baked = {String(saved())}</code>
              <Button
                disabled={busy() || !!error() || !revision()}
                onClick={() => mutate(saved() ? 'toggle' : 'bake', row())}>
                {saved() ? 'Reopen order 41' : 'Bake order 41'}
              </Button>
            </>
          )}
        </Show>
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
            onClick={orders.readAgain}>
            Read again
          </Button>
        </Side>
        <Side
          label={
            paused()
              ? 'Stopped · last result'
              : 'Subscribed · result ' + revision()
          }
          code={
            !paused()
              ? 'const stop = db.queue.subscribe(\n  ({ data }) => data && render(data)\n)'
              : 'stop()'
          }
          result={lines(revision() ? live : undefined)}>
          <Button
            size="sm"
            variant="outline"
            disabled={busy() || !!error() || !revision()}
            onClick={orders.toggle}>
            {paused() ? 'Subscribe again' : 'Stop subscription'}
          </Button>
        </Side>
      </Compare>
      <Feedback>
        {error()
          ? orders.message()
          : paused()
            ? 'The subscription is stopped. Change an order and choose Read again. Only the first view will update.'
            : differs()
              ? 'The subscription received a new list. The array you read earlier stays the same until you read again.'
              : saved()
                ? 'Order 41 is still in SQLite. Neither result includes baked orders.'
                : 'Both views show waiting orders. Bake one to remove it from the live result while keeping it in SQLite.'}
      </Feedback>
    </>
  )
}
