import CodeMirrorSurface from './CodeMirrorSurface'
import {
  createEffect,
  createSignal,
  For,
  Show,
  onCleanup,
  onMount,
} from 'solid-js'
import type { inspectProfile } from '@/lib/demos/profile'
import DemoEditor from './DemoEditor'
import { Presets, Hint } from './ExampleControls'

const examples = {
  'Padded name': '{ "name": "  Ada  " }',
  'Wrong type': '{ "name": 42 }',
  'Blank name': '{ "name": " " }',
}
const modes = ['Type only', 'Validate', 'Transform'] as const
const definitions = [
  'request.json<{ name: string }>()',
  'request.json(schema)',
  'request.json(schema.transform(\n  ({ name }) => ({ displayName: name })\n))',
]
type Trace = Awaited<ReturnType<typeof inspectProfile>>
export default function ProfileRequest() {
  const [raw, setRaw] = createSignal(examples['Padded name'])
  const [rows, show] = createSignal<Trace[]>([])
  const [error, warn] = createSignal('')
  const [ready, setReady] = createSignal(false)
  onMount(() => setReady(true))
  createEffect(() => {
    if (!ready()) return
    const input = raw()
    let cancelled = false
    show([])
    warn('')
    try {
      JSON.parse(input)
    } catch {
      warn('Complete the JSON to compare all three declarations.')
      return
    }
    const timer = setTimeout(async () => {
      try {
        const { inspectProfile } = await import('@/lib/demos/profile')
        const results = await Promise.all(
          modes.map((mode) => inspectProfile(mode, input))
        )
        if (!cancelled) show(results)
      } catch {
        if (!cancelled)
          warn('The local API could not run. Edit the JSON to retry.')
      }
    }, 140)
    onCleanup(() => {
      cancelled = true
      clearTimeout(timer)
    })
  })
  const sampleKeys = Object.keys(examples) as (keyof typeof examples)[]
  return (
    <div class="demo-workspace lab request-compare">
      <Hint>
        Edit the JSON to compare three local routes, each with a different
        declaration for <code>body</code>.
      </Hint>
      <div class="lab-actions">
        <Presets
          label="PATCH /profile"
          showLabel
          value={sampleKeys.find((k) => examples[k] === raw())}
          values={sampleKeys}
          choose={(key) => setRaw(examples[key])}
        />
      </div>
      <DemoEditor
        label="Edit profile JSON"
        filename="request.json"
        compact
        language="json"
        value={raw()}
        onChange={setRaw}
      />
      <div class="compare-rule">
        <span>Shared schema</span>
        <code>
          const schema = z.object({'{ name: z.string().trim().min(1) }'})
        </code>
      </div>
      <Show when={error()}>
        <div role="alert" class="lab-error">
          {error()}
        </div>
      </Show>
      <div aria-live="polite">
        <For each={modes}>
          {(mode, i) => {
            const row = () => rows()[i()]
            return (
              <div class="compare-row">
                <div>
                  <strong>{mode}</strong>
                  <CodeMirrorSurface
                    compact
                    readOnly
                    label={mode + ' declaration'}
                    value={definitions[i()]!}
                  />
                </div>
                <div data-rejected={row()?.status === 400}>
                  <Show
                    when={row()}
                    fallback={
                      <span>{error() ? 'Waiting for JSON' : 'Checking…'}</span>
                    }>
                    {(r) => (
                      <>
                        <strong>
                          {r().received
                            ? 'Handler receives'
                            : 'Rejected before the handler'}
                        </strong>
                        <code>
                          {r().received ?? r().issue ?? 'Invalid body'}
                        </code>
                      </>
                    )}
                  </Show>
                </div>
              </div>
            )
          }}
        </For>
      </div>
    </div>
  )
}
