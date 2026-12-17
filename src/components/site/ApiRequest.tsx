import { createSignal, For, Show, onMount } from 'solid-js'
import { Button } from '@/components/button'
import type { boxOffice } from '@/lib/demos/seats'
import DemoEditor from './DemoEditor'
import { Hint } from './ExampleControls'
type Handler = ReturnType<typeof boxOffice>
type Reply = Awaited<ReturnType<Handler>>
const seats = Array.from({ length: 12 }, (_, i) => i + 1)
const taken = [2, 5, 8, 11]
export default function ApiRequest() {
  const [seat, pick] = createSignal(7)
  const [sold, book] = createSignal(taken)
  const [reply, show] = createSignal<Reply>()
  const [error, fail] = createSignal(false)
  const [busy, work] = createSignal(false)
  let send: Handler | undefined
  const reset = () => {
    send = undefined
    book(taken)
    pick(7)
    show(undefined)
    fail(false)
  }
  const select = (n: number) => {
    pick(n)
    show(undefined)
    fail(false)
  }
  async function reserve() {
    if (busy()) return
    work(true)
    fail(false)
    show(undefined)
    const number = seat()
    try {
      send ??= (await import('@/lib/demos/seats')).boxOffice()
      const response = await send(JSON.stringify({ seat: number }))
      if (response.status === 201) book((prev) => [...prev, number])
      show(response)
    } catch {
      fail(true)
    } finally {
      work(false)
    }
  }
  onMount(() => {
    void import('@/lib/demos/seats')
  })
  const status = () => reply()?.status
  const branch = () =>
    status() === 201
      ? 'reply.body.ticket'
      : status() === 409
        ? 'reply.body.taken'
        : ''
  return (
    <div class="demo-workspace lab booking" data-demo="request">
      <Hint>
        Reserve the same seat twice. Both responses come back as ordinary
        results. The status changes which property TypeScript lets you read.
      </Hint>
      <div class="venue">
        <div class="seat-heading">
          <strong>Row A</strong>
          <span>
            <i /> Available
          </span>
          <span>
            <i data-booked /> Booked
          </span>
          <span>
            <i data-selected /> Selected
          </span>
        </div>
        <div class="seat-row" role="group" aria-label="Select a seat in row A">
          <For each={seats}>
            {(n) => (
              <Button
                size="sm"
                variant={seat() === n ? 'inverted' : 'outline'}
                aria-pressed={seat() === n}
                aria-label={
                  'A' + n + (sold().includes(n) ? ', booked' : ', available')
                }
                disabled={busy()}
                data-booked={sold().includes(n) || undefined}
                onClick={() => select(n)}>
                <span>A{n}</span>
              </Button>
            )}
          </For>
        </div>
        <div class="seat-actions">
          <Button disabled={busy()} onClick={reserve}>
            {busy()
              ? 'Reserving…'
              : seat() === 13
                ? 'Test seat 13'
                : 'Reserve A' + seat()}
          </Button>
          <Button
            disabled={busy()}
            variant={seat() === 13 ? 'inverted' : 'outline'}
            aria-pressed={seat() === 13}
            onClick={() => select(13)}>
            Outside row · 13
          </Button>
          <Button variant="ghost" disabled={busy()} onClick={reset}>
            Reset
          </Button>
        </div>
      </div>
      <div class="booking-body" data-status={status()}>
        <div>
          <DemoEditor
            compact
            readOnly
            label="Caller and response types"
            filename="checkout.ts"
            value={
              seat() === 13
                ? `// Bypass the typed client
await fetch('/seats', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ seat: 13 }),
})`
                : `const reply = await client.reserve({
  body: { seat: ${seat()} }
})

if (reply.status === 201) {
  showTicket(reply.body.ticket)
} else {
  suggestSeat(reply.body.taken)
}`
            }
            language="typescript"
          />
        </div>
        <div class="booking-status" aria-live="polite">
          <strong>Response contract</strong>
          <div class="seat-case" data-active={status() === 201}>
            <b>201</b>
            <code>{'{ ticket: string }'}</code>
          </div>
          <div class="seat-case" data-active={status() === 409}>
            <b>409</b>
            <code>{'{ taken: number }'}</code>
          </div>
          <Show
            when={reply()}
            fallback={
              <p>
                {error()
                  ? 'The local handler failed. Try again.'
                  : seat() === 13
                    ? 'The request schema only accepts numbers from 1 to 12.'
                    : 'Reserve a seat to see the matching branch.'}
              </p>
            }>
            {(res) =>
              res().ran ? (
                <div class="seat-result">
                  <code>{branch()}</code>
                  <strong>
                    {' '}
                    →{' '}
                    {res().status === 201
                      ? JSON.stringify(JSON.parse(res().body).ticket)
                      : JSON.parse(res().body).taken}
                  </strong>
                </div>
              ) : (
                <p>
                  <b>{res().status} · Invalid request</b> The schema rejected 13
                  before the handler ran. Neither response branch applies.
                </p>
              )
            }
          </Show>
        </div>
      </div>
    </div>
  )
}
