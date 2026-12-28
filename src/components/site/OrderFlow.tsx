import { For, untrack } from 'solid-js'
import type { createOrders } from './live-orders'
import '@/styles/order-flow.css'

// Retain the last few packets so a second keystroke doesn't restart a packet
// that's still in flight. The timers are purely visual and never gate a write.
function packets(sequence: number) {
  return Array.from({ length: Math.min(sequence, 6) }, (_, i) => sequence - i)
}
function Lane(props: {
  reverse?: boolean
  paused?: boolean
  sequence: number
  detail: string
  failed?: boolean
  delayed?: boolean
}) {
  return (
    <div
      class="order-lane"
      data-reverse={props.reverse}
      data-stopped={props.paused}
      data-failed={props.failed}>
      <div>
        <strong>
          {props.reverse
            ? props.sequence
              ? 'Last mutation'
              : 'Mutation'
            : 'Live query'}
        </strong>
        <span>{props.detail}</span>
      </div>
      <div class="order-wire" aria-hidden="true">
        <For each={packets(props.sequence)}>
          {(n) => (
            <i
              data-packet={n}
              style={{
                'animation-delay': untrack(() => props.delayed)
                  ? '400ms'
                  : '0ms',
              }}
            />
          )}
        </For>
      </div>
    </div>
  )
}

export default function OrderFlow(props: {
  orders: ReturnType<typeof createOrders>
}) {
  const o = untrack(() => props.orders)
  return (
    <div
      class="order-flow"
      role="group"
      aria-label="Last subscription result and app mutation">
      <div class="order-node">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path class="node-fill" d="M9 15v33a23 9 0 0 0 46 0V15" />
          <ellipse cx="32" cy="15" rx="23" ry="9" class="node-fill" />
          <path d="M9 26a23 9 0 0 0 46 0M9 37a23 9 0 0 0 46 0" />
          <path stroke-width="3" d="M16 26h.1M16 37h.1M16 48h.1" />
          <path opacity=".6" d="M41 29l6-1.6M41 40l6-1.6M41 51l6-1.6" />
        </svg>
        SQLite
      </div>
      <div class="order-lanes">
        <Lane
          paused={o.paused()}
          sequence={o.revision()}
          detail={
            o.paused()
              ? 'Paused'
              : o.lastEdit()?.action === 'rollback'
                ? 'No new result'
                : o.delivery()
          }
          delayed={o.afterMutation()}
        />
        <Lane
          reverse
          sequence={o.mutation().id}
          failed={o.mutation().rollback}
          detail={o.mutation().rollback ? 'Rolled back' : o.mutation().label}
        />
      </div>
      <div class="order-node">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <rect x="4" y="10" width="56" height="38" rx="5" class="node-fill" />
          <path d="M4 20h56M27 48l-2 7m12-7 2 7m-20 1h26M10 15h1m4 0h1m4 0h1" />
          <path
            d="M12 28h10v12H12zM27 28h10v12H27zM42 28h10v12H42z"
            class="node-tickets"
          />
          <path d="M15 32h4m11 0h4m11 0h4" />
        </svg>
        App
      </div>
    </div>
  )
}
