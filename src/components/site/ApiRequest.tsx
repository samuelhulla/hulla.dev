import { createSignal, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import type { boxOffice } from '@/lib/demos/seats'
type Handler = ReturnType<typeof boxOffice>
export default function ApiRequest() {
  const [json, edit] = createSignal('{"seat":7}')
  const [reply, show] = createSignal<Awaited<ReturnType<Handler>>>()
  const [busy, setBusy] = createSignal(false)
  const [failed, fail] = createSignal(false)
  const [expanded, expand] = createSignal(false)
  let send: Handler | undefined
  async function submit(value: string) {
    setBusy(true)
    edit(value)
    expand(false)
    fail(false)
    try {
      send ??= (await import('@/lib/demos/seats')).boxOffice()
      show(await send(value))
    } catch {
      show(undefined)
      fail(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div class="bench-shell" data-demo="request">
      <div class="bench-pair">
        <section>
          <div class="bench-label">
            <strong>POST /seats</strong>
            <span>application/json</span>
          </div>
          <form
            class="my-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void submit(json())
            }}>
            <Input
              aria-label="JSON request body"
              value={json()}
              controlSize="sm"
              onInput={(e) => {
                edit(e.currentTarget.value)
                show(undefined)
              }}
              disabled={busy()}
            />
            <Button type="submit" disabled={busy()}>
              Send
            </Button>
          </form>
          <div class="flex flex-wrap gap-2">
            <For
              each={
                [
                  [0, 'Out of range'],
                  ['7', 'Wrong type'],
                  [2, 'Taken'],
                  [7, 'Book A7'],
                ] as const
              }>
              {([seat, label]) => (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy()}
                  onClick={() => submit(JSON.stringify({ seat }))}>
                  {label}
                </Button>
              )}
            </For>
          </div>
          <div class="bench-line mt-5">
            seat: z.number().int().min(1).max(12)
          </div>
        </section>
        <section aria-live="polite">
          <div class="bench-label">
            <strong>
              {reply()
                ? ((
                    {
                      201: '201 Created',
                      400: '400 Bad Request',
                      409: '409 Conflict',
                    } as Record<number, string>
                  )[reply()!.status] ?? reply()!.status)
                : 'Response'}
            </strong>
            <span>
              {reply() ? 'Handler calls · ' + reply()!.calls : 'Fetch adapter'}
            </span>
          </div>
          <Show
            when={reply()}
            fallback={
              <div class="my-4 text-sm">
                {failed()
                  ? 'Couldn’t run the local request. Try again.'
                  : busy()
                    ? 'Sending…'
                    : 'Send a seat number or pick a preset to run the request here.'}
              </div>
            }>
            {(result) => (
              <>
                <Show when={result().issue}>
                  <div class="text-danger my-3 text-sm">{result().issue}</div>
                </Show>
                <Show when={result().ran || expanded()}>
                  <div class="bench-line my-4 max-h-56 overflow-auto whitespace-pre-wrap">
                    {result().body || 'Empty response'}
                  </div>
                </Show>
                <div class="text-sm">
                  {!result().ran
                    ? 'The server rejected the body before reserve() ran.'
                    : result().status === 409
                      ? 'The seat number passed validation. The handler found an existing booking.'
                      : 'The handler issued a ticket. Send the same request again to see the conflict.'}
                </div>
                <Show when={!result().ran}>
                  <div class="mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-expanded={expanded()}
                      onClick={() => expand(!expanded())}>
                      {expanded() ? 'Hide JSON' : 'View response JSON'}
                    </Button>
                  </div>
                </Show>
              </>
            )}
          </Show>
        </section>
      </div>
      <div class="bench-note flex items-center justify-between gap-2">
        <span>
          Requests stay in this tab. Seats 2, 5, 8 and 11 start booked.
        </span>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy()}
          onClick={() => {
            send = undefined
            show(undefined)
            fail(false)
            edit('{"seat":7}')
          }}>
          Reset
        </Button>
      </div>
    </div>
  )
}
