import { Presets, Hint } from './ExampleControls'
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
    notice: 'py-2 text-primary-text px-4',
    activity: 'py-2 text-primary-text px-4 font-semibold',
    cell: 'py-2 text-primary-text px-6',
  },
  trace: { variant: 'px-4', override: 'py-2 text-primary-text px-6' },
}
const composers = {
  'With merger': 'style({ composer: mergeClasses })',
  'Without merger': 'style()',
}
const keys = Object.keys(composers) as (keyof typeof composers)[]
const paddings = ['px-2', 'px-4', 'px-6'] as const
const cellPattern = /cell: compose\('(px-\d+)'\)/
// Measure what the browser actually rendered, including responsive classes.
function MeasuredSample(props: {
  label: string
  classes: string
  text: string
}) {
  let sample!: HTMLParagraphElement
  const [padding, measure] = createSignal('')
  const read = () => {
    const css = getComputedStyle(sample)
    measure(
      css.paddingLeft === css.paddingRight
        ? css.paddingLeft + ' each side'
        : css.paddingLeft + ' / ' + css.paddingRight
    )
  }
  onMount(() => {
    const observer = new ResizeObserver(read)
    observer.observe(sample)
    onCleanup(() => observer.disconnect())
  })
  createEffect(() => {
    const classes = props.classes
    const frame = requestAnimationFrame(() => {
      if (classes === props.classes) read()
    })
    onCleanup(() => cancelAnimationFrame(frame))
  })
  return (
    <div class="style-measure">
      <div>
        <span>{props.label}</span>
        <samp>{padding()}</samp>
      </div>
      <p
        ref={(el) => {
          sample = el
        }}
        class={'text-base ' + props.classes}>
        {props.text}
      </p>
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
  const current = () => keys.find((key) => source().includes(composers[key]))
  onMount(() => run())
  onCleanup(() => {
    clearTimeout(debounce)
    clearTimeout(timeout)
    worker?.terminate()
  })
  return (
    <div class="demo-workspace" data-demo="style">
      <Hint>
        The stripes show the padding your browser applies. Change{' '}
        <code>px-6</code> in <code>cell</code> to <code>px-2</code> and compare
        the rows with and without the merger.
      </Hint>
      <div class="lab-actions">
        <Presets
          label="Composer"
          values={keys}
          value={current()}
          disabled={!current()}
          choose={(key) =>
            edit(source().replace(composers[current()!], composers[key]))
          }
        />
        <Presets
          label="Cell padding"
          showLabel
          values={paddings}
          value={paddings.find(
            (value) => value === source().match(cellPattern)?.[1]
          )}
          disabled={!cellPattern.test(source())}
          choose={(px) =>
            edit(source().replace(cellPattern, "cell: compose('" + px + "')"))
          }
        />
        <Button size="sm" variant="outline" onClick={() => edit(styleSource)}>
          Reset
        </Button>
      </div>
      <div class="demo-split">
        <DemoEditor
          compact
          value={source()}
          onChange={edit}
          filename="style.ts"
          label="Edit style code"
          height={466}
        />
        <section class="demo-output" aria-label="Live style preview">
          <div class="demo-output-heading">
            <h4>Live preview</h4>
            <span class="text-muted-foreground text-sm" role="status">
              {pending() ? 'Running…' : error() ? 'Fix the code' : 'Up to date'}
            </span>
          </div>
          <Show when={error()}>
            <p class="text-danger mb-5 text-sm leading-6" role="status">
              {error()} The preview keeps the last working result.
            </p>
          </Show>
          <div
            class="grid gap-4"
            style={{ contain: 'layout paint', isolation: 'isolate' }}>
            <For
              each={
                [
                  ['notice', 'Notice', 'Your deployment is ready.'],
                  ['activity', 'Activity', 'Production updated by Ada'],
                  ['cell', 'Table cell · override', 'Release v2.0 · healthy'],
                ] as const
              }>
              {([key, label, text]) => (
                <MeasuredSample
                  label={label}
                  text={text}
                  classes={output().preview[key]}
                />
              )}
            </For>
          </div>
          <div class="mt-5 grid gap-3" aria-label="Composition output">
            <For each={Object.entries(output().trace)}>
              {([key, value]) => (
                <p class="text-sm leading-6">
                  <span class="text-muted-foreground block">{key}</span>
                  <code class="font-mono" textContent={value} />
                </p>
              )}
            </For>
          </div>
        </section>
      </div>
      <div class="border-border mt-5 flex flex-wrap items-center gap-3 border-t pt-4">
        <Button
          size="md"
          variant="outline"
          disabled={pending()}
          onClick={() => run(true)}>
          Measure 10,000 compositions
        </Button>
        <p class="text-muted-foreground text-sm" role="status">
          {output().elapsed === undefined
            ? 'Uses the installed @hulla/style package and this site’s CSS.'
            : `${output().elapsed!.toFixed(1)} ms in this browser · ${output().characters!.toLocaleString()} output characters`}
        </p>
      </div>
    </div>
  )
}
