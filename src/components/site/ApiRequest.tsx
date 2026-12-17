import { createSignal, onMount, Show } from 'solid-js'
import { Button } from '@/components/button'
import type { boxOffice } from '@/lib/demos/seats'
import DemoEditor from './DemoEditor'
type Handler = ReturnType<typeof boxOffice>
const defaultRule = 'z.number().int().min(1).max(12)'
export default function ApiRequest() {
  const [json, edit] = createSignal('{"seat":"7"}')
  const [rule, change] = createSignal(defaultRule)
  const [reply, show] = createSignal<Awaited<ReturnType<Handler>>>()
  const [busy, work] = createSignal(false)
  const [failed, fail] = createSignal(false)
  const bounds = () =>
    /^z\.number\(\)\.int\(\)\.min\((\d+)\)\.max\((\d+)\)$/.exec(
      rule().replace(/\s/g, '')
    )
  const invalid = () =>
    !bounds() ||
    Number(bounds()?.[1]) > Number(bounds()?.[2]) ||
    !Number.isSafeInteger(Number(bounds()?.[2]))
  let version = 0
  let sold = new Set([2, 5, 8, 11])
  async function submit(value: string) {
    const range = bounds()
    if (!range || invalid() || busy()) return
    const sent = ++version
    show(undefined)
    work(true)
    edit(value)
    fail(false)
    try {
      const send = (await import('@/lib/demos/seats')).boxOffice(
        Number(range[1]),
        Number(range[2]),
        sold
      )
      const response = await send(value)
      if (version === sent) show(response)
    } catch {
      show(undefined)
      fail(true)
    } finally {
      work(false)
    }
  }
  onMount(() => {
    void submit(json())
  })
  return (
    <div class="demo-workspace lab" data-demo="request">
      <div class="lab-actions">
        <strong>POST /seats</strong>
        <Button
          size="sm"
          disabled={busy() || invalid()}
          onClick={() => submit(json())}>
          Send
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy() || invalid()}
          onClick={() => submit('{"seat":7}')}>
          Book A7
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy() || invalid()}
          onClick={() => submit('{"seat":"7"}')}>
          Wrong type
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy()}
          onClick={() => {
            sold = new Set([2, 5, 8, 11])
            change(defaultRule)
            void submit('{"seat":"7"}')
          }}>
          Reset
        </Button>
      </div>
      <div class="demo-split" data-layout="equal">
        <div class="grid min-w-0 content-start gap-2">
          <DemoEditor
            compact
            filename="seat.ts"
            label="Edit seat limits"
            value={rule()}
            onChange={(s) => {
              version++
              change(s)
              show(undefined)
            }}
            diagnostics={
              invalid()
                ? [
                    {
                      message: 'Edit the two integer limits.',
                      length: rule().length,
                    },
                  ]
                : []
            }
          />
          <Show when={invalid()}>
            <div class="lab-error">
              Keep the chain and change the two integer limits. The minimum must
              be at most the maximum.
            </div>
          </Show>
          <DemoEditor
            compact
            filename="request.json"
            language="json"
            label="Request body"
            value={json()}
            onChange={(s) => {
              version++
              edit(s)
              show(undefined)
            }}
          />
        </div>
        <section class="min-w-0" aria-live="polite">
          <div class="lab-status font-mono">
            request.json(z.object({'{ seat }'}))
          </div>
          <Show
            when={reply()}
            fallback={
              <span>
                {failed()
                  ? 'Couldn’t send the request. Try again.'
                  : busy()
                    ? 'Sending…'
                    : 'Send the edited request to check it.'}
              </span>
            }>
            {(res) => (
              <>
                <div class="lab-trace">
                  <span data-pass={!res().ran ? 'no' : 'yes'}>
                    {res().ran ? '✓ Valid body' : '✕ Invalid body'}
                  </span>
                  <span>{res().ran ? '→ reserve()' : 'Handler skipped'}</span>
                </div>
                <strong>
                  {res().status}{' '}
                  {res().status === 201
                    ? 'Created'
                    : res().status === 409
                      ? 'Conflict'
                      : 'Bad Request'}
                </strong>
                <div class="mt-1 text-sm">{res().issue}</div>
                <details open={res().ran}>
                  <summary class="cursor-pointer text-sm">
                    Response body
                  </summary>
                  <pre class="max-h-44 overflow-auto text-xs whitespace-pre-wrap">
                    {res().body}
                  </pre>
                </details>
              </>
            )}
          </Show>
        </section>
      </div>
      <div class="lab-status">
        Change the minimum or maximum seat number, then send a request. Seats 2,
        5, 8 and 11 start booked. Reservations stay in this tab.
      </div>
    </div>
  )
}
