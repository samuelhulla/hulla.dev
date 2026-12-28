import { Checkbox } from '@/components/checkbox'
import { Presets } from './ExampleControls'
import {
  createSignal,
  createEffect,
  For,
  onCleanup,
  onMount,
  Show,
} from 'solid-js'
import { Button } from '@/components/button'
import { styleSource, type StyleOutput } from '@/lib/demos/style-project'
import DemoEditor from './DemoEditor'

const initial: StyleOutput = {
  preview: {
    variant: 'px-6',
    override: 'px-4',
    classes: 'py-3 font-medium px-4',
  },
}
const merged = 'style({ composer: mergeClasses })'
const paddings = ['px-2', 'px-4', 'px-6'] as const
const overridePattern = /const override\s*=\s*['"](px-\d+)['"]/

function ButtonPreview(props: { classes: string }) {
  let sample!: HTMLSpanElement
  const [padding, measure] = createSignal(['', ''])
  const [label, setLabel] = createSignal('Copy classes')
  let timer: number | undefined
  async function copy() {
    try {
      await navigator.clipboard.writeText(props.classes)
      setLabel('Copied!')
    } catch {
      setLabel('Copy failed')
    }
    clearTimeout(timer)
    timer = window.setTimeout(() => setLabel('Copy classes'), 1500)
  }
  function read() {
    const css = getComputedStyle(sample)
    measure([css.paddingLeft, css.paddingRight])
  }
  onMount(() => {
    const observer = new ResizeObserver(read)
    observer.observe(sample)
    onCleanup(() => {
      observer.disconnect()
      clearTimeout(timer)
    })
  })
  createEffect(() => {
    const classes = props.classes
    const frame = requestAnimationFrame(() => {
      if (classes === props.classes) read()
    })
    onCleanup(() => cancelAnimationFrame(frame))
  })
  return (
    <div class="spacing-canvas">
      <div class="spacing-target">
        <Button
          variant="inverted"
          class="h-auto max-w-full rounded-xl border-0 p-0"
          onClick={copy}>
          <span
            ref={(el) => {
              sample = el
            }}
            class={'flex items-center justify-center gap-2 ' + props.classes}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true">
              <rect x="8" y="8" width="13" height="13" rx="3" />
              <path d="M5 16a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 2" />
            </svg>
            <span aria-live="polite">{label()}</span>
          </span>
        </Button>
        <For each={['left', 'right']}>
          {(side, i) => (
            <span
              class="spacing-guide"
              data-side={side}
              style={{ width: padding()[i()] }}>
              <samp>{padding()[i()]}</samp>
            </span>
          )}
        </For>
      </div>
    </div>
  )
}
export default function StylePlayground() {
  const [source, setSource] = createSignal(styleSource)
  const [output, setOutput] = createSignal<StyleOutput>(initial)
  const [error, setError] = createSignal('')
  const [pending, setPending] = createSignal(false)
  let worker: Worker | undefined
  let debounce: ReturnType<typeof setTimeout> | undefined
  let timeout: ReturnType<typeof setTimeout> | undefined
  let revision = 0
  const run = (benchmark = false) => {
    clearTimeout(debounce)
    clearTimeout(timeout)
    worker?.terminate()
    revision++
    setPending(true)
    debounce = setTimeout(() => {
      worker = new Worker(
        new URL('../../lib/demos/style-evaluate.worker.ts', import.meta.url),
        { type: 'module' }
      )
      timeout = setTimeout(() => {
        worker?.terminate()
        setPending(false)
        setError('The code runner took too long to load. Edit to retry.')
      }, 15000)
      worker.onmessage = (
        event: MessageEvent<{
          revision: number
          output?: StyleOutput
          error?: string
          started?: boolean
        }>
      ) => {
        if (event.data.revision !== revision) return
        clearTimeout(timeout)
        if (event.data.started) {
          timeout = setTimeout(() => {
            worker?.terminate()
            setPending(false)
            setError(
              'Execution stopped after 3 seconds. Check for a loop, then edit to run again.'
            )
          }, 3000)
          return
        }
        setPending(false)
        setError(event.data.error ?? '')
        if (event.data.output) setOutput(event.data.output)
        worker?.terminate()
      }
      worker.onerror = () => {
        clearTimeout(timeout)
        setPending(false)
        setError('The code runner could not load. Edit the code to retry.')
        worker?.terminate()
      }
      worker.postMessage({ revision, source: source(), benchmark })
    }, 250)
  }
  const edit = (value: string) => {
    setSource(value)
    run()
  }
  const current = () =>
    source().includes(merged)
      ? merged
      : source().includes('style()')
        ? 'style()'
        : undefined
  const result = () => output().preview
  const conflicting = () =>
    result()
      .classes.split(/\s+/)
      .filter((t) => /^px-\d+$/.test(t)).length > 1
  onMount(() => run())
  onCleanup(() => {
    clearTimeout(debounce)
    clearTimeout(timeout)
    worker?.terminate()
  })
  return (
    <div class="demo-workspace" data-demo="style">
      <div class="demo-split spacing-workspace">
        <DemoEditor
          compact
          value={source()}
          onChange={edit}
          filename="style.ts"
          label="Edit style code"
          height={465}
        />
        <section class="spacing-panel" aria-label="Live style preview">
          <div class="spacing-tools">
            <Presets
              label="Padding"
              values={paddings}
              value={paddings.find(
                (value) => value === source().match(overridePattern)?.[1]
              )}
              disabled={!overridePattern.test(source())}
              choose={(px) =>
                edit(
                  source().replace(
                    overridePattern,
                    "const override = '" + px + "'"
                  )
                )
              }
            />
            <Button size="sm" variant="ghost" onClick={() => edit(styleSource)}>
              Reset
            </Button>
          </div>
          <ButtonPreview classes={result().classes} />
          <div class="spacing-meta">
            <label>
              <Checkbox
                checked={current() === merged}
                disabled={!current()}
                onChange={(e) =>
                  edit(
                    source().replace(
                      current()!,
                      e.currentTarget.checked ? merged : 'style()'
                    )
                  )
                }
              />
              Merge conflicting classes
            </label>
            <span class="text-muted-foreground text-xs" role="status">
              {pending() ? 'Running…' : error() ? 'Fix the code' : 'Up to date'}
            </span>
          </div>
          <Show
            when={error()}
            fallback={
              <div class="spacing-details" aria-label="Composition output">
                <div>
                  <span>Variant</span>
                  <code>{result().variant}</code>
                  <span>+</span>
                  <span>Override</span>
                  <code>{result().override}</code>
                </div>
                <pre>
                  <code>
                    <For each={result().classes.split(/(\bpx-\d+\b)/)}>
                      {(token) =>
                        /^px-\d+$/.test(token) ? (
                          <b class="text-[var(--lesson-blue)]">{token}</b>
                        ) : (
                          token
                        )
                      }
                    </For>
                  </code>
                </pre>
                <p>
                  {conflicting() ? (
                    'Both padding classes reach the button. The order of the CSS rules decides which one wins.'
                  ) : current() === merged &&
                    result().variant !== result().override &&
                    /^px-\d+$/.test(result().override) &&
                    /^px-\d+$/.test(result().variant) &&
                    result()
                      .classes.split(/\s+/)
                      .includes(result().override) ? (
                    <>
                      <code>{result().override}</code> replaces{' '}
                      <code>{result().variant}</code>. Turn merging off to
                      compare the measured padding.
                    </>
                  ) : (
                    'The guides show the padding your browser applies to each side of the button.'
                  )}
                </p>
              </div>
            }>
            <p class="lab-error" role="status">
              {error()} The preview keeps the last working result.
            </p>
          </Show>
        </section>
      </div>
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          disabled={pending() || !!error()}
          onClick={() => run(true)}>
          Measure 10,000 compositions
        </Button>
        <p class="text-muted-foreground text-sm" role="status">
          {output().elapsed === undefined
            ? 'Runs locally in your browser.'
            : `${output().elapsed!.toFixed(1)} ms in this browser · ${output().characters!.toLocaleString()} output characters`}
        </p>
      </div>
    </div>
  )
}
