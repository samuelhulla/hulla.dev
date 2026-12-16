import {
  createSignal,
  Index,
  Match,
  Switch,
  lazy,
  Suspense,
  onMount,
} from 'solid-js'
import { Button } from '@/components/button'
import { Checkbox } from '@/components/checkbox'
import { Progress } from '@/components/progress'
import { Input } from '@/components/input'
import { cn } from '@/lib/style'
import ApiPlayground from './ApiPlayground'
import DatabasePlayground from './DatabasePlayground'
import StylePlayground from './StylePlayground'
import '@/styles/playgrounds.css'

const PackageWorkflowDemo = lazy(() => import('./PackageWorkflowDemo'))
export type DemoKind =
  'api' | 'ui' | 'db' | 'style' | 'control' | 'args' | 'gittar' | 'cli'
type Task = { title: string; done: boolean }
const initialTasks = (): Task[] => [
  { title: 'Review the schema', done: true },
  { title: 'Run the migration locally', done: false },
  { title: 'Ship the release', done: false },
]

function UiDemo() {
  let input: HTMLInputElement | undefined
  const [tasks, setTasks] = createSignal(initialTasks())
  const [title, setTitle] = createSignal('')
  const complete = () => tasks().filter((task) => task.done).length
  const add = () => {
    const value = title().trim()
    if (!value) return
    setTasks((items) => [...items, { title: value, done: false }])
    setTitle('')
    input?.focus()
  }

  return (
    <div class="checklist-preview" data-demo="ui">
      <section
        class="border-border bg-surface mx-auto grid w-full max-w-md gap-4 rounded-2xl border p-4 shadow-md sm:p-6"
        aria-label="Release checklist">
        <div class="flex items-center gap-3">
          <img src="/packages/api.svg" width="38" height="38" alt="" />
          <div>
            <strong class="text-base font-semibold">Release checklist</strong>
            <div class="text-muted-foreground text-sm" role="status">
              {complete() === tasks().length
                ? 'Ready to ship!'
                : `${complete()} of ${tasks().length} tasks complete`}
            </div>
          </div>
          <span
            class="text-primary-text ml-auto font-mono text-sm"
            aria-hidden="true">
            {Math.round((complete() / tasks().length) * 100)}%
          </span>
        </div>
        <Progress
          aria-label="Release progress"
          value={complete()}
          max={tasks().length}
        />
        <ul class="grid max-h-64 list-none overflow-y-auto p-0">
          <Index each={tasks()}>
            {(task, index) => (
              <li>
                <label class="flex cursor-pointer items-center gap-3 py-2 text-sm">
                  <Checkbox
                    checked={task().done}
                    onChange={(event) => {
                      const done = event.currentTarget.checked
                      setTasks((items) =>
                        items.map((item, i) =>
                          i === index ? { ...item, done } : item
                        )
                      )
                    }}
                  />
                  <span
                    class={cn(
                      'min-w-0 [overflow-wrap:anywhere]',
                      task().done && 'text-muted-foreground line-through'
                    )}>
                    {task().title}
                  </span>
                </label>
              </li>
            )}
          </Index>
        </ul>
        <form
          class="border-border flex items-center gap-2 border-t pt-3"
          onSubmit={(event) => {
            event.preventDefault()
            add()
          }}>
          <Input
            ref={(element) => {
              input = element
            }}
            controlSize="md"
            aria-label="New checklist task"
            placeholder="Add a task…"
            value={title()}
            maxLength={60}
            onInput={(event) => setTitle(event.currentTarget.value)}
          />
          <Button size="md" type="submit" disabled={!title().trim()}>
            Add task
          </Button>
        </form>
      </section>
    </div>
  )
}

export default function PackageDemo(props: { kind: DemoKind }) {
  const [ready, setReady] = createSignal(false)
  onMount(() => setReady(true))
  return (
    <fieldset
      class="m-0 min-w-0 border-0 p-0"
      disabled={!ready()}
      aria-label={`${props.kind} package playground`}>
      <Switch>
        <Match when={props.kind === 'api'}>
          <ApiPlayground />
        </Match>
        <Match when={props.kind === 'db'}>
          <DatabasePlayground />
        </Match>
        <Match when={props.kind === 'style'}>
          <StylePlayground />
        </Match>
        <Match when={props.kind === 'ui'}>
          <UiDemo />
        </Match>
        <Match
          when={
            props.kind === 'control' ||
            props.kind === 'args' ||
            props.kind === 'gittar' ||
            props.kind === 'cli'
          }>
          <Suspense
            fallback={
              <p class="text-muted-foreground text-sm">
                Loading working example…
              </p>
            }>
            <PackageWorkflowDemo
              kind={props.kind as 'control' | 'args' | 'gittar' | 'cli'}
            />
          </Suspense>
        </Match>
      </Switch>
    </fieldset>
  )
}
